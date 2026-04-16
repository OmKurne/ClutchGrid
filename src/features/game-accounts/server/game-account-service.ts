import { createHash } from "node:crypto";

import {
  type LinkedGameAccountCredential,
  LinkedAccountStatus,
  MatchImportSourceKind as PrismaMatchImportSourceKind,
  SyncLogLevel,
  SyncRunStatus,
  SyncTrigger,
} from "@prisma/client";

import type {
  LinkedAccountSyncInput,
  ManualLinkedAccountInput,
  MockRiotLinkInput,
} from "@/features/game-accounts/domain/account.schemas";
import type { ManualImportBatch } from "@/features/game-accounts/domain/manual-import.schemas";
import type {
  ImportedMatchRecord,
  LinkedProviderAccount,
  MatchImportSourceKindValue,
  ProviderSyncLogDraft,
  SyncLogLevelValue,
} from "@/features/game-accounts/domain/provider";
import { openCredentialBundle, sealCredentialBundle } from "@/features/game-accounts/server/credential-vault";
import { GameAccountServiceError } from "@/features/game-accounts/server/errors";
import { getGameAccountProvider } from "@/features/game-accounts/server/provider-registry";
import { fromPrismaGameProvider, toPrismaGameProvider } from "@/features/game-accounts/server/provider-mappers";
import {
  buildSafeSyncErrorMessage,
  sanitizeLogMetadata,
} from "@/features/game-accounts/server/safe-logging";
import { prisma } from "@/server/db/client";

function createStableHash(parts: readonly string[]) {
  return createHash("sha256").update(parts.join("|")).digest("hex");
}

function createMatchPayloadHash(match: ImportedMatchRecord) {
  return createStableHash([
    match.sourceMatchKey,
    match.startedAt.toISOString(),
    match.map,
    match.agent,
    match.result,
    String(match.scoreFor),
    String(match.scoreAgainst),
    String(match.kills),
    String(match.deaths),
    String(match.assists),
  ]);
}

function createSyncSummaryMetadata(input: {
  providerKey: string;
  importedMatchCount: number;
  nextCursor: string | undefined;
  warnings: string[];
}) {
  return sanitizeLogMetadata({
    providerKey: input.providerKey,
    importedMatchCount: input.importedMatchCount,
    nextCursor: input.nextCursor,
    warnings: input.warnings,
  });
}

function mapSyncLogLevel(level: SyncLogLevelValue) {
  return SyncLogLevel[level];
}

function mapSourceKind(value: MatchImportSourceKindValue) {
  return PrismaMatchImportSourceKind[value];
}

function buildSourceSummary(match: ImportedMatchRecord) {
  return sanitizeLogMetadata({
    startedAt: match.startedAt,
    sourceCapturedAt: match.sourceCapturedAt,
    map: match.map,
    agent: match.agent,
    result: match.result,
    scoreline: `${match.scoreFor}-${match.scoreAgainst}`,
    queueType: match.queueType,
  });
}

function mapLinkedAccountForProvider(input: {
  id: string;
  userId: string;
  provider: ReturnType<typeof toPrismaGameProvider>;
  providerAccountId: string;
  displayName: string;
  region: LinkedProviderAccount["region"] | null;
  status: LinkedAccountStatus;
  syncMetadata: unknown;
}): LinkedProviderAccount {
  return {
    id: input.id,
    userId: input.userId,
    providerKey: fromPrismaGameProvider(input.provider),
    providerAccountId: input.providerAccountId,
    displayName: input.displayName,
    region: input.region,
    status: input.status,
    syncMetadata:
      input.syncMetadata && typeof input.syncMetadata === "object"
        ? (input.syncMetadata as Record<string, unknown>)
        : null,
  };
}

function buildSyncRunLogs(
  providerLogs: ProviderSyncLogDraft[],
  importedMatchCount: number,
  warnings: string[],
) {
  const warningLogs = warnings.map<ProviderSyncLogDraft>((warning, index) => ({
    level: "WARN",
    eventCode: `provider_warning_${index + 1}`,
    message: warning,
  }));

  return [
    {
      level: "INFO" as const,
      eventCode: "sync_started",
      message: "Import started for the linked account.",
    },
    ...providerLogs,
    ...warningLogs,
    {
      level: "INFO" as const,
      eventCode: "sync_completed",
      message: "Import completed and match provenance was recorded.",
      safeMetadata: {
        importedMatchCount,
        warningCount: warnings.length,
      },
    },
  ];
}

