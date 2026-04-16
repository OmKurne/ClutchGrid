import { formatRoleLabel, type AgentValue, type RoleValue } from "@/features/profile/domain/profile-options";

import type { CuratedMapCompTemplate } from "./composition-lab.schemas";
import {
  agentRoleMap,
  COMP_LAB_SCORING,
  formatCompPlaystyleLabel,
  formatQueueSizeLabel,
  getCompPlaystyleOptionByTemplateLabel,
  getCoordinationDemandForTemplatePlaystyle,
  getRoleCoverageOrder,
  roleCoverageDescriptions,
  type CompPlaystyleValue,
  type CoordinationDemandValue,
  type QueueSizeValue,
} from "./constants";

export interface CompositionLabRecommendationInput {
  map: string;
  queueSize: QueueSizeValue;
  playstyle?: CompPlaystyleValue;
  availableRoles: RoleValue[];
  preferredAgents: AgentValue[];
}

export interface CompositionRoleCoverageItem {
  role: RoleValue;
  roleLabel: string;
  agents: AgentValue[];
  summary: string;
}

export interface CompositionWarning {
  key: string;
  title: string;
  description: string;
  severity: "warning" | "caution" | "note";
}

export interface CompositionAlternateOption {
  agent: AgentValue;
  role: RoleValue;
  roleLabel: string;
  replacesAgent?: AgentValue;
  summary: string;
}

export interface CompositionRecommendation {
  templateId?: string;
  map: string;
  playstyle: string;
  playstyleLabel: string;
  title: string;
  score: number;
  label: "Best fit" | "Strong alternate" | "Stretch option";
  fitSummary: string;
  recommendedAction: string;
  rationale: string;
  recommendedAgents: Array<{
    agent: AgentValue;
    role: RoleValue;
    roleLabel: string;
    isComfortPick: boolean;
  }>;
  alternateOptions: CompositionAlternateOption[];
  roleCoverage: CompositionRoleCoverageItem[];
  evidence: string[];
  coverageNotes: string[];
  warnings: CompositionWarning[];
}

export interface CompositionLabAnalysis {
  primaryRecommendation: CompositionRecommendation | null;
  alternateRecommendations: CompositionRecommendation[];
  globalWarnings: CompositionWarning[];
  emptyState?: {
    title: string;
    description: string;
  };
}

function uniqueValues<TValue extends string>(values: TValue[]) {
  return [...new Set(values)];
}

function getTemplateRoleCoverage(template: CuratedMapCompTemplate) {
  return uniqueValues(
    template.recommendedAgents.map((agent) => agentRoleMap[agent]),
  ) as RoleValue[];
}

function getRoleGroups(template: CuratedMapCompTemplate) {
  const groupedAgents = new Map<RoleValue, AgentValue[]>();

  for (const agent of template.recommendedAgents) {
    const role = agentRoleMap[agent];
    const currentAgents = groupedAgents.get(role) ?? [];
    groupedAgents.set(role, [...currentAgents, agent]);
  }

  return getRoleCoverageOrder()
    .filter((role) => groupedAgents.has(role))
    .map((role) => ({
      role,
      roleLabel: formatRoleLabel(role),
      agents: groupedAgents.get(role) ?? [],
      summary: roleCoverageDescriptions[role],
    }));
}

function buildAlternateOptions(template: CuratedMapCompTemplate) {
  return template.alternateAgents.map((agent) => {
    const role = agentRoleMap[agent];
    const replacement = template.recommendedAgents.find(
      (recommendedAgent) => agentRoleMap[recommendedAgent] === role,
    );

    return {
      agent,
      role,
      roleLabel: formatRoleLabel(role),
      ...(replacement ? { replacesAgent: replacement } : {}),
      summary: replacement
        ? `${agent} can replace ${replacement} when your ${formatRoleLabel(role).toLowerCase()} player is more comfortable on it.`
        : `${agent} is a flexible same-map option when your pool needs a different ${formatRoleLabel(role).toLowerCase()} look.`,
    };
  });
}

