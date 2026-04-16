import { createHash, randomBytes } from "node:crypto";

import { cache } from "react";

import type { Route } from "next";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { normalizeRedirectPath } from "@/features/auth/domain/auth.schemas";
import { prisma } from "@/server/db/client";
import { env } from "@/server/env";

const SESSION_DURATION_MS = env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;

export interface SessionViewer {
  user: {
    id: string;
    email: string;
    role: "USER" | "ADMIN";
    lastSignedInAt: Date | null;
  };
  profile: {
    displayName: string;
    region: string;
    rankBand: string;
    mainRole: string;
    preferredAgents: string[];
    onboardingCompletedAt: Date | null;
  } | null;
  isOnboarded: boolean;
  isAdmin: boolean;
}

function hashSessionToken(token: string) {
  return createHash("sha256")
    .update(`${env.AUTH_SECRET}:${token}`)
    .digest("hex");
}

function buildSignInPath(nextPath: string) {
  return `/sign-in?next=${encodeURIComponent(nextPath)}` as Route;
}

export function createSessionToken() {
  return randomBytes(32).toString("base64url");
}

export async function createSession(userId: string) {
  const token = createSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  const requestHeaders = await headers();
  const forwardedFor = requestHeaders.get("x-forwarded-for");
  const ipAddress = forwardedFor?.split(",")[0]?.trim();
  const userAgent = requestHeaders.get("user-agent");

  await prisma.userSession.create({
    data: {
      userId,
      sessionTokenHash: hashSessionToken(token),
      expiresAt,
      ...(ipAddress ? { ipAddress } : {}),
      ...(userAgent ? { userAgent } : {}),
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(env.SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    expires: expiresAt,
    path: "/",
  });

  return {
    expiresAt,
  };
}

export async function destroySession() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(env.SESSION_COOKIE_NAME)?.value;

  if (sessionToken) {
    await prisma.userSession.deleteMany({
      where: {
        sessionTokenHash: hashSessionToken(sessionToken),
      },
    });
  }

  cookieStore.delete(env.SESSION_COOKIE_NAME);
}

export const getCurrentSessionViewer = cache(async (): Promise<SessionViewer | null> => {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(env.SESSION_COOKIE_NAME)?.value;

  if (!sessionToken) {
    return null;
  }

  const session = await prisma.userSession.findUnique({
    where: {
      sessionTokenHash: hashSessionToken(sessionToken),
    },
    select: {
      id: true,
      expiresAt: true,
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          lastSignedInAt: true,
          profile: {
            select: {
              displayName: true,
              region: true,
              rankBand: true,
              mainRole: true,
              preferredAgents: true,
              onboardingCompletedAt: true,
            },
          },
        },
      },
    },
  });

  if (!session || session.expiresAt <= new Date()) {
    return null;
  }

  await prisma.userSession.update({
    where: {
      id: session.id,
    },
    data: {
      lastSeenAt: new Date(),
    },
  });

  return {
    user: session.user,
    profile: session.user.profile,
    isOnboarded: Boolean(session.user.profile?.onboardingCompletedAt),
    isAdmin: session.user.role === "ADMIN",
  };
});

export async function requireAuthenticatedUser(nextPath = "/dashboard") {
  const viewer = await getCurrentSessionViewer();

  if (!viewer) {
    redirect(buildSignInPath(nextPath));
  }

  return viewer;
}

export async function requireOnboardedUser(nextPath = "/dashboard") {
  const viewer = await requireAuthenticatedUser(nextPath);

  if (!viewer.isOnboarded) {
    redirect("/onboarding" as Route);
  }

  return viewer;
}

export async function requireAdminUser(nextPath = "/dashboard") {
  const viewer = await requireOnboardedUser(nextPath);

  if (!viewer.isAdmin) {
    redirect("/dashboard" as Route);
  }

  return viewer;
}

export async function redirectAuthenticatedUser(requestedPath?: string | null) {
  const viewer = await getCurrentSessionViewer();

  if (!viewer) {
    return null;
  }

  const destination = viewer.isOnboarded
    ? normalizeRedirectPath(requestedPath, "/dashboard")
    : "/onboarding";

  redirect(destination as Route);
}
