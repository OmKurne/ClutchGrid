import { InsightType, MatchResult, PlanStatus } from "@prisma/client";

const {
  userProfileFindUniqueMock,
  weeklyPlanCheckInFindFirstMock,
  weeklyPlanCheckInUpsertMock,
  weeklyPlanFindFirstMock,
  weeklyPlanFindManyMock,
  weeklyPlanUpdateManyMock,
  weeklyPlanCreateMock,
  matchFindFirstMock,
  matchCountMock,
  transactionMock,
  getAnalyticsMatchesForUserMock,
  getLatestAnalyticsBatchForUserMock,
  persistDeterministicInsightsForUserMock,
} = vi.hoisted(() => ({
  userProfileFindUniqueMock: vi.fn(),
  weeklyPlanCheckInFindFirstMock: vi.fn(),
  weeklyPlanCheckInUpsertMock: vi.fn(),
  weeklyPlanFindFirstMock: vi.fn(),
  weeklyPlanFindManyMock: vi.fn(),
  weeklyPlanUpdateManyMock: vi.fn(),
  weeklyPlanCreateMock: vi.fn(),
  matchFindFirstMock: vi.fn(),
  matchCountMock: vi.fn(),
  transactionMock: vi.fn(),
  getAnalyticsMatchesForUserMock: vi.fn(),
  getLatestAnalyticsBatchForUserMock: vi.fn(),
  persistDeterministicInsightsForUserMock: vi.fn(),
}));

vi.mock("@/server/db/client", () => ({
  prisma: {
    userProfile: {
      findUnique: userProfileFindUniqueMock,
    },
    weeklyPlanCheckIn: {
      findFirst: weeklyPlanCheckInFindFirstMock,
      upsert: weeklyPlanCheckInUpsertMock,
    },
    weeklyPlan: {
      findFirst: weeklyPlanFindFirstMock,
      findMany: weeklyPlanFindManyMock,
      updateMany: weeklyPlanUpdateManyMock,
      create: weeklyPlanCreateMock,
    },
    match: {
      findFirst: matchFindFirstMock,
      count: matchCountMock,
    },
    $transaction: transactionMock,
  },
}));

vi.mock("@/features/analytics/server/analytics-service", () => ({
  getAnalyticsMatchesForUser: getAnalyticsMatchesForUserMock,
  getLatestAnalyticsBatchForUser: getLatestAnalyticsBatchForUserMock,
  persistDeterministicInsightsForUser: persistDeterministicInsightsForUserMock,
}));

import { buildWeeklyPlan } from "@/features/weekly-plans/domain/weekly-plan";
import type { WeeklyPlanPlayerContext } from "@/features/weekly-plans/domain/weekly-plan";
import {
  generateWeeklyPlanForUser,
  submitWeeklyPlanCheckIn,
} from "@/features/weekly-plans/server/weekly-plan-service";