function buildGlobalWarnings(
  input: CompositionLabRecommendationInput,
): CompositionWarning[] {
  const warnings: CompositionWarning[] = [];
  const availableRoles = new Set(input.availableRoles);
  const preferredRolePool = uniqueValues(
    input.preferredAgents.map((agent) => agentRoleMap[agent]),
  );

  if (
    input.availableRoles.length > 0 &&
    !availableRoles.has("CONTROLLER") &&
    !availableRoles.has("FLEX")
  ) {
    warnings.push({
      key: "pool-missing-controller",
      title: "Controller coverage is not in the current role pool",
      description:
        "Most stable comps in the lab expect at least one controller slot, so the current role pool may force awkward fills.",
      severity: "warning",
    });
  }

  if (
    input.availableRoles.length > 0 &&
    !availableRoles.has("INITIATOR") &&
    !availableRoles.has("FLEX")
  ) {
    warnings.push({
      key: "pool-missing-initiator",
      title: "Initiator coverage is thin",
      description:
        "Without an initiator or flex option, the team may struggle to clear space before committing to a hit.",
      severity: "caution",
    });
  }

  if (
    input.preferredAgents.length >= 3 &&
    preferredRolePool.length === 1 &&
    preferredRolePool[0] !== "FLEX"
  ) {
    warnings.push({
      key: "agent-pool-single-role",
      title: "Preferred agents are clustered in one role",
      description:
        "That comfort pool can still work, but alternates may become rigid when the team needs a more balanced shape.",
      severity: "note",
    });
  }

  return warnings;
}

function calculatePlaystyleScore(
  template: CuratedMapCompTemplate,
  selectedPlaystyle?: CompPlaystyleValue,
) {
  if (!selectedPlaystyle) {
    return {
      points: COMP_LAB_SCORING.playstyle.neutral,
      reason: "No playstyle filter was forced, so flexible map fits stay in the pool.",
      matched: false,
    };
  }

  const templatePlaystyle = getCompPlaystyleOptionByTemplateLabel(template.playstyle);

  if (templatePlaystyle?.value === selectedPlaystyle) {
    return {
      points: COMP_LAB_SCORING.playstyle.exactMatch,
      reason: `Matches the selected ${formatCompPlaystyleLabel(selectedPlaystyle).toLowerCase()} planning style.`,
      matched: true,
    };
  }

  return {
    points: 0,
    reason: `Does not directly match the selected ${formatCompPlaystyleLabel(selectedPlaystyle).toLowerCase()} style, so it is better viewed as an alternate.`,
    matched: false,
  };
}

function calculatePreferredAgentScore(
  template: CuratedMapCompTemplate,
  preferredAgents: AgentValue[],
) {
  if (preferredAgents.length === 0) {
    return {
      points: COMP_LAB_SCORING.preferredAgents.neutral,
      overlaps: [] as AgentValue[],
      reason: "No comfort pool was forced, so the engine stays neutral on agent familiarity.",
    };
  }

  const preferredAgentSet = new Set(preferredAgents);
  const primaryOverlaps = template.recommendedAgents.filter((agent) =>
    preferredAgentSet.has(agent),
  );
  const alternateOverlaps = template.alternateAgents.filter((agent) =>
    preferredAgentSet.has(agent),
  );
  const points = Math.min(
    primaryOverlaps.length * COMP_LAB_SCORING.preferredAgents.primaryMatch +
      alternateOverlaps.length * COMP_LAB_SCORING.preferredAgents.alternateMatch,
    COMP_LAB_SCORING.preferredAgents.max,
  );

  return {
    points,
    overlaps: [...primaryOverlaps, ...alternateOverlaps],
    reason:
      primaryOverlaps.length > 0 || alternateOverlaps.length > 0
        ? `Comfort overlap found with ${[...primaryOverlaps, ...alternateOverlaps].join(", ")}.`
        : "No selected comfort agent appears in the main five or alternate swaps.",
  };
}

function calculateAvailableRoleScore(
  template: CuratedMapCompTemplate,
  availableRoles: RoleValue[],
) {
  if (availableRoles.length === 0) {
    return {
      points: COMP_LAB_SCORING.availableRoles.neutral,
      missingRoles: [] as RoleValue[],
      reason: "No available-role filter was forced, so the engine stays neutral on role coverage constraints.",
    };
  }

  const availableRoleSet = new Set(availableRoles);
  const templateRoles = getTemplateRoleCoverage(template);
  const coveredRoles = templateRoles.filter(
    (role) => availableRoleSet.has(role) || availableRoleSet.has("FLEX"),
  );
  const missingRoles = templateRoles.filter((role) => !coveredRoles.includes(role));
  const points = Math.min(
    coveredRoles.length * COMP_LAB_SCORING.availableRoles.perCoveredRole,
    COMP_LAB_SCORING.availableRoles.max,
  );

  return {
    points,
    missingRoles,
    reason:
      missingRoles.length === 0
        ? "The available role pool can cover the full template shape."
        : `The current role pool does not clearly cover ${missingRoles
            .map((role) => formatRoleLabel(role).toLowerCase())
            .join(", ")} yet.`,
  };
}

function getQueueFitPoints(
  queueSize: QueueSizeValue,
  coordinationDemand: CoordinationDemandValue,
) {
  return COMP_LAB_SCORING.queueFit[queueSize][coordinationDemand];
}

