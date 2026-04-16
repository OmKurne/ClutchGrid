import { normalizeRedirectPath } from "@/features/auth/domain/auth.schemas";

describe("auth redirect normalization", () => {
  it("keeps valid internal redirects", () => {
    expect(normalizeRedirectPath("/dashboard", "/sign-in")).toBe("/dashboard");
  });

  it("falls back when the redirect is external or malformed", () => {
    expect(normalizeRedirectPath("https://example.com", "/sign-in")).toBe(
      "/sign-in",
    );
    expect(normalizeRedirectPath("//malformed", "/dashboard")).toBe(
      "/dashboard",
    );
  });
});