async function writeSyncLogs(
  syncRunId: string,
  logs: ProviderSyncLogDraft[],
) {
  for (const log of logs) {
    const safeMetadata = log.safeMetadata
      ? sanitizeLogMetadata(log.safeMetadata)
      : undefined;

    await prisma.gameAccountSyncLog.create({
      data: {
        syncRunId,
        level: mapSyncLogLevel(log.level),
        eventCode: log.eventCode,
        message: log.message,
        ...(safeMetadata ? { safeMetadata } : {}),
      },
    });
  }
}

async function getOwnedLinkedAccount(userId: string, linkedAccountId: string) {
  const linkedAccount = await prisma.linkedGameAccount.findFirst({
    where: {
      id: linkedAccountId,
      userId,
    },
    include: {
      credential: true,
    },
  });

  if (!linkedAccount) {
    throw new GameAccountServiceError(
      "ACCOUNT_NOT_FOUND",
      "We could not find that linked account for the current user.",
    );
  }

  return linkedAccount;
}

async function persistLinkedAccount(input: {
  userId: string;
  providerKey: "manual-import" | "mock-riot";
  providerRequest: {
    displayName?: string | undefined;
    region?: MockRiotLinkInput["region"] | undefined;
    providerAccountId?: string | undefined;
    metadata?: Record<string, unknown> | undefined;
  };
}) {
  const provider = getGameAccountProvider(input.providerKey);
  const linkedResult = await provider.linkAccount({
    userId: input.userId,
    displayName: input.providerRequest.displayName,
    region: input.providerRequest.region,
    providerAccountId: input.providerRequest.providerAccountId,
    metadata: input.providerRequest.metadata,
  });
  const prismaProvider = toPrismaGameProvider(input.providerKey);
  const linkedMetadata = sanitizeLogMetadata(linkedResult.metadata);
  const existingAccount = await prisma.linkedGameAccount.findUnique({
    where: {
      provider_providerAccountId: {
        provider: prismaProvider,
        providerAccountId: linkedResult.providerAccountId,
      },
    },
    select: {
      id: true,
      userId: true,
    },
  });

  if (existingAccount && existingAccount.userId !== input.userId) {
    throw new GameAccountServiceError(
      "ACCOUNT_ALREADY_LINKED",
      "That external account is already linked to another user.",
    );
  }

  const account = existingAccount
    ? await prisma.linkedGameAccount.update({
        where: {
          id: existingAccount.id,
        },
        data: {
          displayName: linkedResult.displayName,
          region: linkedResult.region ?? null,
          status: linkedResult.status,
          consentedAt: new Date(),
          ...(linkedMetadata ? { syncMetadata: linkedMetadata } : {}),
        },
      })
    : await prisma.linkedGameAccount.create({
        data: {
          userId: input.userId,
          provider: prismaProvider,
          providerAccountId: linkedResult.providerAccountId,
          displayName: linkedResult.displayName,
          region: linkedResult.region ?? null,
          status: linkedResult.status,
          consentedAt: new Date(),
          ...(linkedMetadata ? { syncMetadata: linkedMetadata } : {}),
        },
      });

  if (linkedResult.credential) {
    const sealedCredential = sealCredentialBundle(linkedResult.credential);

    await prisma.linkedGameAccountCredential.upsert({
      where: {
        linkedGameAccountId: account.id,
      },
      update: {
        status: "ACTIVE",
        encryptedAccessToken: sealedCredential.encryptedAccessToken ?? null,
        encryptedRefreshToken: sealedCredential.encryptedRefreshToken ?? null,
        tokenPreview: sealedCredential.tokenPreview ?? null,
        scopes: sealedCredential.scopes,
        expiresAt: sealedCredential.expiresAt ?? null,
        lastValidatedAt: new Date(),
      },
      create: {
        linkedGameAccountId: account.id,
        status: "ACTIVE",
        encryptedAccessToken: sealedCredential.encryptedAccessToken ?? null,
        encryptedRefreshToken: sealedCredential.encryptedRefreshToken ?? null,
        tokenPreview: sealedCredential.tokenPreview ?? null,
        scopes: sealedCredential.scopes,
        expiresAt: sealedCredential.expiresAt ?? null,
        lastValidatedAt: new Date(),
      },
    });
  }

  return {
    accountId: account.id,
    displayName: account.displayName,
    providerKey: input.providerKey,
    credentialStored: Boolean(linkedResult.credential),
  };
}

