import { hashPassword, verifyPassword } from "@/features/auth/server/password";

describe("password hashing", () => {
  it("verifies a valid password against the generated hash", async () => {
    const password = "StrongPass123";
    const hash = await hashPassword(password);

    await expect(verifyPassword(password, hash)).resolves.toBe(true);
  });

  it("rejects an invalid password", async () => {
    const hash = await hashPassword("StrongPass123");

    await expect(verifyPassword("wrong-pass", hash)).resolves.toBe(false);
  });
});

