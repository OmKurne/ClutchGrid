import type { Prisma } from "@prisma/client";

import {
  createMatchHistorySummary,
  formatQueueTypeLabel,
  parseMatchHistoryFilters,
  type MatchHistoryResult,
  type MatchHistorySearchParams,
} from "@/features/dashboard/domain/match-history";
import { fromPrismaGameProvider } from "@/features/game-accounts/server/provider-mappers";
import { listGameAccountProviders } from "@/features/game-accounts/server/provider-registry";
import { prisma } from "@/server/db/client";

const MATCH_HISTORY_LIMIT = 20;

function buildMatchHistoryWhereClause(
  userId: string,
  searchParams: MatchHistorySearchParams,
) {
  const parsedFilters = parseMatchHistoryFilters(searchParams);
  const where: Prisma.MatchWhereInput = {
    userId,
    ...(parsedFilters.values.map ? { map: parsedFilters.values.map } : {}),
    ...(parsedFilters.values.agent ? { agent: parsedFilters.values.agent } : {}),
    ...(parsedFilters.values.queueType
      ? { queueType: parsedFilters.values.queueType }
      : {}),
    ...(parsedFilters.values.result
      ? { result: parsedFilters.values.result }
      : {}),
    ...(parsedFilters.fromDate || parsedFilters.toDate
      ? {
          startedAt: {
            ...(parsedFilters.fromDate
              ? { gte: parsedFilters.fromDate }
              : {}),
            ...(parsedFilters.toDate ? { lte: parsedFilters.toDate } : {}),
          },
        }
      : {}),
  };

  return {
    parsedFilters,
    where,
  };
}

function createSummaryContext(input: {
  visibleMatchCount: number;
  totalFilteredMatches: number;
}) {
  if (input.visibleMatchCount === 0) {
    return "Summary widgets will populate as soon as the current filter set includes match data.";
  }

  if (input.totalFilteredMatches > input.visibleMatchCount) {
    return `Summary widgets use the latest ${input.visibleMatchCount} matches from the current filtered set.`;
  }

  return "Summary widgets use the same filtered sample shown below.";
}

function createProviderDisplayNameMap() {
  return new Map(
    listGameAccountProviders().map((provider) => [provider.key, provider.displayName]),
  );
}

function formatSourceKindLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

function buildMatchRecordLabel(input: {
  wins: number;
  losses: number;
  draws: number;
}) {
  return `${input.wins}W-${input.losses}L${
    input.draws > 0 ? `-${input.draws}D` : ""
  }`;
}

function buildRecentMatchesEmptyState(input: {
  hasAnyMatches: boolean;
  hasActiveFilters: boolean;
}) {
  if (!input.hasAnyMatches) {
    return {
      title: "No matches imported yet",
      description:
        "Import matches from the imports workspace to start building your Clutchgrid match review history.",
    };
  }

  if (input.hasActiveFilters) {
    return {
      title: "No matches match these filters",
      description:
        "Adjust the current filter set or clear it to bring recent matches back into view.",
    };
  }

  return {
    title: "No recent matches available",
    description:
      "The dashboard will populate as soon as your imported history includes recent records.",
  };
}

