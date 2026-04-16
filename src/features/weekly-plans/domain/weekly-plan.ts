import {
  PlanStatus,
  WeeklyPlanFollowThrough,
  WeeklyPlanMetricStatus,
} from "@prisma/client";
import { z } from "zod";

import type { PersistedAnalyticsInsightSummary } from "@/features/analytics/domain/persisted-insights";
import type {
  AnalyticsInsightKind,
  AnalyticsMatchInput,
  ConfidenceLevel,
} from "@/features/analytics/domain/rules";
import type { RoleValue } from "@/features/profile/domain/profile-options";

import {
  getWeeklyPlanGoalDefinition,
  mapOnboardingGoalsToImprovementFocuses,
  type WeeklyPlanGoalKey,
} from "./goal-library";
import {
  getWeeklyPlanKnowledgeNote,
  getWeeklyPlanKnowledgeSource,
} from "./knowledge-base";
import {
  WEEKLY_PLAN_CONFIDENCE_ORDER,
  WEEKLY_PLAN_LIMITS,
  WEEKLY_PLAN_STEP_TITLES,
} from "./constants";

export type WeeklyPlanMode = "signal_driven" | "hybrid" | "starter";
export type WeeklyPlanStepConfidence = "high" | "medium" | "exploratory";
export type WeeklyPlanEvidenceKind =
  | "analytics"
  | "match_summary"
  | "goal"
  | "profile"
  | "knowledge"
  | "check_in";

export interface WeeklyPlanPlayerContext {
  displayName: string;
  rankBand: string;
  mainRole: RoleValue;
  preferredAgents: string[];
  weeklyGoals: string[];
  improvementFocuses: WeeklyPlanGoalKey[];
  improvementFocusNote?: string | null | undefined;
  playStyleNotes?: string | null | undefined;
  scheduleSummary?: string | null | undefined;
}

export interface WeeklyPlanFeedbackContext {
  followThrough: WeeklyPlanFollowThrough;
  targetMetricStatus: WeeklyPlanMetricStatus;
  lingeringWeaknesses: WeeklyPlanGoalKey[];
  reflectionNotes?: string | null | undefined;
  createdAt: Date;
}

export interface WeeklyPlanEvidence {
  kind: WeeklyPlanEvidenceKind;
  label: string;
  detail: string;
  confidenceLabel?: WeeklyPlanStepConfidence | undefined;
  sourceTitle?: string | undefined;
  sourceUrl?: string | undefined;
}

export interface WeeklyPlanGoalFocus {
  key: WeeklyPlanGoalKey;
  label: string;
  description: string;
}

export interface WeeklyPlanPattern {
  title: string;
  summary: string;
  confidenceLabel: WeeklyPlanStepConfidence;
  evidence: WeeklyPlanEvidence[];
}

export interface WeeklyPlanStep {
  id: string;
  title: string;
  action: string;
  whyItMatters: string;
  confidenceLabel: WeeklyPlanStepConfidence;
  evidence: WeeklyPlanEvidence[];
}

export interface WeeklyPlanSupportNote {
  type: "map" | "agent" | "queue";
  title: string;
  guidance: string;
  confidenceLabel: WeeklyPlanStepConfidence;
  evidence: WeeklyPlanEvidence[];
  focusLabel?: string | null | undefined;
}

export interface WeeklyPlanNextMatchesFocus {
  title: string;
  confidenceLabel: WeeklyPlanStepConfidence;
  focusPoints: string[];
  evidence: WeeklyPlanEvidence[];
}

export interface WeeklyPlanReviewChecklistItem {
  id: string;
  label: string;
  prompt: string;
}

export interface WeeklyPlanKnowledgeSourceSummary {
  id: string;
  title: string;
  publisher: string;
  url: string;
}

export interface WeeklyPlanGoalSnapshot {
  sourceKind: "explicit" | "profile_defaults" | "inferred";
  selectedGoals: WeeklyPlanGoalKey[];
  goalLabels: string[];
  customFocusNote?: string | null | undefined;
}

export interface WeeklyPlanSnapshot {
  mode: WeeklyPlanMode;
  generatedAt: string;
  analyticsBatchGeneratedAt: string | null;
  sourceInsightIds: string[];
  focusGoals: WeeklyPlanGoalFocus[];
  customGoalNote?: string | null | undefined;
  topPatterns: WeeklyPlanPattern[];
  steps: WeeklyPlanStep[];
  supportNotes: WeeklyPlanSupportNote[];
  nextThreeMatchesFocus: WeeklyPlanNextMatchesFocus | null;
  reviewChecklist: WeeklyPlanReviewChecklistItem[];
  carryForwardReflection?: string | null | undefined;
  knowledgeSources: WeeklyPlanKnowledgeSourceSummary[];
}

export interface GeneratedWeeklyPlan {
  generatedFromMatchCount: number;
  headline: string;
  objective: string;
  summary: string;
  goalSnapshot: WeeklyPlanGoalSnapshot;
  planSnapshot: WeeklyPlanSnapshot;
}

export interface StoredWeeklyPlanCheckIn {
  id: string;
  followThrough: WeeklyPlanFollowThrough;
  targetMetricStatus: WeeklyPlanMetricStatus;
  lingeringWeaknesses: WeeklyPlanGoalKey[];
  reflectionNotes?: string | null | undefined;
  createdAt: Date;
  updatedAt: Date;
}

export interface StoredWeeklyPlan extends GeneratedWeeklyPlan {
  id: string;
  version: number;
  isLegacySnapshot: boolean;
  status: PlanStatus;
  sourceAnalyticsBatchId?: string | null | undefined;
  createdAt: Date;
  updatedAt: Date;
  checkIn?: StoredWeeklyPlanCheckIn | null | undefined;
}

interface WeeklyPlanBuildInput {
  analyticsBatchGeneratedAt: string | null;
  insights: PersistedAnalyticsInsightSummary[];
  matches: AnalyticsMatchInput[];
  player: WeeklyPlanPlayerContext;
  lastCheckIn?: WeeklyPlanFeedbackContext | null | undefined;
}

interface EntityPerformanceBucket {
  label: string;
  matchCount: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  averageCombatScore: number | null;
}

interface WeeklyPlanAnalyticsInsight {
  id: string;
  kind: AnalyticsInsightKind;
  title: string;
  evidence: string;
  recommendation: string;
  confidenceLabel: ConfidenceLevel;
  confidenceScore: number;
  sampleSize: number;
  generatedAt: Date;
  payload: Record<string, unknown>;
}

const goalKeyValues = [
  "aim_consistency",
  "first_deaths",
  "utility_usage",
  "map_discipline",
  "agent_pool",
  "communication",
  "positioning",
  "clutch_conversion",
  "round_review_habits",
] as const satisfies WeeklyPlanGoalKey[];

const weeklyPlanConfidenceValues = ["high", "medium", "exploratory"] as const;

const weeklyPlanEvidenceSchema = z.object({
  kind: z.enum([
    "analytics",
    "match_summary",
    "goal",
    "profile",
    "knowledge",
    "check_in",
  ]),
  label: z.string().trim().min(1),
  detail: z.string().trim().min(1),
  confidenceLabel: z.enum(weeklyPlanConfidenceValues).optional(),
  sourceTitle: z.string().trim().min(1).optional(),
  sourceUrl: z.string().trim().url().optional(),
});

const weeklyPlanGoalFocusSchema = z.object({
  key: z.enum(goalKeyValues),
  label: z.string().trim().min(1),
  description: z.string().trim().min(1),
});

const weeklyPlanPatternSchema = z.object({
  title: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  confidenceLabel: z.enum(weeklyPlanConfidenceValues),
  evidence: z.array(weeklyPlanEvidenceSchema).min(1),
});

const weeklyPlanStepSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  action: z.string().trim().min(1),
  whyItMatters: z.string().trim().min(1),
  confidenceLabel: z.enum(weeklyPlanConfidenceValues),
  evidence: z.array(weeklyPlanEvidenceSchema).min(1),
});

const weeklyPlanSupportNoteSchema = z.object({
  type: z.enum(["map", "agent", "queue"]),
  title: z.string().trim().min(1),
  guidance: z.string().trim().min(1),
  confidenceLabel: z.enum(weeklyPlanConfidenceValues),
  evidence: z.array(weeklyPlanEvidenceSchema).min(1),
  focusLabel: z.string().trim().min(1).nullable().optional(),
});

const weeklyPlanNextMatchesFocusSchema = z.object({
  title: z.string().trim().min(1),
  confidenceLabel: z.enum(weeklyPlanConfidenceValues),
  focusPoints: z
    .array(z.string().trim().min(1))
    .min(1)
    .max(WEEKLY_PLAN_LIMITS.nextThreeGames),
  evidence: z.array(weeklyPlanEvidenceSchema).min(1),
});

