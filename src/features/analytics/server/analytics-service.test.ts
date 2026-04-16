import { InsightType, MatchResult } from "@prisma/client";

const {
  matchFindManyMock,
  analyticsBatchCreateMock,
  analyticsBatchFindFirstMock,
  performanceSummaryCreateMock,
  transactionMock,
} = vi.hoisted(() => ({
  matchFindManyMock: vi.fn(),
  analyticsBatchCreateMock: vi.fn(),
  analyticsBatchFindFirstMock: vi.fn(),
  performanceSummaryCreateMock: vi.fn(),
  transactionMock: vi.fn(),
}));

vi.mock("@/server/db/client", () => ({
  prisma: {
    match: {
      findMany: matchFindManyMock,
    },
    analyticsBatch: {
      create: analyticsBatchCreateMock,
      findFirst: analyticsBatchFindFirstMock,
    },
    performanceSummary: {
      create: performanceSummaryCreateMock,
    },
    $transaction: transactionMock,
  },
}));

import {
  getLatestAnalyticsBatchForUser,
  listLatestPersistedInsightsForUser,
  persistDeterministicInsightsForUser,
  runDeterministicAnalyticsForUser,
} from "@/features/analytics/server/analytics-service";

function createStoredMatch(
  index: number,
  input: {
    result: MatchResult;
    kills: number;
    deaths: number;
    assists: number;
    averageCombatScore: number | null;
  },
) {
  return {
    id: `match-${index}`,
    startedAt: new Date(Date.UTC(2026, 2, 30 - index, 18, 0, 0)),
    map: index % 2 === 0 ? "Ascent" : "Lotus",
    agent: index % 2 === 0 ? "Omen" : "Cypher",
    result: input.result,
    kills: input.kills,
    deaths: input.deaths,
    assists: input.assists,
    averageCombatScore: input.averageCombatScore,
  };
}