function calculateQueueFitScore(
  template: CuratedMapCompTemplate,
  queueSize: QueueSizeValue,
) {
  const coordinationDemand = getCoordinationDemandForTemplatePlaystyle(
    template.playstyle,
  );

  return {
    points: getQueueFitPoints(queueSize, coordinationDemand),
    coordinationDemand,
    reason: `${formatQueueSizeLabel(queueSize)} planning ${
      coordinationDemand === "high"
        ? "needs clearer utility timing for this template."
        : "fits the coordination demand of this template reasonably well."
    }`,
  };
}

function buildStructuralWarnings(template: CuratedMapCompTemplate) {
  const warnings: CompositionWarning[] = [];
  const templateRoles = getTemplateRoleCoverage(template);
  const controllerCount = template.recommendedAgents.filter(
    (agent) => agentRoleMap[agent] === "CONTROLLER",
  ).length;

  if (!templateRoles.includes("SENTINEL")) {
    warnings.push({
      key: `${template.title}-no-sentinel`,
      title: "No dedicated sentinel anchor",
      description:
        "This shape can still work, but the team needs disciplined flank protocols and calmer site-exit timing.",
      severity: "caution",
    });
  }

  if (controllerCount >= 2) {
    warnings.push({
      key: `${template.title}-double-controller`,
      title: "Double-controller coordination required",
      description:
        "The comp is safer on paper, but it asks for clearer smoke and wall timing than a simpler single-controller look.",
      severity: "note",
    });
  }

  return warnings;
}

function buildInputWarnings(input: CompositionLabRecommendationInput, template: CuratedMapCompTemplate) {
  const warnings: CompositionWarning[] = [];
  const roleScore = calculateAvailableRoleScore(template, input.availableRoles);
  const comfortScore = calculatePreferredAgentScore(template, input.preferredAgents);
  const queueScore = calculateQueueFitScore(template, input.queueSize);

  if (roleScore.missingRoles.length > 0) {
    warnings.push({
      key: `${template.title}-missing-role-pool`,
      title: "Current role pool leaves a gap",
      description: `The selected role pool does not clearly cover ${roleScore.missingRoles
        .map((role) => formatRoleLabel(role).toLowerCase())
        .join(", ")}, so this comp is better treated as a planning target than a ready lock.`,
      severity: "warning",
    });
  }

  if (input.preferredAgents.length > 0 && comfortScore.overlaps.length === 0) {
    warnings.push({
      key: `${template.title}-comfort-gap`,
      title: "Comfort overlap is light",
      description:
        "None of the selected comfort agents land in this comp, so the structure may be right while the player pool still feels awkward.",
      severity: "caution",
    });
  }

  if (
    (input.queueSize === "SOLO" || input.queueSize === "DUO") &&
    queueScore.coordinationDemand === "high"
  ) {
    warnings.push({
      key: `${template.title}-coordination-load`,
      title: "Coordination load is high for the current stack size",
      description:
        "This template is better used as a practice target unless your solo or duo already has clear utility timing together.",
      severity: "note",
    });
  }

  return warnings;
}

function buildRecommendationLabel(score: number): CompositionRecommendation["label"] {
  if (score >= COMP_LAB_SCORING.labels.best) {
    return "Best fit";
  }

  if (score >= COMP_LAB_SCORING.labels.alternate) {
    return "Strong alternate";
  }

  return "Stretch option";
}

function buildFitSummary(input: CompositionLabRecommendationInput, template: CuratedMapCompTemplate) {
  const reasons: string[] = [];
  const playstyleScore = calculatePlaystyleScore(template, input.playstyle);
  const comfortScore = calculatePreferredAgentScore(template, input.preferredAgents);
  const roleScore = calculateAvailableRoleScore(template, input.availableRoles);
  const queueScore = calculateQueueFitScore(template, input.queueSize);

  if (playstyleScore.matched) {
    reasons.push(
      `matches the selected ${formatCompPlaystyleLabel(input.playstyle!).toLowerCase()} style`,
    );
  }

  if (comfortScore.overlaps.length > 0) {
    reasons.push(`keeps ${comfortScore.overlaps.join(", ")} in the comfort pool`);
  }

  if (input.availableRoles.length > 0 && roleScore.missingRoles.length === 0) {
    reasons.push("fits the available role pool cleanly");
  }

  if (
    (input.queueSize === "TRIO" || input.queueSize === "FIVE") &&
    queueScore.coordinationDemand !== "high"
  ) {
    reasons.push(`suits ${formatQueueSizeLabel(input.queueSize).toLowerCase()} planning without heavy scripting`);
  }

  if (reasons.length === 0) {
    return "A workable map option, but it leans more on template strength than a perfect match to the current filter set.";
  }

  return `Best fit comes from a comp that ${reasons.join(" and ")}.`;
}

