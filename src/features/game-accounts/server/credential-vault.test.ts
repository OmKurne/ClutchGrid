import {
  buildTokenPreview,
  openCredentialBundle,
  sealCredentialBundle,
} from "@/features/game-accounts/server/credential-vault";

describe("provider credential vault", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.DATABASE_URL =
      "postgresql://postgres:postgres@localhost:5432/valo_warriors?schema=public";
    process.env.DIRECT_URL =
      "postgresql://postgres:postgres@localhost:5432/valo_warriors?schema=public";
    process.env.AUTH_SECRET =
      "test-auth-secret-for-provider-vault-roundtrip-1234567890";
    process.env.INTEGRATION_TOKEN_SECRET =
      "test-integration-secret-for-vault-roundtrip-1234567890";
  });

  it("round-trips encrypted provider credentials", () => {
    const sealed = sealCredentialBundle({
      accessToken: "mock_access_token_123456",
      refreshToken: "mock_refresh_token_654321",
      scopes: ["match-history:read"],
    });

    expect(sealed.encryptedAccessToken).toBeTruthy();
    expect(sealed.encryptedRefreshToken).toBeTruthy();
    expect(sealed.tokenPreview).toBe("...123456");

    const opened = openCredentialBundle({
      encryptedAccessToken: sealed.encryptedAccessToken ?? null,
      encryptedRefreshToken: sealed.encryptedRefreshToken ?? null,
      tokenPreview: sealed.tokenPreview ?? null,
      expiresAt: null,
      scopes: sealed.scopes,
    });

    expect(opened).toEqual({
      accessToken: "mock_access_token_123456",
      refreshToken: "mock_refresh_token_654321",
      tokenPreview: "...123456",
      expiresAt: undefined,
      scopes: ["match-history:read"],
    });
  });

  it("builds a short token preview without exposing the full token", () => {
    expect(buildTokenPreview("abcdefghijklmnopqrstuvwxyz")).toBe("...uvwxyz");
  });
});
