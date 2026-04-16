"use server";

import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";

import { requireAuthenticatedUser } from "@/features/auth/server/session";
import {
  extractOnboardingFormValues,
  type OnboardingFieldName,
  type OnboardingFormValues,
  parseOnboardingFormData,
  toOnboardingDebugPayload,
} from "@/features/profile/domain/profile.schemas";
import { upsertOnboardingProfile } from "@/features/profile/server/profile-service";
import {
  createErrorState,
  flattenFieldErrors,
  type FormActionState,
} from "@/lib/form-state";
import { logServerEvent } from "@/lib/observability/logger";
import { trackServerAnalyticsEvent } from "@/lib/observability/product-analytics";

export type OnboardingFormState = FormActionState<OnboardingFieldName> & {
  values: OnboardingFormValues;
};

function getOnboardingSaveFailureMessage(error: unknown) {
  if (
    process.env.NODE_ENV !== "production" &&
    (error instanceof Prisma.PrismaClientKnownRequestError ||
      error instanceof Prisma.PrismaClientValidationError)
  ) {
    return "We couldn't save your profile because the local database schema looks out of sync. Run npm run db:setup and try again.";
  }

  return "We couldn't save your profile right now. Please try again.";
}

export async function completeOnboardingAction(
  _previousState: OnboardingFormState,
  formData: FormData,
): Promise<OnboardingFormState> {
  const viewer = await requireAuthenticatedUser("/onboarding");
  const submittedValues = extractOnboardingFormValues(formData);

  logServerEvent({
    level: "info",
    event: "profile.onboarding.submit_received",
    message: "Received onboarding form submission.",
    data: {
      actorUserId: viewer.user.id,
      submittedProfile: toOnboardingDebugPayload(submittedValues),
    },
  });

  const parsed = parseOnboardingFormData(formData);

  if (!parsed.success) {
    const fieldErrors = flattenFieldErrors<OnboardingFieldName>(parsed.error);

    logServerEvent({
      level: "warn",
      event: "profile.onboarding.validation_failed",
      message: "Onboarding validation failed.",
      data: {
        actorUserId: viewer.user.id,
        submittedProfile: toOnboardingDebugPayload(submittedValues),
        fieldErrors,
      },
    });

    return {
      ...createErrorState(
        "Please fix the highlighted fields.",
        fieldErrors,
      ),
      values: submittedValues,
    };
  }

  try {
    await upsertOnboardingProfile(viewer.user.id, parsed.data);
    trackServerAnalyticsEvent({
      name: "onboarding_completed",
      category: "onboarding",
      outcome: "success",
      actorUserId: viewer.user.id,
      properties: {
        region: parsed.data.region,
        mainRole: parsed.data.mainRole,
      },
    });
    redirect("/dashboard");
  } catch (error: unknown) {
    const message = getOnboardingSaveFailureMessage(error);

    logServerEvent({
      level: "error",
      event: "profile.onboarding.save_failed",
      message: "Failed to save onboarding profile.",
      data: {
        actorUserId: viewer.user.id,
        submittedProfile: toOnboardingDebugPayload(submittedValues),
        errorCode:
          error instanceof Prisma.PrismaClientKnownRequestError
            ? error.code
            : undefined,
        errorMessage: error instanceof Error ? error.message : undefined,
        errorName: error instanceof Error ? error.name : "UnknownError",
      },
    });

    return {
      ...createErrorState(message),
      values: submittedValues,
    };
  }
}
