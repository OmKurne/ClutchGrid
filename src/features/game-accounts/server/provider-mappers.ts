import { GameProvider } from "@prisma/client";

import type { GameAccountProviderKey } from "@/features/game-accounts/domain/provider";

const providerToPrismaMap: Record<GameAccountProviderKey, GameProvider> = {
  riot: GameProvider.RIOT,
  "manual-import": GameProvider.MANUAL_IMPORT,
  "mock-riot": GameProvider.MOCK_RIOT,
};

const prismaToProviderMap: Record<GameProvider, GameAccountProviderKey> = {
  [GameProvider.RIOT]: "riot",
  [GameProvider.MANUAL_IMPORT]: "manual-import",
  [GameProvider.MOCK_RIOT]: "mock-riot",
};

export function toPrismaGameProvider(providerKey: GameAccountProviderKey) {
  return providerToPrismaMap[providerKey];
}

export function fromPrismaGameProvider(provider: GameProvider) {
  return prismaToProviderMap[provider];
}
