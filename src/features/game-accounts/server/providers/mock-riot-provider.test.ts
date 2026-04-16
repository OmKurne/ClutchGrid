import { createMockRiotProvider } from "@/features/game-accounts/server/providers/mock-riot-provider";

describe("mock Riot provider", () => {
  it("links an account and returns encrypted-credential-ready metadata", async () => {
    const provider = createMockRiotProvider();
    const linkedAccount = await provider.linkAccount({
      userId: "user_test",
      providerAccountId: "demo#DEV",
      displayName: "Demo#DEV",
      region: "AP",
    });

    expect(linkedAccount.providerAccountId).toBe("mock-riot:AP:demo#DEV");
    expect(linkedAccount.status).toBe("LINKED");
    expect(linkedAccount.credential?.accessToken).toMatch(/^mock_access_/);
  });

  it("generates deterministic mock matches for local syncs", async () => {
    const provider = createMockRiotProvider();
    const result = await provider.importMatches({
      linkedAccount: {
        id: "linked_account_1",
        userId: "user_test",
        providerKey: "mock-riot",
        providerAccountId: "mock-riot:AP:demo#DEV",
        displayName: "Demo#DEV",
        region: "AP",
        status: "LINKED",
      },
      credential: {
        accessToken: "mock_access_token",
        tokenPreview: "...token",
        scopes: ["match-history:read"],
      },
      limit: 3,
      cursor: "page-0",
    });

    expect(result.importedMatches).toHaveLength(3);
    expect(result.importedMatches[0]?.sourceMatchKey).toBe(
      "mock:mock-riot:AP:demo#DEV:0",
    );
    expect(result.logs[0]?.eventCode).toBe("mock_sync_authenticated");
    expect(result.nextCursor).toBe("page-3");
  });
});