describe("analytics service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("runs deterministic analytics against imported matches", async () => {
    matchFindManyMock.mockResolvedValue([
      createStoredMatch(1, {
        result: MatchResult.LOSS,
        kills: 11,
        deaths: 18,
        assists: 6,
        averageCombatScore: 170,
      }),
      createStoredMatch(2, {
        result: MatchResult.LOSS,
        kills: 10,
        deaths: 17,
        assists: 5,
        averageCombatScore: 168,
      }),
      createStoredMatch(3, {
        result: MatchResult.WIN,
        kills: 14,
        deaths: 18,
        assists: 7,
        averageCombatScore: 184,
      }),
      createStoredMatch(4, {
        result: MatchResult.LOSS,
        kills: 9,
        deaths: 16,
        assists: 8,
        averageCombatScore: 162,
      }),
      createStoredMatch(5, {
        result: MatchResult.LOSS,
        kills: 12,
        deaths: 17,
        assists: 6,
        averageCombatScore: 176,
      }),
      ...Array.from({ length: 10 }, (_, offset) =>
        createStoredMatch(offset + 6, {
          result: offset < 7 ? MatchResult.WIN : MatchResult.LOSS,
          kills: 21 + (offset % 3),
          deaths: 13 + (offset % 2),
          assists: 9 + (offset % 4),
          averageCombatScore: 226 + offset,
        }),
      ),
    ]);

    const result = await runDeterministicAnalyticsForUser("user-1");

    expect(matchFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: "user-1",
        },
        take: 20,
      }),
    );
    expect(result.matchesConsidered).toBe(15);
    expect(result.insights[0]?.kind).toBe("poor_recent_form");
  });

  it("persists generated insights inside an analytics batch and stores linked summaries", async () => {
    matchFindManyMock.mockResolvedValue([
      createStoredMatch(1, {
        result: MatchResult.LOSS,
        kills: 11,
        deaths: 18,
        assists: 6,
        averageCombatScore: 170,
      }),
      createStoredMatch(2, {
        result: MatchResult.LOSS,
        kills: 10,
        deaths: 17,
        assists: 5,
        averageCombatScore: 168,
      }),
      createStoredMatch(3, {
        result: MatchResult.WIN,
        kills: 14,
        deaths: 18,
        assists: 7,
        averageCombatScore: 184,
      }),
      createStoredMatch(4, {
        result: MatchResult.LOSS,
        kills: 9,
        deaths: 16,
        assists: 8,
        averageCombatScore: 162,
      }),
      createStoredMatch(5, {
        result: MatchResult.LOSS,
        kills: 12,
        deaths: 17,
        assists: 6,
        averageCombatScore: 176,
      }),
      ...Array.from({ length: 10 }, (_, offset) =>
        createStoredMatch(offset + 6, {
          result: offset < 7 ? MatchResult.WIN : MatchResult.LOSS,
          kills: 21 + (offset % 3),
          deaths: 13 + (offset % 2),
          assists: 9 + (offset % 4),
          averageCombatScore: 226 + offset,
        }),
      ),
    ]);

    analyticsBatchCreateMock.mockResolvedValue({ id: "batch-1" });
    performanceSummaryCreateMock.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: `summary-${String(data.type).toLowerCase()}`,
      ...data,
    }));
    transactionMock.mockImplementation(async (callback: (client: unknown) => unknown) =>
      callback({
        analyticsBatch: {
          create: analyticsBatchCreateMock,
        },
        performanceSummary: {
          create: performanceSummaryCreateMock,
        },
      }),
    );

    const result = await persistDeterministicInsightsForUser("user-1");

    expect(analyticsBatchCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user-1",
          insightCount: result.insights.length,
        }),
      }),
    );
    expect(performanceSummaryCreateMock).toHaveBeenCalled();
    expect(performanceSummaryCreateMock.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user-1",
          analyticsBatchId: "batch-1",
          type: InsightType.RECENT_FORM,
          payload: expect.objectContaining({
            kind: "poor_recent_form",
          }),
        }),
      }),
    );
    expect(result.analyticsBatchId).toBe("batch-1");
    expect(result.persistedCount).toBe(result.insights.length);
  });

  it("returns only the latest persisted analytics batch", async () => {
    analyticsBatchFindFirstMock.mockResolvedValue({
      id: "batch-new",
      generatedAt: new Date("2026-03-30T12:00:00.000Z"),
      matchCount: 15,
      matchesConsidered: 15,
      baselineWindowSize: 20,
      insightCount: 2,
      performanceSummaries: [
        {
          id: "summary-new",
          type: InsightType.RECENT_FORM,
          windowSize: 5,
          title: "Recent form",
          evidence: "Latest",
          confidence: 0.81,
          recommendation: "Latest rec",
          payload: {
            kind: "poor_recent_form",
            confidenceLabel: "high",
            sampleSize: 5,
            baselineWindowSize: 10,
          },
          generatedAt: new Date("2026-03-30T12:00:00.000Z"),
        },
        {
          id: "summary-map",
          type: InsightType.MAP_PERFORMANCE,
          windowSize: 20,
          title: "Map issue",
          evidence: "Map evidence",
          confidence: 0.7,
          recommendation: "Map rec",
          payload: {
            kind: "bad_map",
            confidenceLabel: "medium",
            sampleSize: 6,
            baselineWindowSize: 20,
          },
          generatedAt: new Date("2026-03-30T11:55:00.000Z"),
        },
      ],
    });

    const batch = await getLatestAnalyticsBatchForUser("user-1");
    const result = await listLatestPersistedInsightsForUser("user-1");

    expect(batch?.id).toBe("batch-new");
    expect(result).toHaveLength(2);
    expect(result[0]?.id).toBe("summary-new");
    expect(result[0]?.confidenceScore).toBe(0.81);
  });

  it("returns an empty list when no persisted analytics batch exists yet", async () => {
    analyticsBatchFindFirstMock.mockResolvedValue(null);

    await expect(listLatestPersistedInsightsForUser("user-1")).resolves.toEqual([]);
  });
});
