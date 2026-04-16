import { InsightType, MatchResult, PlanStatus } from "@prisma/client";

import {
  buildWeeklyPlan,
  hasMatchingPlanContext,
  parseStoredWeeklyPlan,
  type WeeklyPlanFeedbackContext,
  type WeeklyPlanPlayerContext,
} from "@/features/weekly-plans/domain/weekly-plan";

function createPlayer(
  overrides: Partial<WeeklyPlanPlayerContext> = {},
): WeeklyPlanPlayerContext {
  return {
    displayName: "Demo Controller",
    rankBand: "GOLD",
    mainRole: "CONTROLLER",
    preferredAgents: ["Omen", "Viper"],
    weeklyGoals: ["Improve map pool discipline"],
    improvementFocuses: ["map_discipline", "agent_pool"],
    improvementFocusNote: "Keep the plan strict on weak maps and weak comfort picks.",
    playStyleNotes: "Prefers slower defaults and post-plant structure.",
    scheduleSummary: "Tue/Thu 8-10 PM IST",
    ...overrides,
  };
}

function createMatch(
  index: number,
  input: {
    map: string;
    agent: string;
    result: MatchResult;
    kills: number;
    deaths: number;
    averageCombatScore: number | null;
  },
) {
  return {
    id: `match-${index}`,
    startedAt: new Date(Date.UTC(2026, 3, 10 - index, 18, 0, 0)),
    map: input.map,
    agent: input.agent,
    result: input.result,
    kills: input.kills,
    deaths: input.deaths,
    assists: 5 + (index % 4),
    averageCombatScore: input.averageCombatScore,
  };
}

function createInsight(input: {
  id: string;
  type: InsightType;
  kind: "bad_map" | "weak_agent" | "poor_recent_form";
  title: string;
  evidence: string;
  recommendation: string;
  confidenceScore: number;
  confidenceLabel: "low" | "medium" | "high";
  sampleSize: number;
  baselineWindowSize: number;
  payload: Record<string, unknown>;
}) {
  return {
    id: input.id,
    type: input.type,
    title: input.title,
    evidence: input.evidence,
    recommendation: input.recommendation,
    confidenceScore: input.confidenceScore,
    confidenceLabel: input.confidenceLabel,
    windowSize: input.sampleSize,
    sampleSize: input.sampleSize,
    baselineWindowSize: input.baselineWindowSize,
    generatedAt: new Date("2026-04-08T12:00:00.000Z"),
    payload: {
      kind: input.kind,
      confidenceLabel: input.confidenceLabel,
      sampleSize: input.sampleSize,
      baselineWindowSize: input.baselineWindowSize,
      ...input.payload,
    },
  };
}

function createLastCheckIn(
  overrides: Partial<WeeklyPlanFeedbackContext> = {},
): WeeklyPlanFeedbackContext {
  return {
    followThrough: "PARTIAL",
    targetMetricStatus: "FLAT",
    lingeringWeaknesses: ["communication"],
    reflectionNotes: "The queue rules helped, but the round reviews were still inconsistent.",
    createdAt: new Date("2026-04-07T10:00:00.000Z"),
    ...overrides,
  };
}

