import { Prisma } from "@prisma/client";

import { prisma } from "@/server/db/client";

import { hashPassword, verifyPassword } from "./password";

export class AuthServiceError extends Error {
  code: "EMAIL_TAKEN" | "INVALID_CREDENTIALS";

  constructor(
    code: "EMAIL_TAKEN" | "INVALID_CREDENTIALS",
    message: string,
  ) {
    super(message);
    this.code = code;
  }
}

export interface RegisterUserInput {
  email: string;
  password: string;
}

export interface AuthenticateUserInput {
  email: string;
  password: string;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  lastSignedInAt: Date | null;
  isOnboarded: boolean;
}

function buildAuthenticatedUser(input: {
  id: string;
  email: string;
  lastSignedInAt: Date | null;
  profile?: {
    onboardingCompletedAt: Date | null;
  } | null;
}): AuthenticatedUser {
  return {
    id: input.id,
    email: input.email,
    lastSignedInAt: input.lastSignedInAt,
    isOnboarded: Boolean(input.profile?.onboardingCompletedAt),
  };
}

export async function registerUser(input: RegisterUserInput) {
  const passwordHash = await hashPassword(input.password);

  try {
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        lastSignedInAt: new Date(),
      },
      select: {
        id: true,
        email: true,
        lastSignedInAt: true,
      },
    });

    return buildAuthenticatedUser(user);
  } catch (error: unknown) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AuthServiceError(
        "EMAIL_TAKEN",
        "An account already exists for that email address.",
      );
    }

    throw error;
  }
}

export async function authenticateUser(input: AuthenticateUserInput) {
  const user = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
    select: {
      id: true,
      email: true,
      passwordHash: true,
      lastSignedInAt: true,
      profile: {
        select: {
          onboardingCompletedAt: true,
        },
      },
    },
  });

  if (!user?.passwordHash) {
    throw new AuthServiceError(
      "INVALID_CREDENTIALS",
      "The email or password is incorrect.",
    );
  }

  const isValid = await verifyPassword(input.password, user.passwordHash);

  if (!isValid) {
    throw new AuthServiceError(
      "INVALID_CREDENTIALS",
      "The email or password is incorrect.",
    );
  }

  const authenticatedUser = await prisma.user.update({
    where: {
      id: user.id,
    },
    data: {
      lastSignedInAt: new Date(),
    },
    select: {
      id: true,
      email: true,
      lastSignedInAt: true,
      profile: {
        select: {
          onboardingCompletedAt: true,
        },
      },
    },
  });

  return buildAuthenticatedUser(authenticatedUser);
}
