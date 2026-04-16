import type { AgentValue, RoleValue } from "@/features/profile/domain/profile-options";
import {
  agentOptions,
  formatRoleLabel,
  roleOptions,
  roleValues,
} from "@/features/profile/domain/profile-options";

export const queueSizeOptions = [
  {
    value: "SOLO",
    label: "Solo",
    helper: "Use the lab to identify the role or comfort pick you can lock without breaking the team shape.",
  },
  {
    value: "DUO",
    label: "Duo",
    helper: "Plan a stable two-player core, then leave clear fill priorities for the remaining slots.",
  },
  {
    value: "TRIO",
    label: "Trio",
    helper: "Check whether your stack already covers the key control, info, and entry lanes.",
  },
  {
    value: "FIVE",
    label: "Five stack",
    helper: "Plan the full comp and review the role coverage before you queue or scrim it.",
  },
] as const;

export const queueSizeValues = queueSizeOptions.map((option) => option.value) as [
  (typeof queueSizeOptions)[number]["value"],
  ...(typeof queueSizeOptions)[number]["value"][],
];

export type QueueSizeValue = (typeof queueSizeValues)[number];

export const compPlaystyleOptions = [
  {
    value: "DEFAULT_CONTROL",
    label: "Default control",
    templateLabel: "Default Control",
    helper: "Stable defaults, layered info, and clean site finishes without forcing constant all-in fights.",
    coordinationDemand: "medium",
  },
  {
    value: "FAST_SPACE",
    label: "Fast space",
    templateLabel: "Fast Space",
    helper: "Early pressure, quick space taking, and stronger punish windows when the team commits together.",
    coordinationDemand: "high",
  },
  {
    value: "DOUBLE_CONTROLLER",
    label: "Double controller",
    templateLabel: "Double Controller",
    helper: "Heavy map control and safer post-plants, but stronger value when utility timing is coordinated.",
    coordinationDemand: "high",
  },
  {
    value: "MID_ROUND_PICKS",
    label: "Mid-round picks",
    templateLabel: "Mid Round Picks",
    helper: "Slower tempo, info pressure, and punishing mistakes before the final commit.",
    coordinationDemand: "medium",
  },
  {
    value: "RETAKE_UTILITY",
    label: "Retake utility",
    templateLabel: "Retake Utility",
    helper: "Anchoring with enough utility left to retake cleanly after the first contact.",
    coordinationDemand: "medium",
  },
] as const;

export const compPlaystyleValues = compPlaystyleOptions.map(
  (option) => option.value,
) as [
  (typeof compPlaystyleOptions)[number]["value"],
  ...(typeof compPlaystyleOptions)[number]["value"][],
];

export const compTemplatePlaystyleLabels = compPlaystyleOptions.map(
  (option) => option.templateLabel,
) as [
  (typeof compPlaystyleOptions)[number]["templateLabel"],
  ...(typeof compPlaystyleOptions)[number]["templateLabel"][],
];

export type CompPlaystyleValue = (typeof compPlaystyleValues)[number];

export type CoordinationDemandValue =
  (typeof compPlaystyleOptions)[number]["coordinationDemand"];

export const COMP_LAB_SCORING = {
  playstyle: {
    exactMatch: 24,
    neutral: 12,
  },
  preferredAgents: {
    primaryMatch: 9,
    alternateMatch: 4,
    neutral: 12,
    max: 30,
  },
  availableRoles: {
    perCoveredRole: 8,
    neutral: 18,
    max: 30,
  },
  queueFit: {
    SOLO: {
      low: 16,
      medium: 12,
      high: 6,
    },
    DUO: {
      low: 16,
      medium: 13,
      high: 8,
    },
    TRIO: {
      low: 14,
      medium: 14,
      high: 11,
    },
    FIVE: {
      low: 12,
      medium: 14,
      high: 16,
    },
  },
  labels: {
    best: 74,
    alternate: 58,
  },
} as const;

export const roleCoverageDescriptions: Record<RoleValue, string> = {
  DUELIST: "Gives the comp a first-contact threat and cleaner entry pressure when space has to be claimed.",
  INITIATOR: "Adds scouting, clears, and setup utility so the rest of the team is not walking in blind.",
  CONTROLLER: "Keeps hits and post-plants playable by controlling sightlines and slowing retake paths.",
  SENTINEL: "Adds anchoring, flank control, and calmer defaults when rounds slow down.",
  FLEX: "Can patch coverage holes when the team needs comfort over a perfect textbook role split.",
};

export const agentRoleMap: Record<AgentValue, RoleValue> = {
  Astra: "CONTROLLER",
  Breach: "INITIATOR",
  Brimstone: "CONTROLLER",
  Chamber: "SENTINEL",
  Clove: "CONTROLLER",
  Cypher: "SENTINEL",
  Fade: "INITIATOR",
  Gekko: "INITIATOR",
  Harbor: "CONTROLLER",
  Iso: "DUELIST",
  Jett: "DUELIST",
  "KAY/O": "INITIATOR",
  Killjoy: "SENTINEL",
  Neon: "DUELIST",
  Omen: "CONTROLLER",
  Phoenix: "DUELIST",
  Raze: "DUELIST",
  Reyna: "DUELIST",
  Sage: "SENTINEL",
  Skye: "INITIATOR",
  Sova: "INITIATOR",
  Tejo: "INITIATOR",
  Viper: "CONTROLLER",
  Vyse: "SENTINEL",
  Waylay: "DUELIST",
  Yoru: "DUELIST",
};

export const agentOptionsByRole = roleValues.map((role) => ({
  role,
  roleLabel: formatRoleLabel(role),
  agents: agentOptions.filter((agent) => agentRoleMap[agent] === role),
}));

export function formatQueueSizeLabel(value: QueueSizeValue) {
  return queueSizeOptions.find((option) => option.value === value)?.label ?? value;
}

export function formatCompPlaystyleLabel(value: CompPlaystyleValue) {
  return (
    compPlaystyleOptions.find((option) => option.value === value)?.label ?? value
  );
}

export function getTemplatePlaystyleLabel(value: CompPlaystyleValue) {
  return (
    compPlaystyleOptions.find((option) => option.value === value)?.templateLabel ??
    value
  );
}

export function getCompPlaystyleOptionByTemplateLabel(templateLabel: string) {
  return compPlaystyleOptions.find(
    (option) => option.templateLabel === templateLabel,
  );
}

export function getCoordinationDemandForTemplatePlaystyle(
  templateLabel: string,
): CoordinationDemandValue {
  return (
    getCompPlaystyleOptionByTemplateLabel(templateLabel)?.coordinationDemand ??
    "medium"
  );
}

export function formatAgentRoleLabel(agent: AgentValue) {
  return formatRoleLabel(agentRoleMap[agent]);
}

export function getRoleCoverageOrder() {
  return roleOptions.map((option) => option.value);
}
