import {
  buildSafeSyncErrorMessage,
  sanitizeLogMetadata,
} from "@/features/game-accounts/server/safe-logging";

describe("safe sync logging", () => {
  it("redacts sensitive keys while keeping useful operational context", () => {
    const sanitized = sanitizeLogMetadata({
      provider: "mock-riot",
      accessToken: "secret-token-value",
      nested: {
        refreshToken: "refresh-token-value",
        requestId: "sync_123",
      },
    });

    expect(sanitized).toEqual({
      provider: "mock-riot",
      accessToken: "[REDACTED]",
      nested: {
        refreshToken: "[REDACTED]",
        requestId: "sync_123",
      },
    });
  });

  it("truncates oversized error messages before they are logged", () => {
    const message = buildSafeSyncErrorMessage(new Error("x".repeat(200)));

    expect(message).toHaveLength(160);
    expect(message.endsWith("...")).toBe(true);
  });
});
