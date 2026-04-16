import { parseServerEnv } from "@/server/env";

describe("server environment parsing", () => {
  it("parses the minimum production-like configuration", () => {
    const parsed = parseServerEnv({
      NODE_ENV: "development",
      NEXT_PUBLIC_APP_URL: "http://localhost:3000",
      APP_NAME: "Clutchgrid",
      APP_RELEASE: "test-local",
      DATABASE_URL:
        "postgresql://postgres:postgres@localhost:5432/valo_warriors?schema=public",
      DIRECT_URL:
        "postgresql://postgres:postgres@localhost:5432/valo_warriors?schema=public",
      LOG_LEVEL: "info",
      AUTH_SECRET: "development-only-placeholder-secret-change-me",
      INTEGRATION_TOKEN_SECRET:
        "development-only-integration-secret-change-me",
      SESSION_COOKIE_NAME: "vio_session",
      SESSION_TTL_DAYS: "30",
    });

    expect(parsed.APP_NAME).toBe("Clutchgrid");
    expect(parsed.LOG_LEVEL).toBe("info");
    expect(parsed.APP_RELEASE).toBe("test-local");
    expect(parsed.SESSION_TTL_DAYS).toBe(30);
  });

  it("rejects non-postgres database urls", () => {
    expect(() =>
      parseServerEnv({
        NODE_ENV: "development",
        NEXT_PUBLIC_APP_URL: "http://localhost:3000",
        APP_NAME: "Clutchgrid",
        DATABASE_URL: "mysql://localhost:3306/not-supported",
        LOG_LEVEL: "info",
        AUTH_SECRET: "aaaa0ee32c9f388cbc4a9458f9932c57caf14e1774fb5220f5c9c0fc6abc4c34",
        INTEGRATION_TOKEN_SECRET:
          "3454062175b5cc2f679337b4143bb101d2e80b88d8b95da1f62c47a761981a7e",
      }),
    ).toThrow(/DATABASE_URL/);
  });

  it("rejects placeholder secrets in production mode", () => {
    expect(() =>
      parseServerEnv({
        NODE_ENV: "production",
        NEXT_PUBLIC_APP_URL: "https://valo.example.com",
        APP_NAME: "Clutchgrid",
        APP_RELEASE: "2026.03-beta",
        DATABASE_URL:
          "postgresql://postgres:postgres@localhost:5432/valo_warriors?schema=public",
        LOG_LEVEL: "info",
        AUTH_SECRET: "replace-with-a-long-random-value",
        INTEGRATION_TOKEN_SECRET:
          "replace-with-a-different-long-random-value",
      }),
    ).toThrow(/must be replaced/);
  });
});
