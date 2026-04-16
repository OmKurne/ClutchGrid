"use server";

import type { Route } from "next";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  normalizeRedirectPath,
  signInSchema,
  signUpSchema,
} from "@/features/auth/domain/auth.schemas";
import { AuthServiceError, authenticateUser, registerUser } from "@/features/auth/server/auth-service";
import { createSession, destroySession } from "@/features/auth/server/session";
import {
  createErrorState,
  flattenFieldErrors,
  type FormActionState,
} from "@/lib/form-state";
import { logServerEvent } from "@/lib/observability/logger";
import { trackServerAnalyticsEvent } from "@/lib/observability/product-analytics";

type AuthFieldName = "email" | "password" | "confirmPassword";

function resolvePostAuthDestination(
  redirectTo: string | undefined,
  isOnboarded: boolean,
) {
  if (!isOnboarded) {
    return "/onboarding";
  }

  return normalizeRedirectPath(redirectTo, "/dashboard");
}

export async function signInAction(
  _previousState: FormActionState<AuthFieldName>,
  formData: FormData,
): Promise<FormActionState<AuthFieldName>> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    redirectTo: formData.get("redirectTo"),
  });

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<AuthFieldName>(parsed.error),
    );
  }

  try {
    const user = await authenticateUser({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    await createSession(user.id);
    trackServerAnalyticsEvent({
      name: "auth_sign_in_completed",
      category: "auth",
      outcome: "success",
      actorUserId: user.id,
      properties: {
        isOnboarded: user.isOnboarded,
      },
    });
    redirect(
      resolvePostAuthDestination(
        parsed.data.redirectTo,
        user.isOnboarded,
      ) as Route,
    );
  } catch (error: unknown) {
    if (error instanceof AuthServiceError) {
      trackServerAnalyticsEvent({
        name: "auth_sign_in_completed",
        category: "auth",
        outcome: "error",
        properties: {
          code: error.code,
        },
      });
      return createErrorState(error.message);
    }

    logServerEvent({
      level: "error",
      event: "auth.sign_in.unexpected_error",
      message: "Unexpected error while signing in.",
      data: {
        redirectTo: parsed.data.redirectTo ?? null,
        errorName: error instanceof Error ? error.name : "UnknownError",
      },
    });
    throw error;
  }
}

export async function signUpAction(
  _previousState: FormActionState<AuthFieldName>,
  formData: FormData,
): Promise<FormActionState<AuthFieldName>> {
  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    redirectTo: formData.get("redirectTo"),
  });

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<AuthFieldName>(parsed.error),
    );
  }

  try {
    const user = await registerUser({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    await createSession(user.id);
    trackServerAnalyticsEvent({
      name: "auth_sign_up_completed",
      category: "auth",
      outcome: "success",
      actorUserId: user.id,
      properties: {
        redirectTo: parsed.data.redirectTo ?? null,
      },
    });
    redirect("/onboarding");
  } catch (error: unknown) {
    if (error instanceof AuthServiceError) {
      trackServerAnalyticsEvent({
        name: "auth_sign_up_completed",
        category: "auth",
        outcome: "error",
        properties: {
          code: error.code,
        },
      });
      if (error.code === "EMAIL_TAKEN") {
        return createErrorState(error.message, {
          email: [error.message],
        });
      }

      return createErrorState(error.message);
    }

    if (error instanceof z.ZodError) {
      return createErrorState(
        "Please fix the highlighted fields.",
        flattenFieldErrors<AuthFieldName>(error),
      );
    }

    logServerEvent({
      level: "error",
      event: "auth.sign_up.unexpected_error",
      message: "Unexpected error while creating an account.",
      data: {
        redirectTo: parsed.data.redirectTo ?? null,
        errorName: error instanceof Error ? error.name : "UnknownError",
      },
    });
    throw error;
  }
}

export async function signOutAction() {
  logServerEvent({
    level: "info",
    event: "auth.sign_out.requested",
    message: "User sign-out requested.",
  });
  await destroySession();
  trackServerAnalyticsEvent({
    name: "auth_sign_out_completed",
    category: "auth",
    outcome: "success",
  });
  redirect("/sign-in" as Route);
}