export async function getMatchHistoryDashboardData(
  userId: string,
  searchParams: MatchHistorySearchParams,
) {
  const { parsedFilters, where } = buildMatchHistoryWhereClause(
    userId,
    searchParams,
  );
  const providerDisplayNameByKey = createProviderDisplayNameMap();

  const [
    totalImportedMatchCount,
    totalFilteredMatches,
    matches,
    distinctMaps,
    distinctAgents,
    distinctQueueTypes,
  ] = await Promise.all([
    prisma.match.count({
      where: {
        userId,
      },
    }),
    prisma.match.count({
      where,
    }),
    prisma.match.findMany({
      where,
      orderBy: [
        {
          startedAt: "desc",
        },
        {
          createdAt: "desc",
        },
      ],
      take: MATCH_HISTORY_LIMIT,
      select: {
        id: true,
        startedAt: true,
        map: true,
        agent: true,
        queueType: true,
        result: true,
        scoreFor: true,
        scoreAgainst: true,
        kills: true,
        deaths: true,
        assists: true,
        averageCombatScore: true,
        headshotPercentage: true,
        sourceKind: true,
        provider: true,
        linkedGameAccount: {
          select: {
            displayName: true,
          },
        },
        participantSnapshots: {
          orderBy: [
            {
              teamLabel: "asc",
            },
            {
              kills: "desc",
            },
          ],
          select: {
            id: true,
            playerHandle: true,
            teamLabel: true,
            agent: true,
            rankBand: true,
            kills: true,
            deaths: true,
            assists: true,
            averageCombatScore: true,
            isPremade: true,
          },
        },
        importRecords: {
          orderBy: {
            importedAt: "desc",
          },
          take: 1,
          select: {
            importedAt: true,
            sourceCapturedAt: true,
            sourceKind: true,
          },
        },
      },
    }),
    prisma.match.findMany({
      where: {
        userId,
      },
      distinct: ["map"],
      orderBy: {
        map: "asc",
      },
      select: {
        map: true,
      },
    }),
    prisma.match.findMany({
      where: {
        userId,
      },
      distinct: ["agent"],
      orderBy: {
        agent: "asc",
      },
      select: {
        agent: true,
      },
    }),
    prisma.match.findMany({
      where: {
        userId,
      },
      distinct: ["queueType"],
      orderBy: {
        queueType: "asc",
      },
      select: {
        queueType: true,
      },
    }),
  ]);

  const visibleMatches = matches.map((match) => {
    const providerKey = fromPrismaGameProvider(match.provider);

    return {
      id: match.id,
      startedAt: match.startedAt,
      map: match.map,
      agent: match.agent,
      queueType: match.queueType,
      queueTypeLabel: formatQueueTypeLabel(match.queueType),
      result: match.result as MatchHistoryResult,
      scoreFor: match.scoreFor,
      scoreAgainst: match.scoreAgainst,
      kills: match.kills,
      deaths: match.deaths,
      assists: match.assists,
      averageCombatScore: match.averageCombatScore,
      headshotPercentage:
        match.headshotPercentage != null
          ? Number(match.headshotPercentage)
          : null,
      linkedAccountDisplayName: match.linkedGameAccount?.displayName ?? null,
      providerKey,
      providerDisplayName:
        providerDisplayNameByKey.get(providerKey) ?? providerKey,
      sourceKind: match.sourceKind,
      sourceKindLabel: formatSourceKindLabel(match.sourceKind),
      latestImportRecord: match.importRecords[0]
        ? {
            importedAt: match.importRecords[0].importedAt,
            sourceCapturedAt: match.importRecords[0].sourceCapturedAt,
            sourceKindLabel: formatSourceKindLabel(match.importRecords[0].sourceKind),
          }
        : null,
      participantSnapshots: match.participantSnapshots,
    };
  });

  const summary = createMatchHistorySummary(
    visibleMatches.map((match) => ({
      id: match.id,
      startedAt: match.startedAt,
      map: match.map,
      agent: match.agent,
      result: match.result,
      kills: match.kills,
      deaths: match.deaths,
      assists: match.assists,
      averageCombatScore: match.averageCombatScore,
    })),
  );

  return {
    filters: {
      ...parsedFilters,
      limit: MATCH_HISTORY_LIMIT,
    },
    filterOptions: {
      maps: distinctMaps.map((option) => option.map),
      agents: distinctAgents.map((option) => option.agent),
      queueTypes: distinctQueueTypes.map((option) => ({
        value: option.queueType,
        label: formatQueueTypeLabel(option.queueType),
      })),
      results: [
        {
          value: "WIN" as const,
          label: "Win",
        },
        {
          value: "LOSS" as const,
          label: "Loss",
        },
        {
          value: "DRAW" as const,
          label: "Draw",
        },
      ],
    },
    counts: {
      totalImportedMatches: totalImportedMatchCount,
      totalFilteredMatches,
      visibleMatches: visibleMatches.length,
    },
    summary: {
      ...summary,
      context: createSummaryContext({
        visibleMatchCount: visibleMatches.length,
        totalFilteredMatches,
      }),
      visibleRecordLabel: buildMatchRecordLabel({
        wins: summary.winRate.wins,
        losses: summary.winRate.losses,
        draws: summary.winRate.draws,
      }),
    },
    matches: visibleMatches,
    emptyState: buildRecentMatchesEmptyState({
      hasAnyMatches: totalImportedMatchCount > 0,
      hasActiveFilters: parsedFilters.hasActiveFilters,
    }),
  };
}
