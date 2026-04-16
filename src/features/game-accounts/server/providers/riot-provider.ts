import type { GameAccountProvider } from "@/features/game-accounts/domain/provider";
import { GameAccountServiceError } from "@/features/game-accounts/server/errors";

export function createRiotProvider(): GameAccountProvider {
  return {
    key: "riot",
    displayName: "Riot Account",
    availability: "approval-required",
    supportsInteractiveLink: false,
    supportsPayloadImport: false,
    supportsBackgroundSync: true,
    description:
      "Reserved for an approved Riot account-linking flow. The rest of the app only depends on this interface, not Riot-specific details.",
    async linkAccount() {
      throw new GameAccountServiceError(
        "INTEGRATION_UNAVAILABLE",
        "Live Riot account linking is not enabled in this environment yet.",
      );
    },
    async importMatches() {
      throw new GameAccountServiceError(
        "INTEGRATION_UNAVAILABLE",
        "Live Riot match sync will unlock after approved provider access is connected.",
      );
    },
  };
}