function getRunMetadataValue(
  metadata: unknown,
  key: "nextCursor" | "warnings",
): string | string[] | undefined {
  if (!metadata || typeof metadata !== "object") {
    return undefined;
  }

  const value = (metadata as Record<string, unknown>)[key];

  if (key === "nextCursor") {
    return typeof value === "string" ? value : undefined;
  }

  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : undefined;
}

interface ProviderImportExecutionResult {
  reused: boolean;
  reuseReason: "completed" | "running" | null;
  syncRunId: string;
  importedMatchCount: number;
  nextCursor?: string | undefined;
  warnings: string[];
  providerKey: LinkedProviderAccount["providerKey"];
  accountDisplayName: string;
}

async function executeProviderImport(input: {
  userId: string;
  linkedAccountId: string;
  limit: number;
  manualPayload?: ManualImportBatch;
  baseIdempotencyKey: string;
}): Promise<ProviderImportExecutionResult> {
  const linkedAccount = await getOwnedLinkedAccount(
    input.userId,
    input.linkedAccountId,
  );
  const providerKey = fromPrismaGameProvider(linkedAccount.provider);
  const provider = getGameAccountProvider(providerKey);

  if (linkedAccount.status !== LinkedAccountStatus.LINKED) {
    throw new GameAccountServiceError(
      "ACCOUNT_NOT_READY",
      "This account must be linked successfully before it can import matches.",
    );
  }

  const mostRecentMatchingRun = await prisma.gameAccountSyncRun.findFirst({
    where: {
      linkedGameAccountId: linkedAccount.id,
      idempotencyKey: {
        startsWith: input.baseIdempotencyKey,
      },
    },
    orderBy: {
      attemptNumber: "desc",
    },
    select: {
      id: true,
      status: true,
      attemptNumber: true,
      importedMatchCount: true,
      metadata: true,
    },
  });

  if (mostRecentMatchingRun?.status === SyncRunStatus.SUCCEEDED) {
    return {
      reused: true,
      reuseReason: "completed",
      syncRunId: mostRecentMatchingRun.id,
      importedMatchCount: mostRecentMatchingRun.importedMatchCount,
      nextCursor: getRunMetadataValue(
        mostRecentMatchingRun.metadata,
        "nextCursor",
      ) as string | undefined,
      warnings:
        (getRunMetadataValue(
          mostRecentMatchingRun.metadata,
          "warnings",
        ) as string[] | undefined) ?? [],
      providerKey,
      accountDisplayName: linkedAccount.displayName,
    };
  }

  if (mostRecentMatchingRun?.status === SyncRunStatus.RUNNING) {
    return {
      reused: true,
      reuseReason: "running",
      syncRunId: mostRecentMatchingRun.id,
      importedMatchCount: mostRecentMatchingRun.importedMatchCount,
      nextCursor: undefined,
      warnings: [],
      providerKey,
      accountDisplayName: linkedAccount.displayName,
    };
  }

  const attemptNumber = mostRecentMatchingRun
    ? mostRecentMatchingRun.attemptNumber + 1
    : 1;
  const idempotencyKey =
    attemptNumber === 1
      ? input.baseIdempotencyKey
      : `${input.baseIdempotencyKey}:retry:${attemptNumber}`;
  const credential = openCredentialBundle(
    linkedAccount.credential as LinkedGameAccountCredential | null,
  );
  const initialRunMetadata = sanitizeLogMetadata({
    providerKey,
    requestedLimit: input.limit,
    requestedViaManualPayload: Boolean(input.manualPayload),
  });
  const syncRun = await prisma.gameAccountSyncRun.create({
    data: {
      linkedGameAccountId: linkedAccount.id,
      requestedByUserId: input.userId,
      trigger: SyncTrigger.MANUAL,
      status: SyncRunStatus.RUNNING,
      attemptNumber,
      idempotencyKey,
      sourceCursor: linkedAccount.lastSyncCursor,
      ...(initialRunMetadata ? { metadata: initialRunMetadata } : {}),
    },
    select: {
      id: true,
    },
  });

  try {
    const providerResult = await provider.importMatches({
      linkedAccount: mapLinkedAccountForProvider({
        id: linkedAccount.id,
        userId: linkedAccount.userId,
        provider: linkedAccount.provider,
        providerAccountId: linkedAccount.providerAccountId,
        displayName: linkedAccount.displayName,
        region: linkedAccount.region,
        status: linkedAccount.status,
        syncMetadata: linkedAccount.syncMetadata,
      }),
      credential,
      cursor: linkedAccount.lastSyncCursor ?? undefined,
      limit: input.limit,
      manualPayload: input.manualPayload,
    });

    await prisma.$transaction(async (transaction) => {
      for (const match of providerResult.importedMatches) {
        const matchMetadata = match.metadata
          ? sanitizeLogMetadata(match.metadata)
          : undefined;
        const participantSnapshots = match.participants.map((participant) => ({
          playerHandle: participant.playerHandle,
          teamLabel: participant.teamLabel,
          agent: participant.agent,
          rankBand: participant.rankBand ?? null,
          kills: participant.kills,
          deaths: participant.deaths,
          assists: participant.assists,
          averageCombatScore: participant.averageCombatScore ?? null,
          isPremade: participant.isPremade ?? false,
        }));
        const persistedMatch = await transaction.match.upsert({
          where: {
            userId_provider_sourceMatchKey: {
              userId: input.userId,
              provider: linkedAccount.provider,
              sourceMatchKey: match.sourceMatchKey,
            },
          },
          update: {
            linkedGameAccountId: linkedAccount.id,
            sourceKind: mapSourceKind(match.sourceKind),
            externalMatchId: match.externalMatchId ?? null,
            startedAt: match.startedAt,
            map: match.map,
            agent: match.agent,
            queueType: match.queueType,
            result: match.result,
            scoreFor: match.scoreFor,
            scoreAgainst: match.scoreAgainst,
            kills: match.kills,
            deaths: match.deaths,
            assists: match.assists,
            averageCombatScore: match.averageCombatScore ?? null,
            headshotPercentage: match.headshotPercentage ?? null,
            ...(matchMetadata ? { metadata: matchMetadata } : {}),
            participantSnapshots: {
              deleteMany: {},
              create: participantSnapshots,
            },
          },
          create: {
            userId: input.userId,
            linkedGameAccountId: linkedAccount.id,
            provider: linkedAccount.provider,
            sourceKind: mapSourceKind(match.sourceKind),
            sourceMatchKey: match.sourceMatchKey,
            externalMatchId: match.externalMatchId ?? null,
            startedAt: match.startedAt,
            map: match.map,
            agent: match.agent,
            queueType: match.queueType,
            result: match.result,
            scoreFor: match.scoreFor,
            scoreAgainst: match.scoreAgainst,
            kills: match.kills,
            deaths: match.deaths,
            assists: match.assists,
            averageCombatScore: match.averageCombatScore ?? null,
            headshotPercentage: match.headshotPercentage ?? null,
            ...(matchMetadata ? { metadata: matchMetadata } : {}),
            participantSnapshots: {
              create: participantSnapshots,
            },
          },
          select: {
            id: true,
          },
        });
        const sourceSummary = buildSourceSummary(match);

        await transaction.matchImportRecord.create({
          data: {
            syncRunId: syncRun.id,
            matchId: persistedMatch.id,
            linkedGameAccountId: linkedAccount.id,
            sourceKind: mapSourceKind(match.sourceKind),
            sourceMatchKey: match.sourceMatchKey,
            payloadHash: createMatchPayloadHash(match),
            sourceCapturedAt: match.sourceCapturedAt ?? null,
            ...(sourceSummary ? { sourceSummary } : {}),
          },
        });
      }

      await transaction.linkedGameAccount.update({
        where: {
          id: linkedAccount.id,
        },
        data: {
          lastSyncedAt: new Date(),
          lastSyncCursor: providerResult.nextCursor ?? linkedAccount.lastSyncCursor,
        },
      });

      await transaction.gameAccountSyncRun.update({
        where: {
          id: syncRun.id,
        },
        data: {
          status: SyncRunStatus.SUCCEEDED,
          finishedAt: new Date(),
          importedMatchCount: providerResult.importedMatches.length,
          errorMessage: null,
          ...(() => {
            const metadata = createSyncSummaryMetadata({
              providerKey,
              importedMatchCount: providerResult.importedMatches.length,
              nextCursor: providerResult.nextCursor,
              warnings: providerResult.warnings,
            });

            return metadata ? { metadata } : {};
          })(),
        },
      });
    });

    await writeSyncLogs(
      syncRun.id,
      buildSyncRunLogs(
        providerResult.logs,
        providerResult.importedMatches.length,
        providerResult.warnings,
      ),
    );

    return {
      reused: false,
      reuseReason: null,
      syncRunId: syncRun.id,
      importedMatchCount: providerResult.importedMatches.length,
      nextCursor: providerResult.nextCursor,
      warnings: providerResult.warnings,
      providerKey,
      accountDisplayName: linkedAccount.displayName,
    };
  } catch (error: unknown) {
    const message = buildSafeSyncErrorMessage(error);

    await prisma.gameAccountSyncRun.update({
      where: {
        id: syncRun.id,
      },
      data: {
        status: SyncRunStatus.FAILED,
        finishedAt: new Date(),
        errorMessage: message,
      },
    });

    await writeSyncLogs(syncRun.id, [
      {
        level: "ERROR",
        eventCode: "sync_failed",
        message,
      },
    ]);

    if (error instanceof GameAccountServiceError) {
      throw error;
    }

    throw new GameAccountServiceError("SYNC_FAILED", message);
  }
}

