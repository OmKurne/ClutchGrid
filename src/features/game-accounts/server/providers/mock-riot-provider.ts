import { createHash } from "node:crypto";

import type {
  GameAccountProvider,
  ImportedMatchRecord,
  ImportedMatchParticipant,
} from "@/features/game-accounts/domain/provider";
import { GameAccountServiceError } from "@/features/game-accounts/server/errors";

const mockMaps = ["Ascent", "Lotus", "Bind", "Sunset", "Haven"] as const;
const mockAgents = ["Omen", "Jett", "Sova", "Cypher", "Raze"] as const;
const mockRanks = ["GOLD", "PLATINUM", "DIAMOND", "ASCENDANT"] as const;
const mockAnchorTimestamp = Date.UTC(2026, 2, 29, 18, 0, 0);

function hashSeed(seed: string) {
  return createHash("sha256").update(seed).digest("hex");
}

function seededNumber(seed: string, min: number, max: number) {
  const value = Number.parseInt(hashSeed(seed).slice(0, 8), 16);
  return min + (value % (max - min + 1));
}

function parseCursor(cursor: string | undefined) {
  if (!cursor) {
    return 0;
  }

  const parsed = Number.parseInt(cursor.replace("page-", ""), 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function buildMockParticipants(
  handle: string,
  agent: string,
  baseSeed: string,
): ImportedMatchParticipant[] {
  const rankBand =
    mockRanks[seededNumber(`${baseSeed}:rank`, 0, mockRanks.length - 1)] ??
    "GOLD";

  return [
    {
      playerHandle: handle,
      teamLabel: "ALLY",
      agent,
      rankBand,
      kills: seededNumber(`${baseSeed}:self:kills`, 12, 28),
      deaths: seededNumber(`${baseSeed}:self:deaths`, 9, 21),
      assists: seededNumber(`${baseSeed}:self:assists`, 4, 15),
      averageCombatScore: seededNumber(`${baseSeed}:self:acs`, 170, 280),
      isPremade: true,
    },
    {
      playerHandle: "SupportPair#DEV",
      teamLabel: "ALLY",
      agent: "Skye",
      kills: seededNumber(`${baseSeed}:ally:kills`, 9, 22),
      deaths: seededNumber(`${baseSeed}:ally:deaths`, 10, 19),
      assists: seededNumber(`${baseSeed}:ally:assists`, 6, 17),
      isPremade: true,
    },
    {
      playerHandle: "OppAnchor#DEV",
      teamLabel: "ENEMY",
      agent: "Killjoy",
      kills: seededNumber(`${baseSeed}:enemy:kills`, 11, 25),
      deaths: seededNumber(`${baseSeed}:enemy:deaths`, 10, 22),
      assists: seededNumber(`${baseSeed}:enemy:assists`, 3, 12),
    },
  ];
}

function buildMockMatches(
  providerAccountId: string,
  displayName: string,
  limit: number,
  cursor: string | undefined,
): ImportedMatchRecord[] {
  const pageOffset = parseCursor(cursor);

  return Array.from({ length: limit }, (_, index) => {
    const matchIndex = pageOffset + index;
    const seed = `${providerAccountId}:${matchIndex}`;
    const agent = mockAgents[matchIndex % mockAgents.length] ?? "Omen";
    const map = mockMaps[seededNumber(`${seed}:map`, 0, mockMaps.length - 1)] ?? "Ascent";
    const didWin = seededNumber(`${seed}:win`, 0, 1) === 1;
    const scoreFor = seededNumber(
      `${seed}:scoreFor`,
      didWin ? 13 : 6,
      didWin ? 13 : 12,
    );
    const scoreAgainst = didWin ? seededNumber(`${seed}:scoreAgainst`, 5, 11) : 13;
    const startedAt = new Date(mockAnchorTimestamp - matchIndex * 6 * 60 * 60 * 1000);

    return {
      sourceKind: "MOCK_SYNC",
      sourceMatchKey: `mock:${providerAccountId}:${matchIndex}`,
      externalMatchId: `mock:${providerAccountId}:${matchIndex}`,
      sourceCapturedAt: new Date(startedAt.getTime() + 10 * 60 * 1000),
      startedAt,
      map,
      agent,
      queueType: "COMPETITIVE",
      result: didWin ? "WIN" : "LOSS",
      scoreFor,
      scoreAgainst,
      kills: seededNumber(`${seed}:kills`, 15, 29),
      deaths: seededNumber(`${seed}:deaths`, 10, 22),
      assists: seededNumber(`${seed}:assists`, 4, 16),
      averageCombatScore: seededNumber(`${seed}:acs`, 180, 290),
      headshotPercentage: seededNumber(`${seed}:hs`, 18, 34),
      metadata: {
        generatedBy: "mock-riot-provider",
        pageOffset,
      },
      participants: buildMockParticipants(displayName, agent, seed),
    };
  });
}

export function createMockRiotProvider(): GameAccountProvider {
  return {
    key: "mock-riot",
    displayName: "Mock Riot Provider",
    availability: "local-development",
    supportsInteractiveLink: true,
    supportsPayloadImport: false,
    supportsBackgroundSync: true,
    description:
      "Local development adapter that mirrors a Riot-style provider shape without calling live services.",
    async linkAccount(input) {
      if (!input.region || !input.providerAccountId) {
        throw new GameAccountServiceError(
          "ACCOUNT_NOT_READY",
          "Mock Riot linking requires a region and provider account identifier.",
        );
      }

      const providerAccountId = `mock-riot:${input.region}:${input.providerAccountId}`;
      const accessTokenSeed = hashSeed(`${providerAccountId}:access`);
      const refreshTokenSeed = hashSeed(`${providerAccountId}:refresh`);

      return {
        providerAccountId,
        displayName: input.displayName ?? input.providerAccountId ?? "Mock Riot Account",
        region: input.region,
        status: "LINKED",
        metadata: {
          mode: "mock-riot",
          localDevelopmentOnly: true,
        },
        credential: {
          accessToken: `mock_access_${accessTokenSeed}`,
          refreshToken: `mock_refresh_${refreshTokenSeed}`,
          tokenPreview: `...${accessTokenSeed.slice(-6)}`,
          scopes: ["match-history:read"],
        },
        logs: [
          {
            level: "INFO",
            eventCode: "mock_account_linked",
            message: "Mock Riot account linked with encrypted local credentials.",
          },
        ],
      };
    },
    async importMatches(input) {
      if (!input.credential?.accessToken) {
        throw new GameAccountServiceError(
          "ACCOUNT_NOT_READY",
          "This mock Riot account needs an encrypted credential before it can sync.",
        );
      }

      const importedMatches = buildMockMatches(
        input.linkedAccount.providerAccountId,
        input.linkedAccount.displayName,
        input.limit,
        input.cursor,
      );
      const pageOffset = parseCursor(input.cursor);

      return {
        importedMatches,
        nextCursor: `page-${pageOffset + importedMatches.length}`,
        warnings: [],
        logs: [
          {
            level: "INFO",
            eventCode: "mock_sync_authenticated",
            message: "Mock Riot credential was decrypted and accepted for sync.",
            safeMetadata: {
              tokenPreview: input.credential.tokenPreview,
              scopeCount: input.credential.scopes?.length ?? 0,
            },
          },
          {
            level: "INFO",
            eventCode: "mock_matches_generated",
            message: "Deterministic local development matches were generated.",
            safeMetadata: {
              requestedLimit: input.limit,
              pageOffset,
            },
          },
        ],
      };
    },
  };
}