function buildRecommendedAction(
  input: CompositionLabRecommendationInput,
  template: CuratedMapCompTemplate,
) {
  const coreAgents = template.recommendedAgents.slice(0, Math.min(3, input.queueSize === "SOLO" ? 1 : input.queueSize === "DUO" ? 2 : 3));

  if (input.queueSize === "SOLO") {
    return `If you queue this map solo, anchor your own pick around ${coreAgents[0]} or the same role slot so the rest of the comp can still fill naturally.`;
  }

  if (input.queueSize === "DUO") {
    return `For a duo, try locking ${coreAgents.join(" + ")} first, then ask the rest of the team to preserve controller, info, and anchor coverage around you.`;
  }

  if (input.queueSize === "TRIO") {
    return `For a trio, rehearse the ${coreAgents.join(" / ")} core first, then fill the last two slots based on whichever role coverage is still missing.`;
  }

  return `Run the full five-agent shape in a practice block and review whether the ${template.playstyle.toLowerCase()} plan stayed clear after the first contact.`;
}

function buildEvidence(
  input: CompositionLabRecommendationInput,
  template: CuratedMapCompTemplate,
) {
  const evidence: string[] = [];
  const comfortScore = calculatePreferredAgentScore(template, input.preferredAgents);
  const roleScore = calculateAvailableRoleScore(template, input.availableRoles);
  const queueScore = calculateQueueFitScore(template, input.queueSize);

  evidence.push(`Map knowledge source: curated ${template.map} template for ${template.playstyle.toLowerCase()} rounds.`);

  if (comfortScore.overlaps.length > 0) {
    evidence.push(`Comfort overlap: ${comfortScore.overlaps.join(", ")}.`);
  }

  if (input.availableRoles.length > 0) {
    evidence.push(roleScore.reason);
  }

  evidence.push(queueScore.reason);

  return evidence;
}

function scoreTemplate(
  template: CuratedMapCompTemplate,
  input: CompositionLabRecommendationInput,
) {
  const playstyleScore = calculatePlaystyleScore(template, input.playstyle);
  const preferredAgentScore = calculatePreferredAgentScore(
    template,
    input.preferredAgents,
  );
  const availableRoleScore = calculateAvailableRoleScore(
    template,
    input.availableRoles,
  );
  const queueFitScore = calculateQueueFitScore(template, input.queueSize);

  return (
    playstyleScore.points +
    preferredAgentScore.points +
    availableRoleScore.points +
    queueFitScore.points
  );
}

function buildRecommendation(
  template: CuratedMapCompTemplate,
  input: CompositionLabRecommendationInput,
): CompositionRecommendation {
  const preferredAgentSet = new Set(input.preferredAgents);

  return {
    map: template.map,
    playstyle: template.playstyle,
    playstyleLabel:
      getCompPlaystyleOptionByTemplateLabel(template.playstyle)?.label ??
      template.playstyle,
    title: template.title,
    score: scoreTemplate(template, input),
    label: buildRecommendationLabel(scoreTemplate(template, input)),
    fitSummary: buildFitSummary(input, template),
    recommendedAction: buildRecommendedAction(input, template),
    rationale: template.rationale,
    recommendedAgents: template.recommendedAgents.map((agent) => ({
      agent,
      role: agentRoleMap[agent],
      roleLabel: formatRoleLabel(agentRoleMap[agent]),
      isComfortPick: preferredAgentSet.has(agent),
    })),
    alternateOptions: buildAlternateOptions(template),
    roleCoverage: getRoleGroups(template),
    evidence: buildEvidence(input, template),
    coverageNotes: template.coverageNotes,
    warnings: [
      ...buildStructuralWarnings(template),
      ...buildInputWarnings(input, template),
    ],
  };
}

export function generateCompositionLabAnalysis(
  templates: CuratedMapCompTemplate[],
  input: CompositionLabRecommendationInput,
): CompositionLabAnalysis {
  if (templates.length === 0) {
    return {
      primaryRecommendation: null,
      alternateRecommendations: [],
      globalWarnings: buildGlobalWarnings(input),
      emptyState: {
        title: "No curated templates exist for this map yet",
        description:
          "Add more map templates to the knowledge base before this planning flow can produce recommendations.",
      },
    };
  }

  const rankedRecommendations = templates
    .map((template) => buildRecommendation(template, input))
    .sort((left, right) => {
      if (right.score !== left.score) {
        return right.score - left.score;
      }

      return left.title.localeCompare(right.title, "en", {
        sensitivity: "base",
      });
    });

  return {
    primaryRecommendation: rankedRecommendations[0] ?? null,
    alternateRecommendations: rankedRecommendations.slice(1, 3),
    globalWarnings: buildGlobalWarnings(input),
  };
}
