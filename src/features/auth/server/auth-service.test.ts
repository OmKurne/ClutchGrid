import { Prisma } from "@prisma/client";

const {
  userCreateMock,
  userFindUniqueMock,
  userUpdateMock,
} = vi.hoisted(() => ({
  userCreateMock: vi.fn(),
  userFindUniqueMock: vi.fn(),
  userUpdateMock: vi.fn(),
}));

vi.mock("@/server/db/client", () => ({
  prisma: {
    user: {
      create: userCreateMock,
      findUnique: userFindUniqueMock,
      update: userUpdateMock,
    },
  },
}));

import {
  authenticateUser,
  registerUser,
} from "@/features/auth/server/auth-service";
import { hashPassword } from "@/features/auth/server/password";

describe("auth service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("registers a user with a hashed password and returns the authenticated shape", async () => {
    userCreateMock.mockImplementation(
      async (input: {
        data: {
          email: string;
          lastSignedInAt: Date;
        };
      }) => ({
        id: "user-1",
        email: input.data.email,
        lastSignedInAt: input.data.lastSignedInAt,
      }),
    );

    const result = await registerUser({
      email: "demo@valo.local",
      password: "StrongPass123",
    });

    expect(userCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: "demo@valo.local",
          passwordHash: expect.stringMatching(/^scrypt\$/),
          lastSignedInAt: expect.any(Date),
        }),
      }),
    );
    expect(result).toEqual({
      id: "user-1",
      email: "demo@valo.local",
      lastSignedInAt: expect.any(Date),
      isOnboarded: false,
    });
  });

  it("raises a typed error when registration hits a duplicate email", async () => {
    userCreateMock.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("Duplicate email", {
        code: "P2002",
        clientVersion: "test",
      }),
    );

    await expect(
      registerUser({
        email: "demo@valo.local",
        password: "StrongPass123",
      }),
    ).rejects.toMatchObject({
      code: "EMAIL_TAKEN",
      message: "An account already exists for that email address.",
    });
  });

  it("authenticates a user and marks onboarding from the stored profile", async () => {
    const storedHash = await hashPassword("StrongPass123");
    const previousSignIn = new Date("2026-03-29T10:00:00.000Z");
    const refreshedSignIn = new Date("2026-03-30T10:00:00.000Z");

    userFindUniqueMock.mockResolvedValue({
      id: "user-1",
      email: "demo@valo.local",
      passwordHash: storedHash,
      lastSignedInAt: previousSignIn,
      profile: {
        onboardingCompletedAt: new Date("2026-03-01T10:00:00.000Z"),
      },
    });
    userUpdateMock.mockResolvedValue({
      id: "user-1",
      email: "demo@valo.local",
      lastSignedInAt: refreshedSignIn,
      profile: {
        onboardingCompletedAt: new Date("2026-03-01T10:00:00.000Z"),
      },
    });

    const result = await authenticateUser({
      email: "demo@valo.local",
      password: "StrongPass123",
    });

    expect(userFindUniqueMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          email: "demo@valo.local",
        },
      }),
    );
    expect(userUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "user-1",
        },
        data: {
          lastSignedInAt: expect.any(Date),
        },
      }),
    );
    expect(result).toEqual({
      id: "user-1",
      email: "demo@valo.local",
      lastSignedInAt: refreshedSignIn,
      isOnboarded: true,
    });
  });

  it("rejects authentication when the password is invalid", async () => {
    userFindUniqueMock.mockResolvedValue({
      id: "user-1",
      email: "demo@valo.local",
      passwordHash: await hashPassword("DifferentPass123"),
      lastSignedInAt: new Date("2026-03-29T10:00:00.000Z"),
      profile: null,
    });

    await expect(
      authenticateUser({
        email: "demo@valo.local",
        password: "StrongPass123",
      }),
    ).rejects.toMatchObject({
      code: "INVALID_CREDENTIALS",
      message: "The email or password is incorrect.",
    });
    expect(userUpdateMock).not.toHaveBeenCalled();
  });
});