describe("weekly plan domain", () => {
  it("builds a detailed hybrid weekly plan from explicit goals, insights, and check-in context", () => {
    const matches = [
      createMatch(1, {
        map: "Split",
        agent: "Jett",
        result: MatchResult.LOSS,
        kills: 12,
        deaths: 18,
        averageCombatScore: 176,
      }),
      createMatch(2, {
        map: "Split",
        agent: "Jett",
        result: MatchResult.LOSS,
        kills: 13,
        deaths: 17,
        averageCombatScore: 181,
      }),
      createMatch(3, {
        map: "Split",
        agent: "Jett",
        result: MatchResult.WIN,
        kills: 16,
        deaths: 17,
        averageCombatScore: 190,
      }),
      createMatch(4, {
        map: "Ascent",
        agent: "Omen",
        result: MatchResult.WIN,
        kills: 22,
        deaths: 14,
        averageCombatScore: 228,
      }),
      createMatch(5, {
        map: "Ascent",
        agent: "Omen",
        result: MatchResult.WIN,
        kills: 20,
        deaths: 13,
        averageCombatScore: 223,
      }),
      createMatch(6, {
        map: "Lotus",
        agent: "Omen",
        result: MatchResult.WIN,
        kills: 19,
        deaths: 14,
        averageCombatScore: 214,
      }),
      createMatch(7, {
        map: "Lotus",
        agent: "Omen",
        result: MatchResult.WIN,
        kills: 18,
        deaths: 13,
        averageCombatScore: 212,
      }),
      createMatch(8, {
        map: "Bind",
        agent: "Viper",
        result: MatchResult.WIN,
        kills: 17,
        deaths: 13,
        averageCombatScore: 205,
      }),
    ];

    const insights = [
      createInsight({
        id: "bad-map-split",
        type: InsightType.MAP_PERFORMANCE,
        kind: "bad_map",
        title: "Split is currently dragging down your results",
        evidence:
          "Across 6 recent Split matches, your win rate dropped far below your rolling baseline and your K/D stayed under water.",
        recommendation:
          "Trim Split exposure this week, keep the map on comfort utility, and review two recent losses before queueing it again.",
        confidenceScore: 0.82,
        confidenceLabel: "high",
        sampleSize: 6,
        baselineWindowSize: 20,
        payload: {
          entityLabel: "Split",
          observedWinRate: 0.17,
          baselineWinRate: 0.58,
        },
      }),
      createInsight({
        id: "weak-agent-jett",
        type: InsightType.AGENT_PERFORMANCE,
        kind: "weak_agent",
        title: "Jett is underperforming in your current pool",
        evidence:
          "Across 4 recent Jett matches, your win rate and K/D both trail your overall baseline.",
        recommendation:
          "Keep Jett situational this week and lean on Omen or Viper until the sample stabilizes.",
        confidenceScore: 0.76,
        confidenceLabel: "medium",
        sampleSize: 4,
        baselineWindowSize: 20,
        payload: {
          entityLabel: "Jett",
          observedWinRate: 0.25,
          baselineWinRate: 0.58,
        },
      }),
    ];

    const plan = buildWeeklyPlan({
      insights,
      matches,
      analyticsBatchGeneratedAt: "2026-04-08T12:00:00.000Z",
      player: createPlayer(),
      lastCheckIn: createLastCheckIn(),
    });

    expect(plan.goalSnapshot.sourceKind).toBe("explicit");
    expect(plan.generatedFromMatchCount).toBe(matches.length);
    expect(plan.planSnapshot.mode).toBe("hybrid");
    expect(plan.planSnapshot.steps).toHaveLength(5);
    expect(plan.planSnapshot.topPatterns).toHaveLength(3);
    expect(plan.planSnapshot.nextThreeMatchesFocus).not.toBeNull();
    expect(plan.planSnapshot.supportNotes.find((note) => note.type === "map")?.focusLabel).toBe(
      "Split",
    );
    expect(plan.planSnapshot.supportNotes.find((note) => note.type === "agent")?.focusLabel).toBe(
      "Jett",
    );
    expect(plan.planSnapshot.nextThreeMatchesFocus?.focusPoints[0]).toContain("Split");
    expect(plan.planSnapshot.knowledgeSources.length).toBeGreaterThan(0);
    expect(plan.planSnapshot.sourceInsightIds).toEqual(["bad-map-split", "weak-agent-jett"]);
    expect(plan.summary).toContain("stored analytics signal");
  });

  it("builds an honest starter plan for low-data users without strong insights", () => {
    const matches = [
      createMatch(1, {
        map: "Ascent",
        agent: "Omen",
        result: MatchResult.WIN,
        kills: 19,
        deaths: 14,
        averageCombatScore: 216,
      }),
      createMatch(2, {
        map: "Lotus",
        agent: "Omen",
        result: MatchResult.LOSS,
        kills: 15,
        deaths: 17,
        averageCombatScore: 193,
      }),
    ];

    const plan = buildWeeklyPlan({
      insights: [],
      matches,
      analyticsBatchGeneratedAt: "2026-04-08T12:00:00.000Z",
      player: createPlayer({
        improvementFocuses: [],
        weeklyGoals: ["Review lost rounds consistently"],
      }),
      lastCheckIn: null,
    });

    expect(plan.planSnapshot.mode).toBe("starter");
    expect(plan.planSnapshot.sourceInsightIds).toEqual([]);
    expect(plan.planSnapshot.steps).toHaveLength(5);
    expect(plan.planSnapshot.reviewChecklist).toHaveLength(4);
    expect(plan.planSnapshot.nextThreeMatchesFocus).not.toBeNull();
    expect(plan.summary).toContain("starter plan");
  });

  it("parses stored weekly plan snapshots and matches plan context against batch plus goals", () => {
    const plan = buildWeeklyPlan({
      insights: [],
      matches: [
        createMatch(1, {
          map: "Ascent",
          agent: "Omen",
          result: MatchResult.WIN,
          kills: 18,
          deaths: 13,
          averageCombatScore: 210,
        }),
      ],
      analyticsBatchGeneratedAt: "2026-04-09T08:00:00.000Z",
      player: createPlayer({
        improvementFocuses: ["communication"],
        improvementFocusNote: "Keep comms early and concise.",
      }),
      lastCheckIn: createLastCheckIn({
        lingeringWeaknesses: ["communication"],
      }),
    });

    const storedPlan = parseStoredWeeklyPlan({
      id: "plan-1",
      version: 3,
      status: PlanStatus.ACTIVE,
      sourceAnalyticsBatchId: "batch-1",
      generatedFromMatchCount: plan.generatedFromMatchCount,
      headline: plan.headline,
      objective: plan.objective,
      summary: plan.summary,
      goalSnapshot: plan.goalSnapshot,
      planSnapshot: plan.planSnapshot,
      createdAt: new Date("2026-04-09T08:05:00.000Z"),
      updatedAt: new Date("2026-04-09T08:05:00.000Z"),
      checkIn: null,
    });

    expect(
      hasMatchingPlanContext(
        storedPlan,
        "batch-1",
        plan.goalSnapshot,
        plan.generatedFromMatchCount,
      ),
    ).toBe(true);
    expect(
      hasMatchingPlanContext(
        storedPlan,
        "batch-2",
        plan.goalSnapshot,
        plan.generatedFromMatchCount,
      ),
    ).toBe(false);
  });

  it("upgrades legacy stored weekly plan rows into the current snapshot shape", () => {
    const storedPlan = parseStoredWeeklyPlan({
      id: "legacy-plan-1",
      version: null,
      status: PlanStatus.ACTIVE,
      sourceAnalyticsBatchId: null,
      generatedFromMatchCount: 12,
      headline: null,
      objective: null,
      summary:
        "Tighten your Split discipline, stop blind Jett queues, and keep the review loop active after every ranked block.",
      legacyVersionFallback: 2,
      legacyPriorities: [
        {
          title: "Split discipline is the biggest leak",
          summary:
            "Your weakest week still comes from autopilot decisions on Split.",
        },
      ],
      legacyRecommendationSnapshot: {
        recommendations: [
          "Stop queueing Jett by default until your comfort picks stabilize the sample.",
          "Save one Split defense round after every session and review the first contact.",
          "Keep the next queue block narrow enough for a cleaner weekly refresh.",
        ],
      },
      createdAt: new Date("2026-04-02T10:00:00.000Z"),
      updatedAt: new Date("2026-04-02T10:00:00.000Z"),
      checkIn: null,
    });

    expect(storedPlan.isLegacySnapshot).toBe(true);
    expect(storedPlan.version).toBe(2);
    expect(storedPlan.goalSnapshot.selectedGoals).toContain("map_discipline");
    expect(storedPlan.planSnapshot.steps).toHaveLength(5);
    expect(storedPlan.planSnapshot.topPatterns).toHaveLength(3);
    expect(storedPlan.planSnapshot.reviewChecklist).toHaveLength(4);
    expect(storedPlan.planSnapshot.nextThreeMatchesFocus).not.toBeNull();
    expect(
      hasMatchingPlanContext(
        storedPlan,
        null,
        storedPlan.goalSnapshot,
        storedPlan.generatedFromMatchCount,
      ),
    ).toBe(false);
  });
});