const weeklyPlanReviewChecklistItemSchema = z.object({
  id: z.string().trim().min(1),
  label: z.string().trim().min(1),
  prompt: z.string().trim().min(1),
});

const weeklyPlanKnowledgeSourceSummarySchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  publisher: z.string().trim().min(1),
  url: z.string().trim().url(),
});

const weeklyPlanGoalSnapshotSchema = z.object({
  sourceKind: z.enum(["explicit", "profile_defaults", "inferred"]),
  selectedGoals: z
    .array(z.enum(goalKeyValues))
    .min(1)
    .max(WEEKLY_PLAN_LIMITS.focusGoals),
  goalLabels: z.array(z.string().trim().min(1)).min(1),
  customFocusNote: z.string().trim().min(1).nullable().optional(),
});

const weeklyPlanSnapshotSchema = z.object({
  mode: z.enum(["signal_driven", "hybrid", "starter"]),
  generatedAt: z.string().trim().min(1),
  analyticsBatchGeneratedAt: z.string().trim().min(1).nullable(),
  sourceInsightIds: z.array(z.string().trim().min(1)),
  focusGoals: z
    .array(weeklyPlanGoalFocusSchema)
    .min(1)
    .max(WEEKLY_PLAN_LIMITS.focusGoals),
  customGoalNote: z.string().trim().min(1).nullable().optional(),
  topPatterns: z
    .array(weeklyPlanPatternSchema)
    .min(1)
    .max(WEEKLY_PLAN_LIMITS.topPatterns),
  steps: z.array(weeklyPlanStepSchema).length(WEEKLY_PLAN_LIMITS.steps),
  supportNotes: z.array(weeklyPlanSupportNoteSchema).min(1).max(3),
  nextThreeMatchesFocus: weeklyPlanNextMatchesFocusSchema.nullable(),
  reviewChecklist: z
    .array(weeklyPlanReviewChecklistItemSchema)
    .min(1)
    .max(WEEKLY_PLAN_LIMITS.reviewChecklistItems),
  carryForwardReflection: z.string().trim().min(1).nullable().optional(),
  knowledgeSources: z.array(weeklyPlanKnowledgeSourceSummarySchema),
});

