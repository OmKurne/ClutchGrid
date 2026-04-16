import {
  GameProvider,
  MatchImportSourceKind,
  MatchResult,
  QueueType,
} from "@prisma/client";

const { matchCountMock, matchFindManyMock } = vi.hoisted(() => ({
  matchCountMock: vi.fn(),
  matchFindManyMock: vi.fn(),
}));

vi.mock("@/server/db/client", () => ({
  prisma: {
    match: {
      count: matchCountMock,
      findMany: matchFindManyMock,
    },
  },
}));

vi.mock("@/features/game-accounts/server/provider-registry", () => ({
  listGameAccountProviders: () => [
    {
      key: "mock-riot",
      displayName: "Mock Riot",
    },
    {
      key: "manual-import",
      displayName: "Manual Import",
    },
  ],
}));

vi.mock("@/features/game-accounts/server/provider-mappers", () => ({
  fromPrismaGameProvider(provider: GameProvider) {
    if (provider === GameProvider.MOCK_RIOT) {
      return "mock-riot";
    }

    return "manual-import";
  },
}));

import { getMatchHistoryDashboardData } from "@/features/dashboard/server/match-history-service";

describe("match history dashboard service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns a typed dashboard read model with summary, filters, and provenance", async () => {
    matchCountMock.mockResolvedValueOnce(6).mockResolvedValueOnce(2);
    matchFindManyMock
      .mockResolvedValueOnce([
        {
          id: "match-1",
          startedAt: new Date("2026-03-29T18:00:00.000Z"),
          map: "Ascent",
          agent: "Omen",
          queueType: QueueType.COMPETITIVE,
          result: MatchResult.WIN,
          scoreFor: 13,
          scoreAgainst: 8,
          kills: 22,
          deaths: 14,
          assists: 9,
          averageCombatScore: 238,
          headshotPercentage: 27.4,
          sourceKind: MatchImportSourceKind.MOCK_SYNC,
          provider: GameProvider.MOCK_RIOT,
          linkedGameAccount: {
            displayName: "Demo#DEV",
          },
          participantSnapshots: [],
          importRecords: [
            {
              importedAt: new Date("2026-03-29T18:05:00.000Z"),
              sourceCapturedAt: new Date("2026-03-29T18:01:00.000Z"),
              sourceKind: MatchImportSourceKind.MOCK_SYNC,
            },
          ],
        },
        {
          id: "match-2",
          startedAt: new Date("2026-03-28T18:00:00.000Z"),
          map: "Ascent",
          agent: "Omen",
          queueType: QueueType.COMPETITIVE,
          result: MatchResult.LOSS,
          scoreFor: 10,
          scoreAgainst: 13,
          kills: 17,
          deaths: 18,
          assists: 7,
          averageCombatScore: 201,
          headshotPercentage: 21.8,
          sourceKind: MatchImportSourceKind.MOCK_SYNC,
          provider: GameProvider.MOCK_RIOT,
          linkedGameAccount: {
            displayName: "Demo#DEV",
          },
          participantSnapshots: [],
          importRecords: [
            {
              importedAt: new Date("2026-03-28T18:06:00.000Z"),
              sourceCapturedAt: new Date("2026-03-28T18:02:00.000Z"),
              sourceKind: MatchImportSourceKind.MOCK_SYNC,
            },
          ],
        },
      ])
      .mockResolvedValueOnce([{ map: "Ascent" }, { map: "Bind" }])
      .mockResolvedValueOnce([{ agent: "Omen" }, { agent: "Sova" }])
      .mockResolvedValueOnce([{ queueType: QueueType.COMPETITIVE }]);

    const result = await getMatchHistoryDashboardData("user-1", {
      map: "Ascent",
    });

    expect(matchCountMock).toHaveBeenNthCalledWith(1, {
      where: {
        userId: "user-1",
      },
    });
    expect(matchCountMock).toHaveBeenNthCalledWith(2, {
      where: {
        userId: "user-1",
        map: "Ascent",
      },
    });
    expect(result.counts).toEqual({
      totalImportedMatches: 6,
      totalFilteredMatches: 2,
      visibleMatches: 2,
    });
    expect(result.summary.winRate.value).toBe(50);
    expect(result.summary.context).toBe(
      "Summary widgets use the same filtered sample shown below.",
    );
    expect(result.filterOptions.queueTypes).toEqual([
      {
        value: "COMPETITIVE",
        label: "Competitive",
      },
    ]);
    expect(result.matches[0]?.providerDisplayName).toBe("Mock Riot");
    expect(result.matches[0]?.sourceKindLabel).toBe("Mock Sync");
    expect(result.matches[0]?.linkedAccountDisplayName).toBe("Demo#DEV");
  });
});
