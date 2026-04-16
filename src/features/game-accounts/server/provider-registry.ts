import {
  createProviderRegistry,
  type GameAccountProviderKey,
} from "@/features/game-accounts/domain/provider";

import { createManualImportProvider } from "./providers/manual-import-provider";
import { createMockRiotProvider } from "./providers/mock-riot-provider";
import { createRiotProvider } from "./providers/riot-provider";

const providerRegistry = createProviderRegistry([
  createRiotProvider(),
  createManualImportProvider(),
  createMockRiotProvider(),
]);

export function getGameAccountProviderRegistry() {
  return providerRegistry;
}

export function listGameAccountProviders() {
  return [...providerRegistry.values()];
}

export function getGameAccountProvider(providerKey: GameAccountProviderKey) {
  const provider = providerRegistry.get(providerKey);

  if (!provider) {
    throw new Error(`Unknown game account provider "${providerKey}".`);
  }

  return provider;
}
