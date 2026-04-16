import { createHash } from "node:crypto";

import type {
  GameAccountProvider,
  ImportedMatchRecord,
} from "@/features/game-accounts/domain/provider";
import {
  type ManualImportBatch,
  manualImportBatchSchema,
} from "@/features/game-accounts/domain/manual-import.schemas";
import { GameAccountServiceError } from "@/features/game-accounts/server/errors";

function buildManualAccountId(userId: string, displayName: string) {
  const digest = createHash("sha256")
    .update(`${userId}:${displayName.toLowerCase()}`)
    .digest("hex")
    .slice(0, 16);

  return `manual:${digest}`;
}

function mapManualMatches(matches: ManualImportBatch["matches"]) {
  return matches.map<ImportedMatchRecord>((match) => ({
    sourceKind: "MANUAL_UPLOAD",
    sourceMatchKey: match.matchId,
    externalMatchId: match.matchId,
    ...(match.sourceCapturedAt
      ? { sourceCapturedAt: match.sourceCapturedAt }
      : {}),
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
    ...(match.averageCombatScore != null
      ? { averageCombatScore: match.averageCombatScore }
      : {}),
    ...(match.headshotPercentage != null
      ? { headshotPercentage: match.headshotPercentage }
      : {}),
    ...(match.metadata ? { metadata: match.metadata } : {}),
    participants: match.participants.map((participant) => ({
      playerHandle: participant.playerHandle,
      teamLabel: participant.teamLabel,
      agent: participant.agent,
      ...(participant.rankBand ? { rankBand: participant.rankBand } : {}),
      kills: participant.kills,
      deaths: participant.deaths,
      assists: participant.assists,
      ...(participant.averageCombatScore != null
        ? { averageCombatScore: participant.averageCombatScore }
        : {}),
      ...(participant.isPremade ? { isPremade: participant.isPremade } : {}),
    })),
  }));
}

export function createManualImportProvider(): GameAccountProvider {
  return {
    key: "manual-import",
    displayName: "Manual Import",
    availability: "available",
    supportsInteractiveLink: false,
    supportsPayloadImport: true,
    supportsBackgroundSync: false,
    description:
      "First-class fallback mode for approved exports or hand-maintained post-match payloads when provider access is unavailable.",
    async linkAccount(input) {
      if (!input.displayName) {
        throw new GameAccountServiceError(
          "ACCOUNT_NOT_READY",
          "Manual import accounts need a clear label before they can be created.",
        );
      }

      return {
        providerAccountId:
          input.providerAccountId ??
          buildManualAccountId(input.userId, input.displayName),
        displayName: input.displayName,
        ...(input.region ? { region: input.region } : {}),
        status: "LINKED",
        metadata: {
          mode: "manual-import",
          consentedByUser: true,
        },
        logs: [
          {
            level: "INFO",
            eventCode: "manual_account_created",
            message: "Manual import account is ready for JSON payload uploads.",
          },
        ],
      };
    },
    async importMatches(input) {
      const parsed = manualImportBatchSchema.safeParse(input.manualPayload);

      if (!parsed.success) {
        throw new GameAccountServiceError(
          "INVALID_IMPORT_PAYLOAD",
          "The manual import payload is invalid. Fix the JSON schema and try again.",
        );
      }

      const importedMatches = mapManualMatches(parsed.data.matches);

      return {
        importedMatches,
        warnings: [],
        logs: [
          {
            level: "INFO",
            eventCode: "manual_payload_validated",
            message: "Manual import payload passed schema validation.",
            safeMetadata: {
              importedMatchCount: importedMatches.length,
            },
          },
        ],
      };
    },
  };
}
