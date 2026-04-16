import type { RegionValue, RankBandValue } from "@/features/profile/domain/profile-options";

export const gameAccountProviderKeys = [
  "riot",
  "manual-import",
  "mock-riot",
] as const;

export type GameAccountProviderKey =
  (typeof gameAccountProviderKeys)[number];

export type ProviderAvailability =
  | "available"
  | "approval-required"
  | "local-development";

export type LinkedAccountStatusValue =
  | "PENDING"
  | "LINKED"
  | "REQUIRES_REAUTH"
  | "DISCONNECTED";

export type SyncRunStatusValue =
  | "PENDING"
  | "RUNNING"
  | "SUCCEEDED"
  | "FAILED";

export type SyncLogLevelValue = "INFO" | "WARN" | "ERROR";

export type QueueTypeValue =
  | "COMPETITIVE"
  | "UNRATED"
  | "SWIFTPLAY"
  | "PREMIER"
  | "CUSTOM"
  | "TEAM_DEATHMATCH"
  | "OTHER";

export type MatchResultValue = "WIN" | "LOSS" | "DRAW";

export type MatchImportSourceKindValue =
  | "PROVIDER_SYNC"
  | "MANUAL_UPLOAD"
  | "MOCK_SYNC";

export interface ProviderCredentialBundle {
  accessToken?: string | undefined;
  refreshToken?: string | undefined;
  tokenPreview?: string | undefined;
  expiresAt?: Date | undefined;
  scopes?: string[] | undefined;
}

export interface ProviderLinkRequest {
  userId: string;
  displayName?: string | undefined;
  region?: RegionValue | undefined;
  providerAccountId?: string | undefined;
  credentials?: ProviderCredentialBundle | undefined;
  metadata?: Record<string, unknown> | undefined;
}

export interface ProviderLinkResult {
  providerAccountId: string;
  displayName: string;
  region?: RegionValue | undefined;
  status: LinkedAccountStatusValue;
  metadata?: Record<string, unknown> | undefined;
  credential?: ProviderCredentialBundle | undefined;
  logs?: ProviderSyncLogDraft[] | undefined;
}

export interface LinkedProviderAccount {
  id: string;
  userId: string;
  providerKey: GameAccountProviderKey;
  providerAccountId: string;
  displayName: string;
  region?: RegionValue | null | undefined;
  status: LinkedAccountStatusValue;
  syncMetadata?: Record<string, unknown> | null | undefined;
}

export interface ImportedMatchParticipant {
  playerHandle: string;
  teamLabel: string;
  agent: string;
  rankBand?: RankBandValue | undefined;
  kills: number;
  deaths: number;
  assists: number;
  averageCombatScore?: number | undefined;
  isPremade?: boolean | undefined;
}

export interface ImportedMatchRecord {
  sourceKind: MatchImportSourceKindValue;
  sourceMatchKey: string;
  externalMatchId?: string | undefined;
  sourceCapturedAt?: Date | undefined;
  startedAt: Date;
  map: string;
  agent: string;
  queueType: QueueTypeValue;
  result: MatchResultValue;
  scoreFor: number;
  scoreAgainst: number;
  kills: number;
  deaths: number;
  assists: number;
  averageCombatScore?: number | undefined;
  headshotPercentage?: number | undefined;
  participants: ImportedMatchParticipant[];
  metadata?: Record<string, unknown> | undefined;
}

export interface ProviderSyncLogDraft {
  level: SyncLogLevelValue;
  eventCode: string;
  message: string;
  safeMetadata?: Record<string, unknown> | undefined;
}

export interface ProviderImportRequest {
  linkedAccount: LinkedProviderAccount;
  credential?: ProviderCredentialBundle | null | undefined;
  cursor?: string | undefined;
  limit: number;
  manualPayload?: unknown | undefined;
}

export interface ProviderImportResult {
  importedMatches: ImportedMatchRecord[];
  nextCursor?: string | undefined;
  warnings: string[];
  logs: ProviderSyncLogDraft[];
}

export interface GameAccountProvider {
  key: GameAccountProviderKey;
  displayName: string;
  availability: ProviderAvailability;
  supportsInteractiveLink: boolean;
  supportsPayloadImport: boolean;
  supportsBackgroundSync: boolean;
  description: string;
  linkAccount(input: ProviderLinkRequest): Promise<ProviderLinkResult>;
  importMatches(input: ProviderImportRequest): Promise<ProviderImportResult>;
}

export function createProviderRegistry(
  providers: readonly GameAccountProvider[],
) {
  return new Map(providers.map((provider) => [provider.key, provider]));
}

export function getProviderOrThrow(
  registry: Map<GameAccountProviderKey, GameAccountProvider>,
  providerKey: GameAccountProviderKey,
) {
  const provider = registry.get(providerKey);

  if (!provider) {
    throw new Error(`No game account provider registered for "${providerKey}".`);
  }

  return provider;
}