export async function linkMockRiotAccount(
  userId: string,
  input: MockRiotLinkInput,
) {
  const normalizedTagLine = input.tagLine.toUpperCase();

  return persistLinkedAccount({
    userId,
    providerKey: "mock-riot",
    providerRequest: {
      displayName: `${input.gameName}#${normalizedTagLine}`,
      providerAccountId: `${input.gameName.toLowerCase()}#${normalizedTagLine}`,
      region: input.region,
      metadata: {
        gameName: input.gameName,
        tagLine: normalizedTagLine,
      },
    },
  });
}

export async function linkManualImportAccount(
  userId: string,
  input: ManualLinkedAccountInput,
) {
  return persistLinkedAccount({
    userId,
    providerKey: "manual-import",
    providerRequest: {
      displayName: input.displayName,
      region: input.region,
    },
  });
}

export async function syncLinkedAccount(
  userId: string,
  input: LinkedAccountSyncInput,
) {
  const linkedAccount = await getOwnedLinkedAccount(userId, input.linkedAccountId);
  const providerKey = fromPrismaGameProvider(linkedAccount.provider);

  if (providerKey === "manual-import") {
    throw new GameAccountServiceError(
      "ACCOUNT_NOT_READY",
      "Manual import accounts use JSON uploads instead of provider sync.",
    );
  }

  return executeProviderImport({
    userId,
    linkedAccountId: linkedAccount.id,
    limit: input.limit,
    baseIdempotencyKey: createStableHash([
      linkedAccount.id,
      linkedAccount.lastSyncCursor ?? "initial",
      String(input.limit),
    ]),
  });
}

export async function importManualMatches(
  userId: string,
  input: {
    linkedAccountId: string;
    batch: ManualImportBatch;
    rawPayload: string;
  },
) {
  const linkedAccount = await getOwnedLinkedAccount(userId, input.linkedAccountId);
  const providerKey = fromPrismaGameProvider(linkedAccount.provider);

  if (providerKey !== "manual-import") {
    throw new GameAccountServiceError(
      "ACCOUNT_NOT_READY",
      "Only manual import accounts can accept pasted JSON payloads.",
    );
  }

  return executeProviderImport({
    userId,
    linkedAccountId: linkedAccount.id,
    limit: input.batch.matches.length,
    manualPayload: input.batch,
    baseIdempotencyKey: createStableHash([
      linkedAccount.id,
      createStableHash([input.rawPayload]),
    ]),
  });
}
