import { prisma } from "@/server/db/client";

import { listGameAccountProviders } from "./provider-registry";
import { fromPrismaGameProvider } from "./provider-mappers";

export async function getGameAccountWorkspaceData(userId: string) {
  const [linkedAccounts, recentSyncRuns, recentImports] = await Promise.all([
    prisma.linkedGameAccount.findMany({
      where: {
        userId,
      },
      orderBy: [
        {
          lastSyncedAt: "desc",
        },
        {
          createdAt: "desc",
        },
      ],
      include: {
        credential: {
          select: {
            status: true,
            tokenPreview: true,
            expiresAt: true,
            scopes: true,
          },
        },
        syncRuns: {
          orderBy: {
            startedAt: "desc",
          },
          take: 1,
          select: {
            id: true,
            status: true,
            startedAt: true,
            finishedAt: true,
            importedMatchCount: true,
            errorMessage: true,
            logs: {
              orderBy: {
                createdAt: "desc",
              },
              take: 2,
              select: {
                level: true,
                eventCode: true,
                message: true,
              },
            },
          },
        },
        _count: {
          select: {
            matches: true,
            syncRuns: true,
            importRecords: true,
          },
        },
      },
    }),
    prisma.gameAccountSyncRun.findMany({
      where: {
        linkedGameAccount: {
          userId,
        },
      },
      orderBy: {
        startedAt: "desc",
      },
      take: 6,
      select: {
        id: true,
        status: true,
        startedAt: true,
        finishedAt: true,
        importedMatchCount: true,
        errorMessage: true,
        linkedGameAccount: {
          select: {
            displayName: true,
            provider: true,
          },
        },
        logs: {
          orderBy: {
            createdAt: "desc",
          },
          take: 2,
          select: {
            level: true,
            eventCode: true,
            message: true,
          },
        },
      },
    }),
    prisma.matchImportRecord.findMany({
      where: {
        linkedGameAccount: {
          userId,
        },
      },
      orderBy: {
        importedAt: "desc",
      },
      take: 8,
      select: {
        id: true,
        importedAt: true,
        sourceKind: true,
        linkedGameAccount: {
          select: {
            displayName: true,
            provider: true,
          },
        },
        match: {
          select: {
            startedAt: true,
            map: true,
            agent: true,
            result: true,
            scoreFor: true,
            scoreAgainst: true,
          },
        },
      },
    }),
  ]);

  const providerDefinitions = listGameAccountProviders().map((provider) => ({
    key: provider.key,
    displayName: provider.displayName,
    availability: provider.availability,
    description: provider.description,
    supportsInteractiveLink: provider.supportsInteractiveLink,
    supportsPayloadImport: provider.supportsPayloadImport,
    supportsBackgroundSync: provider.supportsBackgroundSync,
  }));
  const providerDisplayNameByKey = new Map(
    providerDefinitions.map((provider) => [provider.key, provider.displayName]),
  );

  return {
    providerDefinitions,
    summary: {
      linkedAccounts: linkedAccounts.length,
      manualImportAccounts: linkedAccounts.filter(
        (account) => account.provider === "MANUAL_IMPORT",
      ).length,
      syncRuns: recentSyncRuns.length,
      importedMatches: linkedAccounts.reduce(
        (total, account) => total + account._count.matches,
        0,
      ),
    },
    linkedAccounts: linkedAccounts.map((account) => ({
      providerKey: fromPrismaGameProvider(account.provider),
      id: account.id,
      providerDisplayName:
        providerDisplayNameByKey.get(fromPrismaGameProvider(account.provider)) ??
        account.provider,
      displayName: account.displayName,
      providerAccountId: account.providerAccountId,
      region: account.region,
      status: account.status,
      lastSyncedAt: account.lastSyncedAt,
      lastSyncCursor: account.lastSyncCursor,
      credential: account.credential,
      matchCount: account._count.matches,
      syncRunCount: account._count.syncRuns,
      importRecordCount: account._count.importRecords,
      latestSyncRun: account.syncRuns[0] ?? null,
    })),
    manualImportAccounts: linkedAccounts
      .filter((account) => account.provider === "MANUAL_IMPORT")
      .map((account) => ({
        id: account.id,
        displayName: account.displayName,
      })),
    recentSyncRuns: recentSyncRuns.map((run) => ({
      id: run.id,
      status: run.status,
      startedAt: run.startedAt,
      finishedAt: run.finishedAt,
      importedMatchCount: run.importedMatchCount,
      errorMessage: run.errorMessage,
      linkedAccountDisplayName: run.linkedGameAccount.displayName,
      providerKey: fromPrismaGameProvider(run.linkedGameAccount.provider),
      providerDisplayName:
        providerDisplayNameByKey.get(
          fromPrismaGameProvider(run.linkedGameAccount.provider),
        ) ?? run.linkedGameAccount.provider,
      logs: run.logs,
    })),
    recentImports: recentImports.map((record) => ({
      id: record.id,
      importedAt: record.importedAt,
      sourceKind: record.sourceKind,
      linkedAccountDisplayName: record.linkedGameAccount.displayName,
      providerKey: fromPrismaGameProvider(record.linkedGameAccount.provider),
      providerDisplayName:
        providerDisplayNameByKey.get(
          fromPrismaGameProvider(record.linkedGameAccount.provider),
        ) ?? record.linkedGameAccount.provider,
      match: record.match,
    })),
  };
}