const storedWeeklyPlanCheckInSchema = z.object({
  id: z.string().trim().min(1),
  followThrough: z.nativeEnum(WeeklyPlanFollowThrough),
  targetMetricStatus: z.nativeEnum(WeeklyPlanMetricStatus),
  lingeringWeaknesses: z.array(z.enum(goalKeyValues)),
  reflectionNotes: z.string().trim().min(1).nullable().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

const storedWeeklyPlanSchema = z.object({
  id: z.string().trim().min(1),
  version: z.number().int().positive(),
  isLegacySnapshot: z.boolean().default(false),
  status: z.nativeEnum(PlanStatus),
  sourceAnalyticsBatchId: z.string().trim().min(1).nullable().optional(),
  generatedFromMatchCount: z.number().int().nonnegative(),
  headline: z.string().trim().min(1),
  objective: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  goalSnapshot: weeklyPlanGoalSnapshotSchema,
  planSnapshot: weeklyPlanSnapshotSchema,
  createdAt: z.date(),
  updatedAt: z.date(),
  checkIn: storedWeeklyPlanCheckInSchema.nullable().optional(),
});

function formatRecord(bucket: EntityPerformanceBucket) {
  return `${bucket.wins}W-${bucket.losses}L${bucket.draws > 0 ? `-${bucket.draws}D` : ""}`;
}

function calculateAverageCombatScore(matches: AnalyticsMatchInput[]) {
  const values = matches
    .map((match) => match.averageCombatScore)
    .filter((value): value is number => value != null);

  if (values.length === 0) {
    return null;
  }

  return Math.round(values.reduce((total, value) => total + value, 0) / values.length);
}

function calculateEntityBuckets(
  matches: AnalyticsMatchInput[],
  key: "map" | "agent",
) {
  const buckets = new Map<string, AnalyticsMatchInput[]>();

  for (const match of matches) {
    const label = match[key];
    const existingMatches = buckets.get(label) ?? [];
    existingMatches.push(match);
    buckets.set(label, existingMatches);
  }

  return [...buckets.entries()].map<EntityPerformanceBucket>(([label, bucketMatches]) => {
    const wins = bucketMatches.filter((match) => match.result === "WIN").length;
    const losses = bucketMatches.filter((match) => match.result === "LOSS").length;
    const draws = bucketMatches.filter((match) => match.result === "DRAW").length;

    return {
      label,
      matchCount: bucketMatches.length,
      wins,
      losses,
      draws,
      winRate:
        bucketMatches.length === 0
          ? 0
          : Math.round((wins / bucketMatches.length) * 100),
      averageCombatScore: calculateAverageCombatScore(bucketMatches),
    };
  });
}

function selectWeakestBucket(buckets: EntityPerformanceBucket[]) {
  const filteredBuckets = buckets.filter(
    (bucket) => bucket.matchCount >= WEEKLY_PLAN_LIMITS.fallbackEntityMatches,
  );
  const candidates = filteredBuckets.length > 0 ? filteredBuckets : buckets;

  if (candidates.length === 0) {
    return null;
  }

  return [...candidates].sort((left, right) => {
    if (left.winRate !== right.winRate) {
      return left.winRate - right.winRate;
    }

    if (right.matchCount !== left.matchCount) {
      return right.matchCount - left.matchCount;
    }

    return (
      (left.averageCombatScore ?? Number.POSITIVE_INFINITY) -
      (right.averageCombatScore ?? Number.POSITIVE_INFINITY)
    );
  })[0] ?? null;
}

function toStepConfidenceFromAnalytics(label: ConfidenceLevel): WeeklyPlanStepConfidence {
  if (label === "high") {
    return "high";
  }

  return "medium";
}

function deriveSupportConfidenceFromSample(sampleSize: number | null) {
  if ((sampleSize ?? 0) >= 5) {
    return "medium" as const;
  }

  return "exploratory" as const;
}

function sortAnalyticsInsights(
  insights: WeeklyPlanAnalyticsInsight[],
): WeeklyPlanAnalyticsInsight[] {
  return [...insights].sort((left, right) => {
    if (right.confidenceScore !== left.confidenceScore) {
      return right.confidenceScore - left.confidenceScore;
    }

    if (right.sampleSize !== left.sampleSize) {
      return right.sampleSize - left.sampleSize;
    }

    return left.kind.localeCompare(right.kind);
  });
}

function parseAnalyticsInsights(
  insights: PersistedAnalyticsInsightSummary[],
): WeeklyPlanAnalyticsInsight[] {
  return sortAnalyticsInsights(
    insights.map((insight) => ({
      id: insight.id,
      kind: String(insight.payload.kind) as AnalyticsInsightKind,
      title: insight.title,
      evidence: insight.evidence,
      recommendation: insight.recommendation,
      confidenceLabel: insight.confidenceLabel,
      confidenceScore: insight.confidenceScore,
      sampleSize: insight.sampleSize,
      generatedAt: insight.generatedAt,
      payload: insight.payload,
    })),
  );
}

function createEvidence(input: WeeklyPlanEvidence): WeeklyPlanEvidence {
  return input;
}

function joinSentences(parts: Array<string | null | undefined>) {
  return parts
    .filter((part): part is string => Boolean(part && part.trim().length > 0))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function createGoalEvidence(
  goalKey: WeeklyPlanGoalKey,
  detail?: string,
): WeeklyPlanEvidence {
  const goal = getWeeklyPlanGoalDefinition(goalKey);

  return createEvidence({
    kind: "goal",
    label: goal?.label ?? goalKey,
    detail: detail ?? goal?.description ?? goalKey,
    confidenceLabel: "exploratory",
  });
}

function createProfileEvidence(player: WeeklyPlanPlayerContext) {
  return createEvidence({
    kind: "profile",
    label: "Player profile context",
    detail: `${player.displayName} is a ${player.rankBand.toLowerCase()} ${player.mainRole.toLowerCase()} player with comfort picks ${player.preferredAgents.join(", ")}.`,
    confidenceLabel: "exploratory",
  });
}

function createCheckInEvidence(checkIn: WeeklyPlanFeedbackContext) {
  const lingeringLabels = checkIn.lingeringWeaknesses
    .map((goalKey) => getWeeklyPlanGoalDefinition(goalKey)?.label ?? goalKey)
    .join(", ");

  return createEvidence({
    kind: "check_in",
    label: "Last end-of-week check-in",
    detail:
      lingeringLabels.length > 0
        ? `The last check-in was ${checkIn.followThrough.toLowerCase()} follow-through with lingering weak spots in ${lingeringLabels.toLowerCase()}.`
        : `The last check-in was ${checkIn.followThrough.toLowerCase()} follow-through with a ${checkIn.targetMetricStatus.toLowerCase()} target metric outcome.`,
    confidenceLabel: "exploratory",
  });
}

function createKnowledgeEvidence(noteId: string): WeeklyPlanEvidence[] {
  const note = getWeeklyPlanKnowledgeNote(noteId);

  if (!note) {
    return [];
  }

  return note.sourceIds.flatMap((sourceId) => {
    const source = getWeeklyPlanKnowledgeSource(sourceId);

    if (!source) {
      return [];
    }

    return [
      createEvidence({
        kind: "knowledge",
        label: note.title,
        detail: `${note.description} ${source.summary}`,
        confidenceLabel: "exploratory",
        sourceTitle: source.title,
        sourceUrl: source.url,
      }),
    ];
  });
}

function inferGoalsFromInsights(
  insights: WeeklyPlanAnalyticsInsight[],
  player: WeeklyPlanPlayerContext,
) {
  const inferredGoals = insights.reduce<WeeklyPlanGoalKey[]>((selectedGoals, insight) => {
    const mappedGoal =
      insight.kind === "bad_map"
        ? "map_discipline"
        : insight.kind === "weak_agent"
          ? "agent_pool"
          : insight.kind === "inconsistent_kd"
            ? "aim_consistency"
            : "round_review_habits";

    if (selectedGoals.includes(mappedGoal)) {
      return selectedGoals;
    }

    return [...selectedGoals, mappedGoal];
  }, []);

  if (inferredGoals.length > 0) {
    return inferredGoals.slice(0, WEEKLY_PLAN_LIMITS.focusGoals);
  }

  const roleFallbackGoal: Record<RoleValue, WeeklyPlanGoalKey> = {
    DUELIST: "aim_consistency",
    INITIATOR: "communication",
    CONTROLLER: "utility_usage",
    SENTINEL: "positioning",
    FLEX: "agent_pool",
  };

  return [roleFallbackGoal[player.mainRole]];
}

function resolveGoalSnapshot(
  player: WeeklyPlanPlayerContext,
  insights: WeeklyPlanAnalyticsInsight[],
): WeeklyPlanGoalSnapshot {
  if (player.improvementFocuses.length > 0) {
    const selectedGoals = player.improvementFocuses.slice(
      0,
      WEEKLY_PLAN_LIMITS.focusGoals,
    );

    return {
      sourceKind: "explicit",
      selectedGoals,
      goalLabels: selectedGoals.map(
        (goalKey) => getWeeklyPlanGoalDefinition(goalKey)?.label ?? goalKey,
      ),
      customFocusNote: player.improvementFocusNote ?? null,
    };
  }

  const mappedGoals = mapOnboardingGoalsToImprovementFocuses(player.weeklyGoals);

  if (mappedGoals.length > 0) {
    const selectedGoals = mappedGoals.slice(0, WEEKLY_PLAN_LIMITS.focusGoals);

    return {
      sourceKind: "profile_defaults",
      selectedGoals,
      goalLabels: selectedGoals.map(
        (goalKey) => getWeeklyPlanGoalDefinition(goalKey)?.label ?? goalKey,
      ),
      customFocusNote: null,
    };
  }

  const inferredGoals = inferGoalsFromInsights(insights, player);

  return {
    sourceKind: "inferred",
    selectedGoals: inferredGoals,
    goalLabels: inferredGoals.map(
      (goalKey) => getWeeklyPlanGoalDefinition(goalKey)?.label ?? goalKey,
    ),
    customFocusNote: null,
  };
}

function buildKnowledgeSources(goalSnapshot: WeeklyPlanGoalSnapshot) {
  const sourceIds = new Set<string>();

  for (const goalKey of goalSnapshot.selectedGoals) {
    const goal = getWeeklyPlanGoalDefinition(goalKey);

    for (const noteId of goal?.knowledgeIds ?? []) {
      const note = getWeeklyPlanKnowledgeNote(noteId);

      for (const sourceId of note?.sourceIds ?? []) {
        sourceIds.add(sourceId);
      }
    }
  }

  return [...sourceIds]
    .map((sourceId) => getWeeklyPlanKnowledgeSource(sourceId))
    .filter(
      (source): source is NonNullable<ReturnType<typeof getWeeklyPlanKnowledgeSource>> =>
        source != null,
    )
    .map((source) => ({
      id: source.id,
      title: source.title,
      publisher: source.publisher,
      url: source.url,
    }));
}

function getInsightEntityLabel(insight: WeeklyPlanAnalyticsInsight) {
  return typeof insight.payload.entityLabel === "string"
    ? insight.payload.entityLabel
    : null;
}

function findInsight(
  insights: WeeklyPlanAnalyticsInsight[],
  kind: AnalyticsInsightKind,
) {
  return insights.find((insight) => insight.kind === kind) ?? null;
}

function getRoleDisciplineNote(role: RoleValue) {
  switch (role) {
    case "DUELIST":
      return "Your role is strongest when the first contact is supported, not rushed.";
    case "INITIATOR":
      return "Your value rises when utility and comms create cleaner fights for the team.";
    case "CONTROLLER":
      return "Your role shapes the fight when timing and space denial are deliberate.";
    case "SENTINEL":
      return "Your rounds get stronger when your positioning and stall tools survive longer.";
    case "FLEX":
      return "Your edge comes from keeping the role swap clean instead of widening every decision mid-session.";
  }
}

function deriveConfidenceFromEvidence(evidence: WeeklyPlanEvidence[]) {
  const highestConfidence = evidence.reduce<WeeklyPlanStepConfidence>(
    (best, item) => {
      const nextLabel = item.confidenceLabel ?? "exploratory";

      return WEEKLY_PLAN_CONFIDENCE_ORDER[nextLabel] >
        WEEKLY_PLAN_CONFIDENCE_ORDER[best]
        ? nextLabel
        : best;
    },
    "exploratory",
  );

  if (
    highestConfidence === "high" &&
    evidence.some((item) => item.kind === "goal" || item.kind === "knowledge")
  ) {
    return "medium";
  }

  return highestConfidence;
}

function buildCarryForwardReflection(checkIn?: WeeklyPlanFeedbackContext | null) {
  if (!checkIn) {
    return null;
  }

  if (checkIn.reflectionNotes?.trim()) {
    return `Carry forward: ${checkIn.reflectionNotes.trim()}`;
  }

  if (checkIn.lingeringWeaknesses.length === 0) {
    return `Carry forward: the last check-in reported ${checkIn.followThrough.toLowerCase()} follow-through with a ${checkIn.targetMetricStatus.toLowerCase()} metric change.`;
  }

  const lingeringLabels = checkIn.lingeringWeaknesses
    .map((goalKey) => getWeeklyPlanGoalDefinition(goalKey)?.label ?? goalKey)
    .join(", ");

  return `Carry forward: the last check-in said ${lingeringLabels.toLowerCase()} still felt weak.`;
}

function buildMapSupportNote(
  insights: WeeklyPlanAnalyticsInsight[],
  matches: AnalyticsMatchInput[],
): WeeklyPlanSupportNote {
  const mapInsight = findInsight(insights, "bad_map");

  if (mapInsight) {
    const label = getInsightEntityLabel(mapInsight);

    return {
      type: "map",
      title: label ? `Map note: ${label}` : "Map note",
      guidance:
        label != null
          ? `Treat ${label} as the map that needs discipline this week. Queue it only with a comfort setup and use review time on repeated round patterns there.`
          : mapInsight.recommendation,
      confidenceLabel: toStepConfidenceFromAnalytics(mapInsight.confidenceLabel),
      focusLabel: label,
      evidence: [
        createEvidence({
          kind: "analytics",
          label: mapInsight.title,
          detail: mapInsight.evidence,
          confidenceLabel: toStepConfidenceFromAnalytics(
            mapInsight.confidenceLabel,
          ),
        }),
      ],
    };
  }

  const weakestMap = selectWeakestBucket(calculateEntityBuckets(matches, "map"));

  if (!weakestMap) {
    return {
      type: "map",
      title: "Map note: comfort first",
      guidance:
        "No single map has enough volume to call out yet, so keep map decisions conservative and only widen the pool after review.",
      confidenceLabel: "exploratory",
      focusLabel: null,
      evidence: [
        createEvidence({
          kind: "match_summary",
          label: "Current map sample",
          detail:
            "The current sample is too thin to isolate one map confidently, so the plan stays conservative here.",
          confidenceLabel: "exploratory",
        }),
      ],
    };
  }

  return {
    type: "map",
    title: `Map note: ${weakestMap.label}`,
    guidance: `Your weakest visible map is ${weakestMap.label}. Treat it as a review-first queue until the round patterns there feel cleaner.`,
    confidenceLabel: deriveSupportConfidenceFromSample(weakestMap.matchCount),
    focusLabel: weakestMap.label,
    evidence: [
      createEvidence({
        kind: "match_summary",
        label: `${weakestMap.label} recent record`,
        detail: `Across ${weakestMap.matchCount} recent matches on ${weakestMap.label}, you went ${formatRecord(weakestMap)} with a ${weakestMap.winRate}% win rate.`,
        confidenceLabel: deriveSupportConfidenceFromSample(weakestMap.matchCount),
      }),
    ],
  };
}

function buildAgentSupportNote(
  insights: WeeklyPlanAnalyticsInsight[],
  matches: AnalyticsMatchInput[],
): WeeklyPlanSupportNote {
  const agentInsight = findInsight(insights, "weak_agent");

  if (agentInsight) {
    const label = getInsightEntityLabel(agentInsight);

    return {
      type: "agent",
      title: label ? `Agent note: ${label}` : "Agent note",
      guidance:
        label != null
          ? `Lower the ranked volume on ${label} this week unless the map and comp clearly justify it. Protect your comfort floor first.`
          : agentInsight.recommendation,
      confidenceLabel: toStepConfidenceFromAnalytics(
        agentInsight.confidenceLabel,
      ),
      focusLabel: label,
      evidence: [
        createEvidence({
          kind: "analytics",
          label: agentInsight.title,
          detail: agentInsight.evidence,
          confidenceLabel: toStepConfidenceFromAnalytics(
            agentInsight.confidenceLabel,
          ),
        }),
      ],
    };
  }

  const weakestAgent = selectWeakestBucket(calculateEntityBuckets(matches, "agent"));

  if (!weakestAgent) {
    return {
      type: "agent",
      title: "Agent note: simplify the pool",
      guidance:
        "No single agent has enough repeated volume to flag, so keep the agent pool tight and stay on the picks that currently feel automatic.",
      confidenceLabel: "exploratory",
      focusLabel: null,
      evidence: [
        createEvidence({
          kind: "match_summary",
          label: "Current agent sample",
          detail:
            "The current sample is too broad to blame one agent confidently, so the plan focuses on discipline instead of hard removal.",
          confidenceLabel: "exploratory",
        }),
      ],
    };
  }

  return {
    type: "agent",
    title: `Agent note: ${weakestAgent.label}`,
    guidance: `Your weakest visible agent is ${weakestAgent.label}. Keep the next week centered on your comfort picks until the decision-making on ${weakestAgent.label} looks cleaner again.`,
    confidenceLabel: deriveSupportConfidenceFromSample(weakestAgent.matchCount),
    focusLabel: weakestAgent.label,
    evidence: [
      createEvidence({
        kind: "match_summary",
        label: `${weakestAgent.label} recent record`,
        detail: `Across ${weakestAgent.matchCount} recent matches on ${weakestAgent.label}, you went ${formatRecord(weakestAgent)} with a ${weakestAgent.winRate}% win rate.`,
        confidenceLabel: deriveSupportConfidenceFromSample(
          weakestAgent.matchCount,
        ),
      }),
    ],
  };
}

function buildQueueSupportNote(
  insights: WeeklyPlanAnalyticsInsight[],
  matches: AnalyticsMatchInput[],
  player: WeeklyPlanPlayerContext,
): WeeklyPlanSupportNote {
  const recentFormInsight = findInsight(insights, "poor_recent_form");
  const consistencyInsight = findInsight(insights, "inconsistent_kd");

  if (recentFormInsight) {
    return {
      type: "queue",
      title: "Queue note: stabilize the next block",
      guidance:
        "Treat the next set of ranked games like a reset block. Cut experimentation, stay on comfort picks, and review losses before you immediately requeue.",
      confidenceLabel: toStepConfidenceFromAnalytics(
        recentFormInsight.confidenceLabel,
      ),
      focusLabel: null,
      evidence: [
        createEvidence({
          kind: "analytics",
          label: recentFormInsight.title,
          detail: recentFormInsight.evidence,
          confidenceLabel: toStepConfidenceFromAnalytics(
            recentFormInsight.confidenceLabel,
          ),
        }),
      ],
    };
  }

  if (consistencyInsight) {
    return {
      type: "queue",
      title: "Queue note: narrow the session rules",
      guidance:
        "The session should stay narrow this week: one role, a small comfort pool, and a review stop whenever the same bad fight repeats.",
      confidenceLabel: toStepConfidenceFromAnalytics(
        consistencyInsight.confidenceLabel,
      ),
      focusLabel: null,
      evidence: [
        createEvidence({
          kind: "analytics",
          label: consistencyInsight.title,
          detail: consistencyInsight.evidence,
          confidenceLabel: toStepConfidenceFromAnalytics(
            consistencyInsight.confidenceLabel,
          ),
        }),
      ],
    };
  }

  const recentMatches = matches.slice(0, Math.min(5, matches.length));
  const wins = recentMatches.filter((match) => match.result === "WIN").length;
  const losses = recentMatches.filter((match) => match.result === "LOSS").length;
  const winRate =
    recentMatches.length === 0
      ? 0
      : Math.round((wins / recentMatches.length) * 100);

  return {
    type: "queue",
    title: "Queue note: protect the sample",
    guidance: `Your next queue block should stay aligned to your ${player.mainRole.toLowerCase()} role and strongest comfort picks so the next review sample is easier to read.`,
    confidenceLabel: deriveSupportConfidenceFromSample(recentMatches.length),
    focusLabel: null,
    evidence: [
      createEvidence({
        kind: "match_summary",
        label: "Recent queue sample",
        detail: `In your latest ${recentMatches.length} matches, you went ${wins}W-${losses}L with a ${winRate}% win rate. The plan keeps the next block controlled rather than experimental.`,
        confidenceLabel: deriveSupportConfidenceFromSample(recentMatches.length),
      }),
    ],
  };
}

function createPatternFromInsight(
  insight: WeeklyPlanAnalyticsInsight,
): WeeklyPlanPattern {
  return {
    title: insight.title,
    summary: insight.recommendation,
    confidenceLabel: toStepConfidenceFromAnalytics(insight.confidenceLabel),
    evidence: [
      createEvidence({
        kind: "analytics",
        label: insight.title,
        detail: insight.evidence,
        confidenceLabel: toStepConfidenceFromAnalytics(insight.confidenceLabel),
      }),
    ],
  };
}

function createPatternFromSupportNote(
  note: WeeklyPlanSupportNote,
): WeeklyPlanPattern {
  return {
    title: note.title,
    summary: note.guidance,
    confidenceLabel: note.confidenceLabel,
    evidence: note.evidence,
  };
}

function createCarryForwardPattern(
  checkIn: WeeklyPlanFeedbackContext,
): WeeklyPlanPattern {
  const lingeringLabels = checkIn.lingeringWeaknesses
    .map((goalKey) => getWeeklyPlanGoalDefinition(goalKey)?.label ?? goalKey)
    .join(", ");

  return {
    title: "Carry-forward from the last check-in",
    summary:
      lingeringLabels.length > 0
        ? `Your last check-in said ${lingeringLabels.toLowerCase()} still felt weak, so this week keeps that friction visible instead of pretending it is solved.`
        : "Your last check-in is folded into this plan so the next week does not reset from zero.",
    confidenceLabel: "exploratory",
    evidence: [createCheckInEvidence(checkIn)],
  };
}

function buildTopPatterns(input: {
  insights: WeeklyPlanAnalyticsInsight[];
  supportNotes: WeeklyPlanSupportNote[];
  goalSnapshot: WeeklyPlanGoalSnapshot;
  lastCheckIn?: WeeklyPlanFeedbackContext | null | undefined;
}) {
  const patterns: WeeklyPlanPattern[] = [];

  for (const insight of input.insights.slice(0, WEEKLY_PLAN_LIMITS.topPatterns)) {
    patterns.push(createPatternFromInsight(insight));
  }

  if (patterns.length === 0) {
    for (const note of input.supportNotes.slice(0, WEEKLY_PLAN_LIMITS.topPatterns)) {
      patterns.push(createPatternFromSupportNote(note));
    }
  }

  if (input.lastCheckIn && patterns.length < WEEKLY_PLAN_LIMITS.topPatterns) {
    patterns.push(createCarryForwardPattern(input.lastCheckIn));
  }

  if (patterns.length < WEEKLY_PLAN_LIMITS.topPatterns) {
    const focusLabel = input.goalSnapshot.goalLabels.join(", ");

    patterns.push({
      title: "Player improvement focus",
      summary:
        input.goalSnapshot.customFocusNote != null
          ? `You asked Clutchgrid to keep this week centered on ${focusLabel} and "${input.goalSnapshot.customFocusNote}".`
          : `You asked Clutchgrid to keep this week centered on ${focusLabel}.`,
      confidenceLabel: "exploratory",
      evidence: input.goalSnapshot.selectedGoals.map((goalKey) =>
        createGoalEvidence(goalKey),
      ),
    });
  }

  return patterns.slice(0, WEEKLY_PLAN_LIMITS.topPatterns);
}

function getPrimaryInsight(
  insights: WeeklyPlanAnalyticsInsight[],
) {
  return insights[0] ?? null;
}

function buildHeadline(
  mode: WeeklyPlanMode,
  primaryGoal: WeeklyPlanGoalKey,
  mapNote: WeeklyPlanSupportNote,
  agentNote: WeeklyPlanSupportNote,
) {
  const goal = getWeeklyPlanGoalDefinition(primaryGoal);

  if (mode === "starter") {
    return `Starter week: build a sharper ${goal?.label.toLowerCase() ?? "improvement"} loop`;
  }

  if (primaryGoal === "map_discipline" && mapNote.focusLabel) {
    return `Rebuild discipline on ${mapNote.focusLabel} this week`;
  }

  if (primaryGoal === "agent_pool" && agentNote.focusLabel) {
    return "Protect your comfort pool and trim the weak pick";
  }

  return `${goal?.label ?? "Weekly focus"} with sharper structure and review`;
}

function buildObjective(input: {
  primaryGoal: WeeklyPlanGoalKey;
  goalSnapshot: WeeklyPlanGoalSnapshot;
  mapNote: WeeklyPlanSupportNote;
  agentNote: WeeklyPlanSupportNote;
  player: WeeklyPlanPlayerContext;
}) {
  const goal = getWeeklyPlanGoalDefinition(input.primaryGoal);
  const roleNote = getRoleDisciplineNote(input.player.mainRole);

  return joinSentences([
    `This week is about ${goal?.label.toLowerCase() ?? "improvement focus"} without losing your ${input.player.mainRole.toLowerCase()} comfort floor.`,
    input.mapNote.focusLabel
      ? `Respect ${input.mapNote.focusLabel} as the map that currently needs more discipline.`
      : null,
    input.agentNote.focusLabel
      ? `Keep ${input.agentNote.focusLabel} situational until the sample stabilizes.`
      : null,
    roleNote,
    input.goalSnapshot.customFocusNote
      ? `You also asked Clutchgrid to keep "${input.goalSnapshot.customFocusNote}" visible in the plan.`
      : null,
  ]);
}

function buildSummary(input: {
  matches: AnalyticsMatchInput[];
  goalSnapshot: WeeklyPlanGoalSnapshot;
  sourceInsightCount: number;
  mode: WeeklyPlanMode;
}) {
  const goalLabels = input.goalSnapshot.goalLabels.join(", ");

  if (input.mode === "starter") {
    return `Built from ${input.matches.length} imported matches and your current focus on ${goalLabels}. This is a starter plan, so the guidance stays honest and process-first until the sample gets stronger.`;
  }

  return `Built from ${input.matches.length} imported matches, ${input.sourceInsightCount} stored analytics signal${input.sourceInsightCount === 1 ? "" : "s"}, and your current focus on ${goalLabels}.`;
}

function buildMeasurementPrompt(
  primaryGoal: WeeklyPlanGoalKey,
  primaryInsight: WeeklyPlanAnalyticsInsight | null,
  mapNote: WeeklyPlanSupportNote,
  agentNote: WeeklyPlanSupportNote,
) {
  const goal = getWeeklyPlanGoalDefinition(primaryGoal);

  if (primaryInsight?.kind === "bad_map" && mapNote.focusLabel) {
    return `By the end of the week, check whether your next ${mapNote.focusLabel} games felt more controlled and whether you avoided blind queueing it without a plan.`;
  }

  if (primaryInsight?.kind === "weak_agent" && agentNote.focusLabel) {
    return `By the end of the week, check whether trimming ${agentNote.focusLabel} out of default ranked volume made your agent decisions faster and cleaner.`;
  }

  if (primaryInsight?.kind === "poor_recent_form") {
    return "By the end of the week, compare the next three games to the recent slump and note whether the reset rules stabilized your session.";
  }

  if (primaryInsight?.kind === "inconsistent_kd") {
    return "By the end of the week, check whether your worst outlier games looked less chaotic and whether the same early-fight mistake repeated less often.";
  }

  return goal?.measureFocus ?? "Measure whether the week felt more controlled and repeatable than the last one.";
}

function buildNextThreeMatchesFocus(input: {
  primaryGoal: WeeklyPlanGoalKey;
  mapNote: WeeklyPlanSupportNote;
  agentNote: WeeklyPlanSupportNote;
  queueNote: WeeklyPlanSupportNote;
  goalSnapshot: WeeklyPlanGoalSnapshot;
}): WeeklyPlanNextMatchesFocus {
  const goal = getWeeklyPlanGoalDefinition(input.primaryGoal);
  const focusPoints: string[] = [...(goal?.nextThreeMatchesFocus ?? [])];

  if (input.mapNote.focusLabel) {
    focusPoints[0] = `If ${input.mapNote.focusLabel} appears, only play it with a comfort setup or clear pre-match plan.`;
  }

  if (input.agentNote.focusLabel) {
    focusPoints[1] = `Commit to comfort picks over ${input.agentNote.focusLabel} unless the comp clearly demands it.`;
  }

  focusPoints[2] =
    input.queueNote.confidenceLabel === "high"
      ? "After every loss, take a review pause before you queue again."
      : focusPoints[2] ??
        "After every game, log the one round that best matches this week’s focus.";

  const evidence = [
    ...input.mapNote.evidence,
    ...input.agentNote.evidence,
    ...input.queueNote.evidence,
    ...input.goalSnapshot.selectedGoals.map((goalKey) =>
      createGoalEvidence(goalKey),
    ),
  ];

  return {
    title: "Next 3 matches focus",
    confidenceLabel: deriveConfidenceFromEvidence(evidence),
    focusPoints: focusPoints.slice(0, WEEKLY_PLAN_LIMITS.nextThreeGames),
    evidence,
  };
}

function buildReviewChecklist(input: {
  goalSnapshot: WeeklyPlanGoalSnapshot;
  primaryGoal: WeeklyPlanGoalKey;
  mapNote: WeeklyPlanSupportNote;
  queueNote: WeeklyPlanSupportNote;
}) {
  const primaryGoalLabel =
    getWeeklyPlanGoalDefinition(input.primaryGoal)?.label ?? input.primaryGoal;

  return [
    {
      id: "follow-stop-rule",
      label: "Check whether you followed the stop-doing rule",
      prompt: `After each session, write down whether you actually removed the main leak tied to ${primaryGoalLabel.toLowerCase()}.`,
    },
    {
      id: "save-rounds",
      label: "Save two rounds that explain the week",
      prompt: input.mapNote.focusLabel
        ? `Save one ${input.mapNote.focusLabel} round and one round tied to ${primaryGoalLabel.toLowerCase()}.`
        : `Save two rounds that best explain the current ${primaryGoalLabel.toLowerCase()} focus.`,
    },
    {
      id: "queue-discipline",
      label: "Review the queue discipline",
      prompt: input.queueNote.guidance,
    },
    {
      id: "end-week-checkin",
      label: "Complete the end-of-week check-in",
      prompt:
        "At the end of the week, record whether you followed the plan, whether the target metric moved, and what still felt weak.",
    },
  ].slice(0, WEEKLY_PLAN_LIMITS.reviewChecklistItems);
}

function buildStepSet(input: {
  primaryGoal: WeeklyPlanGoalKey;
  secondaryGoal: WeeklyPlanGoalKey | null;
  player: WeeklyPlanPlayerContext;
  goalSnapshot: WeeklyPlanGoalSnapshot;
  primaryInsight: WeeklyPlanAnalyticsInsight | null;
  mapNote: WeeklyPlanSupportNote;
  agentNote: WeeklyPlanSupportNote;
  queueNote: WeeklyPlanSupportNote;
  carryForwardReflection: string | null;
  lastCheckIn?: WeeklyPlanFeedbackContext | null | undefined;
}) {
  const primaryGoal = getWeeklyPlanGoalDefinition(input.primaryGoal);
  const secondaryGoal = input.secondaryGoal
    ? getWeeklyPlanGoalDefinition(input.secondaryGoal)
    : null;
  const roleNote =
    primaryGoal?.roleNotes?.[input.player.mainRole] ??
    getRoleDisciplineNote(input.player.mainRole);
  const goalEvidence = input.goalSnapshot.selectedGoals.map((goalKey) =>
    createGoalEvidence(goalKey),
  );
  const knowledgeEvidence = (primaryGoal?.knowledgeIds ?? []).flatMap((noteId) =>
    createKnowledgeEvidence(noteId),
  );
  const checkInEvidence = input.lastCheckIn
    ? [createCheckInEvidence(input.lastCheckIn)]
    : [];

  const stepOneEvidence = [
    ...goalEvidence,
    ...input.mapNote.evidence,
    ...input.agentNote.evidence,
    ...checkInEvidence,
  ];
  const stepTwoEvidence = [
    createProfileEvidence(input.player),
    ...goalEvidence,
    ...input.queueNote.evidence,
    ...knowledgeEvidence.slice(0, 1),
  ];
  const stepThreeEvidence = [
    ...goalEvidence,
    ...input.mapNote.evidence.slice(0, 1),
    ...input.agentNote.evidence.slice(0, 1),
    ...input.queueNote.evidence.slice(0, 1),
  ];
  const stepFourEvidence = [
    ...goalEvidence,
    ...knowledgeEvidence,
    ...checkInEvidence,
  ];
  const stepFiveEvidence = [
    ...input.queueNote.evidence,
    ...input.mapNote.evidence.slice(0, 1),
    ...input.agentNote.evidence.slice(0, 1),
    ...goalEvidence,
  ];

  return [
    {
      id: "stop-doing",
      title: WEEKLY_PLAN_STEP_TITLES[0],
      action: joinSentences([
        primaryGoal?.stopDoing,
        input.mapNote.focusLabel
          ? `Do not queue ${input.mapNote.focusLabel} on autopilot this week.`
          : null,
        input.agentNote.focusLabel && input.primaryGoal === "agent_pool"
          ? `Keep ${input.agentNote.focusLabel} out of your blind rotation unless the comp clearly needs it.`
          : null,
        input.carryForwardReflection,
      ]),
      whyItMatters: joinSentences([
        `${primaryGoal?.label ?? "This focus"} is the week’s anchor.`,
        roleNote,
      ]),
      confidenceLabel: deriveConfidenceFromEvidence(stepOneEvidence),
      evidence: stepOneEvidence,
    },
    {
      id: "match-focus",
      title: WEEKLY_PLAN_STEP_TITLES[1],
      action: joinSentences([
        primaryGoal?.matchFocus,
        input.mapNote.focusLabel
          ? `When ${input.mapNote.focusLabel} appears, slow the first contact down until your utility or info actually lands.`
          : null,
        secondaryGoal
          ? `Keep ${secondaryGoal.label.toLowerCase()} visible too, but do not let it replace the main focus mid-session.`
          : null,
      ]),
      whyItMatters: joinSentences([roleNote, input.queueNote.guidance]),
      confidenceLabel: deriveConfidenceFromEvidence(stepTwoEvidence),
      evidence: stepTwoEvidence,
    },
    {
      id: "review-after-matches",
      title: WEEKLY_PLAN_STEP_TITLES[2],
      action: joinSentences([
        primaryGoal?.reviewFocus,
        input.mapNote.focusLabel
          ? `At least one saved round this week should come from ${input.mapNote.focusLabel}.`
          : null,
        input.agentNote.focusLabel
          ? `If ${input.agentNote.focusLabel} still shows up in ranked, tag whether the problem was comp fit, utility confidence, or pace mismatch.`
          : null,
      ]),
      whyItMatters:
        "The review loop is where this plan stops being generic and starts becoming repeatable.",
      confidenceLabel: deriveConfidenceFromEvidence(stepThreeEvidence),
      evidence: stepThreeEvidence,
    },
    {
      id: "practice-week",
      title: WEEKLY_PLAN_STEP_TITLES[3],
      action: joinSentences([
        primaryGoal?.practiceFocus,
        primaryGoal?.knowledgeIds[0]
          ? createKnowledgeEvidence(primaryGoal.knowledgeIds[0])[0]?.detail
          : null,
      ]),
      whyItMatters:
        "The practice block should sharpen one repeatable behavior, not split into five unrelated drills.",
      confidenceLabel: deriveConfidenceFromEvidence(stepFourEvidence),
      evidence: stepFourEvidence,
    },
    {
      id: "measure-improvement",
      title: WEEKLY_PLAN_STEP_TITLES[4],
      action: buildMeasurementPrompt(
        input.primaryGoal,
        input.primaryInsight,
        input.mapNote,
        input.agentNote,
      ),
      whyItMatters:
        "The week only counts if you can tell whether the target behavior or signal actually moved.",
      confidenceLabel: deriveConfidenceFromEvidence(stepFiveEvidence),
      evidence: stepFiveEvidence,
    },
  ] satisfies WeeklyPlanStep[];
}

export function buildWeeklyPlan({
  analyticsBatchGeneratedAt,
  insights,
  matches,
  player,
  lastCheckIn,
}: WeeklyPlanBuildInput): GeneratedWeeklyPlan {
  const analyticsInsights = parseAnalyticsInsights(insights);
  const goalSnapshot = resolveGoalSnapshot(player, analyticsInsights);
  const focusGoals = goalSnapshot.selectedGoals
    .map((goalKey) => getWeeklyPlanGoalDefinition(goalKey))
    .filter(
      (
        goal,
      ): goal is NonNullable<ReturnType<typeof getWeeklyPlanGoalDefinition>> =>
        goal != null,
    )
    .slice(0, WEEKLY_PLAN_LIMITS.focusGoals)
    .map((goal) => ({
      key: goal.key,
      label: goal.label,
      description: goal.description,
    }));
  const primaryGoal = goalSnapshot.selectedGoals[0] ?? "round_review_habits";
  const secondaryGoal = goalSnapshot.selectedGoals[1] ?? null;
  const mapNote = buildMapSupportNote(analyticsInsights, matches);
  const agentNote = buildAgentSupportNote(analyticsInsights, matches);
  const queueNote = buildQueueSupportNote(analyticsInsights, matches, player);
  const carryForwardReflection = buildCarryForwardReflection(lastCheckIn);
  const supportNotes = [mapNote, agentNote, queueNote];
  const topPatterns = buildTopPatterns({
    insights: analyticsInsights,
    supportNotes,
    goalSnapshot,
    lastCheckIn,
  });
  const primaryInsight = getPrimaryInsight(analyticsInsights);
  const mode: WeeklyPlanMode =
    matches.length < 5 || analyticsInsights.length === 0
      ? "starter"
      : goalSnapshot.sourceKind === "explicit"
        ? "hybrid"
        : "signal_driven";

  return {
    generatedFromMatchCount: matches.length,
    headline: buildHeadline(mode, primaryGoal, mapNote, agentNote),
    objective: buildObjective({
      primaryGoal,
      goalSnapshot,
      mapNote,
      agentNote,
      player,
    }),
    summary: buildSummary({
      matches,
      goalSnapshot,
      sourceInsightCount: analyticsInsights.length,
      mode,
    }),
    goalSnapshot,
    planSnapshot: {
      mode,
      generatedAt: new Date().toISOString(),
      analyticsBatchGeneratedAt,
      sourceInsightIds: analyticsInsights.map((insight) => insight.id),
      focusGoals,
      customGoalNote: goalSnapshot.customFocusNote ?? null,
      topPatterns,
      steps: buildStepSet({
        primaryGoal,
        secondaryGoal,
        player,
        goalSnapshot,
        primaryInsight,
        mapNote,
        agentNote,
        queueNote,
        carryForwardReflection,
        lastCheckIn,
      }),
      supportNotes,
      nextThreeMatchesFocus: buildNextThreeMatchesFocus({
        primaryGoal,
        mapNote,
        agentNote,
        queueNote,
        goalSnapshot,
      }),
      reviewChecklist: buildReviewChecklist({
        goalSnapshot,
        primaryGoal,
        mapNote,
        queueNote,
      }),
      carryForwardReflection,
      knowledgeSources: buildKnowledgeSources(goalSnapshot),
    },
  };
}

interface LegacyStoredWeeklyPlanInput {
  id: string;
  version?: number | null | undefined;
  status: PlanStatus;
  sourceAnalyticsBatchId?: string | null | undefined;
  generatedFromMatchCount: number;
  headline?: string | null | undefined;
  objective?: string | null | undefined;
  summary: string;
  goalSnapshot?: unknown;
  planSnapshot?: unknown;
  legacyPriorities?: unknown;
  legacyRecommendationSnapshot?: unknown;
  createdAt: Date;
  updatedAt: Date;
  checkIn?: unknown;
  legacyVersionFallback?: number | undefined;
}

function sanitizeLegacyText(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function collectLegacyStrings(
  value: unknown,
  options: {
    preferredKeys?: string[];
    limit?: number;
    depth?: number;
  } = {},
) {
  const results: string[] = [];
  const preferredKeys = new Set(options.preferredKeys ?? []);
  const maxDepth = options.depth ?? 5;
  const maxItems = options.limit ?? 12;

  function pushValue(candidate: unknown) {
    if (typeof candidate !== "string") {
      return;
    }

    const normalized = sanitizeLegacyText(candidate);

    if (normalized.length < 8 || results.includes(normalized)) {
      return;
    }

    results.push(normalized);
  }

  function visit(candidate: unknown, depth: number) {
    if (depth > maxDepth || results.length >= maxItems || candidate == null) {
      return;
    }

    if (typeof candidate === "string") {
      pushValue(candidate);
      return;
    }

    if (Array.isArray(candidate)) {
      for (const item of candidate) {
        visit(item, depth + 1);

        if (results.length >= maxItems) {
          return;
        }
      }

      return;
    }

    if (typeof candidate === "object") {
      const record = candidate as Record<string, unknown>;

      for (const key of preferredKeys) {
        if (key in record) {
          visit(record[key], depth + 1);
        }
      }

      for (const [key, nestedValue] of Object.entries(record)) {
        if (preferredKeys.has(key)) {
          continue;
        }

        visit(nestedValue, depth + 1);

        if (results.length >= maxItems) {
          return;
        }
      }
    }
  }

  visit(value, 0);

  return results;
}

function pickLegacyGoalFocus(text: string): WeeklyPlanGoalKey | null {
  const normalizedText = text.toLowerCase();
  const matchers: Array<[WeeklyPlanGoalKey, RegExp]> = [
    ["first_deaths", /\bfirst death|\boverpeek|\bego peek|\bentry death/],
    ["utility_usage", /\butility|\bsmoke|\bflash|\bstun|\bmol(ly)?|\bdrone/],
    ["map_discipline", /\bmap\b|\bsplit\b|\bascent\b|\bbind\b|\blotus\b|\bhaven\b|\bdiscipline/],
    ["agent_pool", /\bagent\b|\bpool\b|\bcomfort pick|\bjett\b|\bomen\b|\bviper\b|\bcypher/],
    ["communication", /\bcomms?\b|\bcallout|\binfo\b|\bcommunication/],
    ["positioning", /\bposition(ing)?\b|\bangle|\btrade\b|\bspacing/],
    ["clutch_conversion", /\bclutch|\b1v[0-9]|\bpost-plant/],
    ["aim_consistency", /\baim\b|\bduel|\bk\/d\b|\bkd\b|\bmechanic/],
    ["round_review_habits", /\breview\b|\bvod\b|\bround\b|\bhabit/],
  ];

  for (const [goalKey, pattern] of matchers) {
    if (pattern.test(normalizedText)) {
      return goalKey;
    }
  }

  return null;
}

function buildLegacyGoalSnapshot(input: LegacyStoredWeeklyPlanInput): WeeklyPlanGoalSnapshot {
  const seededGoals =
    input.goalSnapshot != null
      ? collectLegacyStrings(input.goalSnapshot, {
          preferredKeys: ["goalLabels", "label", "selectedGoals"],
          limit: WEEKLY_PLAN_LIMITS.focusGoals,
        })
      : [];
  const legacyTexts = [
    input.summary,
    ...collectLegacyStrings(input.legacyPriorities, {
      preferredKeys: ["title", "label", "summary", "description"],
      limit: 6,
    }),
    ...collectLegacyStrings(input.legacyRecommendationSnapshot, {
      preferredKeys: ["title", "label", "summary", "recommendation", "action"],
      limit: 6,
    }),
  ];
  const inferredGoals = legacyTexts.reduce<WeeklyPlanGoalKey[]>((selectedGoals, text) => {
    const goalKey = pickLegacyGoalFocus(text);

    if (!goalKey || selectedGoals.includes(goalKey)) {
      return selectedGoals;
    }

    return [...selectedGoals, goalKey];
  }, []);
  const selectedGoals: WeeklyPlanGoalKey[] =
    inferredGoals.length > 0
      ? inferredGoals.slice(0, WEEKLY_PLAN_LIMITS.focusGoals)
      : ["round_review_habits"];

  return {
    sourceKind: "profile_defaults",
    selectedGoals,
    goalLabels:
      seededGoals.length > 0
        ? seededGoals.slice(0, WEEKLY_PLAN_LIMITS.focusGoals)
        : selectedGoals.map(
            (goalKey) => getWeeklyPlanGoalDefinition(goalKey)?.label ?? goalKey,
          ),
    customFocusNote: null,
  };
}

function buildLegacyFocusGoals(goalSnapshot: WeeklyPlanGoalSnapshot) {
  return goalSnapshot.selectedGoals.map((goalKey) => {
    const goal = getWeeklyPlanGoalDefinition(goalKey);

    return {
      key: goalKey,
      label: goal?.label ?? goalKey,
      description:
        goal?.description ??
        "Carry this focus into the next planning cycle with a lighter-confidence legacy snapshot.",
    };
  });
}

function buildLegacyTopPatterns(
  goalSnapshot: WeeklyPlanGoalSnapshot,
  input: LegacyStoredWeeklyPlanInput,
) {
  const priorityTexts = collectLegacyStrings(input.legacyPriorities, {
    preferredKeys: ["title", "label", "summary", "description"],
    limit: WEEKLY_PLAN_LIMITS.topPatterns,
  });
  const fallbackSummary = sanitizeLegacyText(input.summary);
  const primaryGoalKey = goalSnapshot.selectedGoals[0] ?? "round_review_habits";
  const primaryGoal = getWeeklyPlanGoalDefinition(primaryGoalKey);
  const topPatterns = (priorityTexts.length > 0 ? priorityTexts : [fallbackSummary])
    .slice(0, WEEKLY_PLAN_LIMITS.topPatterns)
    .map<WeeklyPlanPattern>((text, index) => ({
      title:
        index === 0
          ? `Legacy focus: ${primaryGoal?.label ?? "Weekly improvement"}`
          : `Legacy pattern ${index + 1}`,
      summary: text,
      confidenceLabel: "exploratory",
      evidence: [
        createEvidence({
          kind: "match_summary",
          label: index === 0 ? "Saved weekly summary" : `Saved priority ${index + 1}`,
          detail: text,
          confidenceLabel: "exploratory",
        }),
      ],
    }));

  while (topPatterns.length < WEEKLY_PLAN_LIMITS.topPatterns) {
    topPatterns.push({
      title: "Legacy plan context",
      summary:
        "This plan was created before the newer snapshot model, so Clutchgrid is carrying its summary forward with lower-confidence structure.",
      confidenceLabel: "exploratory",
      evidence: [
        createEvidence({
          kind: "match_summary",
          label: "Legacy snapshot upgrade",
          detail:
            "Older weekly plans are being adapted into the current planning workspace without changing the original stored summary.",
          confidenceLabel: "exploratory",
        }),
      ],
    });
  }

  return topPatterns;
}

function buildLegacyStepSet(
  goalSnapshot: WeeklyPlanGoalSnapshot,
  input: LegacyStoredWeeklyPlanInput,
) {
  const goalDefinitions = goalSnapshot.selectedGoals.map((goalKey) =>
    getWeeklyPlanGoalDefinition(goalKey),
  );
  const primaryGoal = goalDefinitions[0];
  const recommendationTexts = collectLegacyStrings(input.legacyRecommendationSnapshot, {
    preferredKeys: ["title", "label", "summary", "description", "recommendation", "action"],
    limit: WEEKLY_PLAN_LIMITS.steps,
  });
  const summaryEvidence = createEvidence({
    kind: "match_summary",
    label: "Saved weekly summary",
    detail: sanitizeLegacyText(input.summary),
    confidenceLabel: "exploratory",
  });

  return WEEKLY_PLAN_STEP_TITLES.map<WeeklyPlanStep>((title, index) => {
    const fallbackAction =
      index === 0
        ? primaryGoal?.stopDoing
        : index === 1
          ? primaryGoal?.matchFocus
          : index === 2
            ? primaryGoal?.reviewFocus
            : index === 3
              ? primaryGoal?.practiceFocus
              : primaryGoal?.measureFocus;
    const action = recommendationTexts[index] ?? fallbackAction ?? input.summary;

    return {
      id: `legacy-step-${index + 1}`,
      title,
      action: sanitizeLegacyText(action),
      whyItMatters:
        index === 4
          ? "This older plan did not store structured confidence, so Clutchgrid is keeping the measurement step honest and lightweight."
          : "This step was reconstructed from the earlier weekly-plan format so you can still review it inside the current workspace.",
      confidenceLabel: "exploratory",
      evidence: [summaryEvidence],
    };
  });
}

function buildLegacySupportNotes(
  goalSnapshot: WeeklyPlanGoalSnapshot,
  input: LegacyStoredWeeklyPlanInput,
) {
  const primaryGoalKey = goalSnapshot.selectedGoals[0] ?? "round_review_habits";
  const secondaryGoalKey =
    goalSnapshot.selectedGoals[1] ?? primaryGoalKey;
  const primaryGoal = getWeeklyPlanGoalDefinition(primaryGoalKey);
  const secondaryGoal = getWeeklyPlanGoalDefinition(
    secondaryGoalKey,
  );
  const evidence = [
    createEvidence({
      kind: "match_summary",
      label: "Legacy weekly summary",
      detail: sanitizeLegacyText(input.summary),
      confidenceLabel: "exploratory",
    }),
  ];

  return [
    {
      type: "map" as const,
      title: "Map note from legacy plan",
      guidance:
        primaryGoal?.reviewFocus ??
        "Use your next map review block to connect the old weekly summary to one repeatable map mistake.",
      confidenceLabel: "exploratory" as const,
      focusLabel: null,
      evidence,
    },
    {
      type: "agent" as const,
      title: "Agent note from legacy plan",
      guidance:
        secondaryGoal?.matchFocus ??
        "Keep your next queue block anchored to comfort agents so the next plan has a clearer sample.",
      confidenceLabel: "exploratory" as const,
      focusLabel: null,
      evidence,
    },
    {
      type: "queue" as const,
      title: "Queue discipline note",
      guidance:
        "Treat this legacy plan as a carry-forward baseline and keep the next queue block narrow enough for a cleaner refresh.",
      confidenceLabel: "exploratory" as const,
      focusLabel: null,
      evidence,
    },
  ];
}

function buildLegacyNextThreeMatchesFocus(
  goalSnapshot: WeeklyPlanGoalSnapshot,
  input: LegacyStoredWeeklyPlanInput,
) {
  const primaryGoalKey = goalSnapshot.selectedGoals[0] ?? "round_review_habits";
  const goal = getWeeklyPlanGoalDefinition(primaryGoalKey);
  const recommendationTexts = collectLegacyStrings(input.legacyRecommendationSnapshot, {
    preferredKeys: ["summary", "recommendation", "action", "title"],
    limit: WEEKLY_PLAN_LIMITS.nextThreeGames,
  });
  const focusPoints =
    recommendationTexts.length > 0
      ? recommendationTexts
      : (goal?.nextThreeMatchesFocus ?? [
          "Keep your next queue block narrow enough that the next weekly refresh has a cleaner sample.",
          "After each game, save one round that matches the main coaching focus.",
          "Avoid changing agents or pacing rules mid-session unless the comp clearly demands it.",
        ]);

  return {
    title: "Next 3 matches focus",
    confidenceLabel: "exploratory" as const,
    focusPoints: focusPoints.slice(0, WEEKLY_PLAN_LIMITS.nextThreeGames),
    evidence: [
      createEvidence({
        kind: "match_summary",
        label: "Legacy plan carry-forward",
        detail:
          "These next-match reminders were reconstructed from the earlier weekly-plan format and should be treated as starter guidance.",
        confidenceLabel: "exploratory",
      }),
    ],
  };
}

function buildLegacyReviewChecklist(goalSnapshot: WeeklyPlanGoalSnapshot) {
  const primaryGoalKey = goalSnapshot.selectedGoals[0] ?? "round_review_habits";
  const goalLabel =
    getWeeklyPlanGoalDefinition(primaryGoalKey)?.label ??
    "this week’s focus";

  return [
    {
      id: "legacy-stop-rule",
      label: "Check whether you followed the main stop-doing rule",
      prompt: `After each session, note whether you actually removed the main leak tied to ${goalLabel.toLowerCase()}.`,
    },
    {
      id: "legacy-round-save",
      label: "Save one round that proves the week’s pattern",
      prompt:
        "Keep at least one round or note that explains whether the old weekly focus still shows up in your current sample.",
    },
    {
      id: "legacy-queue-shape",
      label: "Keep the queue block readable",
      prompt:
        "Avoid widening your agent pool or queue pattern so the next Clutchgrid refresh can produce a sharper plan.",
    },
    {
      id: "legacy-checkin",
      label: "Refresh this plan when your sample changes",
      prompt:
        "Generate a new weekly plan after the next meaningful match sample so the newer snapshot model replaces this legacy carry-forward.",
    },
  ];
}

function buildLegacyStoredWeeklyPlan(input: LegacyStoredWeeklyPlanInput): StoredWeeklyPlan {
  const goalSnapshot = buildLegacyGoalSnapshot(input);
  const legacyObjective =
    input.objective ??
    (sanitizeLegacyText(input.summary) ||
      "Clutchgrid carried this earlier weekly plan into the new snapshot workspace with a lower-confidence structure.");
  const planSnapshot: WeeklyPlanSnapshot = {
    mode: "starter",
    generatedAt: input.createdAt.toISOString(),
    analyticsBatchGeneratedAt: null,
    sourceInsightIds: [],
    focusGoals: buildLegacyFocusGoals(goalSnapshot),
    customGoalNote: null,
    topPatterns: buildLegacyTopPatterns(goalSnapshot, input),
    steps: buildLegacyStepSet(goalSnapshot, input),
    supportNotes: buildLegacySupportNotes(goalSnapshot, input),
    nextThreeMatchesFocus: buildLegacyNextThreeMatchesFocus(goalSnapshot, input),
    reviewChecklist: buildLegacyReviewChecklist(goalSnapshot),
    carryForwardReflection:
      "This snapshot was created before the newer weekly-plan model and has been adapted for compatibility.",
    knowledgeSources: buildKnowledgeSources(goalSnapshot),
  };

  return storedWeeklyPlanSchema.parse({
    id: input.id,
    version: input.version ?? input.legacyVersionFallback ?? 1,
    isLegacySnapshot: true,
    status: input.status,
    sourceAnalyticsBatchId: input.sourceAnalyticsBatchId ?? null,
    generatedFromMatchCount: input.generatedFromMatchCount,
    headline:
      input.headline ??
      `Legacy weekly plan: ${goalSnapshot.goalLabels[0] ?? "Carry the focus forward"}`,
    objective: legacyObjective,
    summary: sanitizeLegacyText(input.summary),
    goalSnapshot,
    planSnapshot,
    createdAt: input.createdAt,
    updatedAt: input.updatedAt,
    checkIn: input.checkIn ?? null,
  }) satisfies StoredWeeklyPlan;
}

export function parseStoredWeeklyPlan(input: {
  id: string;
  version?: number | null;
  status: PlanStatus;
  sourceAnalyticsBatchId?: string | null;
  generatedFromMatchCount: number;
  headline?: string | null;
  objective?: string | null;
  summary: string;
  goalSnapshot?: unknown;
  planSnapshot?: unknown;
  legacyPriorities?: unknown;
  legacyRecommendationSnapshot?: unknown;
  createdAt: Date;
  updatedAt: Date;
  checkIn?: unknown;
  legacyVersionFallback?: number;
}) {
  if (
    input.version == null ||
    input.headline == null ||
    input.objective == null ||
    input.goalSnapshot == null ||
    input.planSnapshot == null
  ) {
    return buildLegacyStoredWeeklyPlan(input);
  }

  return storedWeeklyPlanSchema.parse({
    ...input,
    isLegacySnapshot: false,
    sourceAnalyticsBatchId: input.sourceAnalyticsBatchId ?? null,
    goalSnapshot: input.goalSnapshot,
    planSnapshot: input.planSnapshot,
    checkIn: input.checkIn ?? null,
  }) satisfies StoredWeeklyPlan;
}

export function parseStoredWeeklyPlanCheckIn(input: {
  id: string;
  followThrough: WeeklyPlanFollowThrough;
  targetMetricStatus: WeeklyPlanMetricStatus;
  lingeringWeaknesses: string[];
  reflectionNotes?: string | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return storedWeeklyPlanCheckInSchema.parse(
    {
      ...input,
      reflectionNotes: input.reflectionNotes ?? null,
    },
  ) satisfies StoredWeeklyPlanCheckIn;
}

export function hasMatchingPlanContext(
  plan: StoredWeeklyPlan,
  analyticsBatchId: string | null,
  goalSnapshot: WeeklyPlanGoalSnapshot,
  generatedFromMatchCount: number,
) {
  if (plan.isLegacySnapshot) {
    return false;
  }

  if (plan.generatedFromMatchCount !== generatedFromMatchCount) {
    return false;
  }

  if ((plan.sourceAnalyticsBatchId ?? null) !== analyticsBatchId) {
    return false;
  }

  if (plan.goalSnapshot.selectedGoals.length !== goalSnapshot.selectedGoals.length) {
    return false;
  }

  if (
    plan.goalSnapshot.customFocusNote !==
    (goalSnapshot.customFocusNote ?? null)
  ) {
    return false;
  }

  return plan.goalSnapshot.selectedGoals.every(
    (goalKey, index) => goalKey === goalSnapshot.selectedGoals[index],
  );
}

export function getWeeklyPlanSourceInsightCount(plan: StoredWeeklyPlan) {
  return plan.planSnapshot.sourceInsightIds.length;
}