function createProfile(
  overrides: Partial<WeeklyPlanPlayerContext> = {},
): WeeklyPlanPlayerContext {
  return {
    displayName: "Demo Controller",
    rankBand: "GOLD",
    mainRole: "CONTROLLER",
    preferredAgents: ["Omen", "Viper"],
    weeklyGoals: ["Improve communication clarity"],
    improvementFocuses: ["communication"],
    improvementFocusNote: "Keep the next queue block calmer and clearer.",
    playStyleNotes: "Slow defaults and calm retakes.",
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
  kind: "bad_map" | "poor_recent_form";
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

describe("weekly plan service", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    userProfileFindUniqueMock.mockResolvedValue(createProfile());
    weeklyPlanCheckInFindFirstMock.mockResolvedValue(null);
    weeklyPlanUpdateManyMock.mockResolvedValue({ count: 0 });
    transactionMock.mockImplementation(async (callback: (client: unknown) => unknown) =>
      callback({
        weeklyPlan: {
          updateMany: weeklyPlanUpdateManyMock,
          create: weeklyPlanCreateMock,
        },
      }),
    );
  });

  it("creates and stores a starter weekly plan on the first run even when strong analytics signals are missing", async () => {
    const matches = [
      createMatch(1, {
        map: "Ascent",
        agent: "Omen",
        result: MatchResult.WIN,
        kills: 20,
        deaths: 13,
        averageCombatScore: 224,
      }),
      createMatch(2, {
        map: "Lotus",
        agent: "Omen",
        result: MatchResult.LOSS,
        kills: 15,
        deaths: 17,
        averageCombatScore: 194,
      }),
      createMatch(3, {
        map: "Bind",
        agent: "Viper",
        result: MatchResult.WIN,
        kills: 18,
        deaths: 14,
        averageCombatScore: 210,
      }),
      createMatch(4, {
        map: "Ascent",
        agent: "Omen",
        result: MatchResult.WIN,
        kills: 19,
        deaths: 13,
        averageCombatScore: 218,
      }),
    ];

    getAnalyticsMatchesForUserMock.mockResolvedValue(matches);
    matchFindFirstMock.mockResolvedValue({
      updatedAt: new Date("2026-04-09T09:00:00.000Z"),
    });
    getLatestAnalyticsBatchForUserMock
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: "batch-1",
        generatedAt: new Date("2026-04-09T09:05:00.000Z"),
        matchCount: 4,
        matchesConsidered: 4,
        baselineWindowSize: 20,
        insightCount: 0,
        insights: [],
      });
    persistDeterministicInsightsForUserMock.mockResolvedValue({
      analyticsBatchId: "batch-1",
      insights: [],
      persistedCount: 0,
      generatedAt: new Date("2026-04-09T09:05:00.000Z"),
      totalMatches: 4,
      matchesConsidered: 4,
      baselineWindowSize: 20,
    });
    weeklyPlanFindFirstMock.mockImplementation(
      async ({ select }: { select?: { version?: boolean } }) =>
        select?.version ? { version: 2 } : null,
    );
    weeklyPlanCreateMock.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: "plan-3",
      createdAt: new Date("2026-04-09T09:06:00.000Z"),
      updatedAt: new Date("2026-04-09T09:06:00.000Z"),
      checkIn: null,
      ...data,
    }));

    const result = await generateWeeklyPlanForUser("user-1");

    expect(persistDeterministicInsightsForUserMock).toHaveBeenCalledWith("user-1");
    expect(result.reused).toBe(false);
    expect(result.plan.version).toBe(3);
    expect(result.plan.planSnapshot.mode).toBe("starter");
    expect(result.plan.planSnapshot.sourceInsightIds).toEqual([]);
    expect(weeklyPlanCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user-1",
          sourceAnalyticsBatchId: "batch-1",
          version: 3,
          status: PlanStatus.ACTIVE,
        }),
      }),
    );
  });

  it("reuses the current weekly plan when the latest analytics batch and goals already match", async () => {
    const matches = [
      createMatch(1, {
        map: "Split",
        agent: "Omen",
        result: MatchResult.LOSS,
        kills: 14,
        deaths: 18,
        averageCombatScore: 186,
      }),
      createMatch(2, {
        map: "Split",
        agent: "Omen",
        result: MatchResult.WIN,
        kills: 18,
        deaths: 15,
        averageCombatScore: 205,
      }),
      createMatch(3, {
        map: "Ascent",
        agent: "Omen",
        result: MatchResult.WIN,
        kills: 21,
        deaths: 13,
        averageCombatScore: 226,
      }),
      createMatch(4, {
        map: "Bind",
        agent: "Viper",
        result: MatchResult.WIN,
        kills: 17,
        deaths: 14,
        averageCombatScore: 208,
      }),
      createMatch(5, {
        map: "Lotus",
        agent: "Omen",
        result: MatchResult.WIN,
        kills: 19,
        deaths: 14,
        averageCombatScore: 214,
      }),
    ];

    const insights = [
      createInsight({
        id: "bad-map-split",
        type: InsightType.MAP_PERFORMANCE,
        kind: "bad_map",
        title: "Split is currently dragging down your results",
        evidence: "Your Split record is lagging behind your rolling baseline.",
        recommendation: "Keep Split on a comfort setup until the sample stabilizes.",
        confidenceScore: 0.77,
        confidenceLabel: "medium",
        sampleSize: 5,
        baselineWindowSize: 20,
        payload: {
          entityLabel: "Split",
        },
      }),
    ];

    getAnalyticsMatchesForUserMock.mockResolvedValue(matches);
    matchFindFirstMock.mockResolvedValue({
      updatedAt: new Date("2026-04-08T09:00:00.000Z"),
    });
    getLatestAnalyticsBatchForUserMock.mockResolvedValue({
      id: "batch-4",
      generatedAt: new Date("2026-04-09T10:00:00.000Z"),
      matchCount: 5,
      matchesConsidered: 5,
      baselineWindowSize: 20,
      insightCount: 1,
      insights,
    });

    const builtPlan = buildWeeklyPlan({
      insights,
      matches,
      analyticsBatchGeneratedAt: "2026-04-09T10:00:00.000Z",
      player: createProfile(),
      lastCheckIn: null,
    });

    weeklyPlanFindFirstMock.mockImplementation(
      async ({ select }: { select?: { version?: boolean } }) =>
        select?.version
          ? { version: 4 }
          : {
              id: "plan-4",
              createdAt: new Date("2026-04-09T10:05:00.000Z"),
              updatedAt: new Date("2026-04-09T10:05:00.000Z"),
              checkIn: null,
              status: PlanStatus.ACTIVE,
              sourceAnalyticsBatchId: "batch-4",
              version: 4,
              generatedFromMatchCount: builtPlan.generatedFromMatchCount,
              headline: builtPlan.headline,
              objective: builtPlan.objective,
              summary: builtPlan.summary,
              goalSnapshot: builtPlan.goalSnapshot,
              planSnapshot: builtPlan.planSnapshot,
            },
    );

    const result = await generateWeeklyPlanForUser("user-1");

    expect(result.reused).toBe(true);
    expect(persistDeterministicInsightsForUserMock).not.toHaveBeenCalled();
    expect(weeklyPlanUpdateManyMock).not.toHaveBeenCalled();
    expect(weeklyPlanCreateMock).not.toHaveBeenCalled();
    expect(result.plan.planSnapshot.sourceInsightIds).toEqual(["bad-map-split"]);
  });

  it("stores an end-of-week check-in for the owned weekly plan", async () => {
    weeklyPlanFindFirstMock.mockResolvedValue({
      id: "plan-8",
      userId: "user-1",
    });
    weeklyPlanCheckInUpsertMock.mockResolvedValue({
      id: "checkin-1",
      weeklyPlanId: "plan-8",
    });

    await submitWeeklyPlanCheckIn("user-1", {
      weeklyPlanId: "plan-8",
      followThrough: "FULL",
      targetMetricStatus: "IMPROVED",
      lingeringWeaknesses: ["communication"],
      reflectionNotes: "The first three queue blocks felt much cleaner.",
    });

    expect(weeklyPlanCheckInUpsertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { weeklyPlanId: "plan-8" },
        update: expect.objectContaining({
          followThrough: "FULL",
          targetMetricStatus: "IMPROVED",
          lingeringWeaknesses: ["communication"],
        }),
      }),
    );
  });
});
