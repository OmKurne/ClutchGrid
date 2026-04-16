"use server";

import { revalidatePath } from "next/cache";

import { requireOnboardedUser } from "@/features/auth/server/session";
import {
  validateWeeklyPlanCheckInForm,
  validateWeeklyPlanFocusForm,
  generateWeeklyPlanForUser,
  saveWeeklyPlanFocusPreferences,
  submitWeeklyPlanCheckIn,
  WeeklyPlanServiceError,
} from "@/features/weekly-plans/server/weekly-plan-service";
import {
  createErrorState,
  createSuccessState,
  flattenFieldErrors,
  type FormActionState,
} from "@/lib/form-state";
import { logServerEvent } from "@/lib/observability/logger";
import { trackServerAnalyticsEvent } from "@/lib/observability/product-analytics";

type WeeklyPlanGenerateFieldName = "intent";
type WeeklyPlanFocusFieldName = "selectedGoals" | "customFocusNote";
type WeeklyPlanCheckInFieldName =
  | "weeklyPlanId"
  | "followThrough"
  | "targetMetricStatus"
  | "lingeringWeaknesses"
  | "reflectionNotes";

function revalidateWeeklyPlanRoutes() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/accounts");
  revalidatePath("/dashboard/plans");
}

export async function generateWeeklyPlanAction(
  _previousState: FormActionState<WeeklyPlanGenerateFieldName>,
  formData: FormData,
): Promise<FormActionState<WeeklyPlanGenerateFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/plans");

  if (formData.get("intent") !== "generate-weekly-plan") {
    return createErrorState("The weekly plan request could not be validated.");
  }

  try {
    const result = await generateWeeklyPlanForUser(viewer.user.id);

    logServerEvent({
      level: "info",
      event: "weekly_plan.generate.completed",
      message: "Weekly plan generation finished.",
      data: {
        actorUserId: viewer.user.id,
        reused: result.reused,
        generatedFromMatchCount: result.plan.generatedFromMatchCount,
        sourceInsightCount: result.plan.planSnapshot.sourceInsightIds.length,
        analyticsBatchGeneratedAt:
          result.plan.planSnapshot.analyticsBatchGeneratedAt,
        version: result.plan.version,
      },
    });

    trackServerAnalyticsEvent({
      name: "weekly_plan_generation_completed",
      category: "weekly_plan",
      outcome: result.reused ? "reused" : "success",
      actorUserId: viewer.user.id,
      properties: {
        generatedFromMatchCount: result.plan.generatedFromMatchCount,
        sourceInsightCount: result.plan.planSnapshot.sourceInsightIds.length,
        version: result.plan.version,
      },
    });

    revalidateWeeklyPlanRoutes();

    return createSuccessState(
      result.reused
        ? "Your current weekly plan already reflects the latest analytics batch and saved focus."
        : "A new weekly plan is ready.",
    );
  } catch (error: unknown) {
    if (error instanceof WeeklyPlanServiceError) {
      trackServerAnalyticsEvent({
        name: "weekly_plan_generation_completed",
        category: "weekly_plan",
        outcome: "error",
        actorUserId: viewer.user.id,
        properties: {
          code: error.code,
        },
      });

      return createErrorState(error.message);
    }

    logServerEvent({
      level: "error",
      event: "weekly_plan.generate.unexpected_error",
      message: "Unexpected error while generating a weekly plan.",
      data: {
        actorUserId: viewer.user.id,
        errorName: error instanceof Error ? error.name : "UnknownError",
      },
    });

    return createErrorState(
      "We couldn't generate the weekly plan because of an unexpected server error.",
    );
  }
}

export async function saveWeeklyPlanFocusAction(
  _previousState: FormActionState<WeeklyPlanFocusFieldName>,
  formData: FormData,
): Promise<FormActionState<WeeklyPlanFocusFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/plans");
  const parsed = validateWeeklyPlanFocusForm(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted focus fields.",
      flattenFieldErrors<WeeklyPlanFocusFieldName>(parsed.error),
    );
  }

  try {
    await saveWeeklyPlanFocusPreferences(viewer.user.id, parsed.data);

    trackServerAnalyticsEvent({
      name: "weekly_plan_focus_saved",
      category: "weekly_plan",
      outcome: "success",
      actorUserId: viewer.user.id,
      properties: {
        goalCount: parsed.data.selectedGoals.length,
      },
    });

    revalidateWeeklyPlanRoutes();

    return createSuccessState(
      "Your weekly improvement focus is saved and will shape the next plan.",
    );
  } catch (error: unknown) {
    logServerEvent({
      level: "error",
      event: "weekly_plan.focus.save_failed",
      message: "Failed to save weekly plan focus preferences.",
      data: {
        actorUserId: viewer.user.id,
        errorName: error instanceof Error ? error.name : "UnknownError",
      },
    });

    return createErrorState(
      "We couldn't save your weekly focus right now. Please try again.",
    );
  }
}

export async function submitWeeklyPlanCheckInAction(
  _previousState: FormActionState<WeeklyPlanCheckInFieldName>,
  formData: FormData,
): Promise<FormActionState<WeeklyPlanCheckInFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/plans");
  const parsed = validateWeeklyPlanCheckInForm(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted check-in fields.",
      flattenFieldErrors<WeeklyPlanCheckInFieldName>(parsed.error),
    );
  }

  try {
    await submitWeeklyPlanCheckIn(viewer.user.id, parsed.data);

    trackServerAnalyticsEvent({
      name: "weekly_plan_checkin_saved",
      category: "weekly_plan",
      outcome: "success",
      actorUserId: viewer.user.id,
      properties: {
        weeklyPlanId: parsed.data.weeklyPlanId,
        lingeringWeaknessCount: parsed.data.lingeringWeaknesses.length,
      },
    });

    revalidateWeeklyPlanRoutes();

    return createSuccessState(
      "Your end-of-week check-in is saved and will feed the next planning cycle.",
    );
  } catch (error: unknown) {
    if (error instanceof WeeklyPlanServiceError) {
      return createErrorState(error.message);
    }

    logServerEvent({
      level: "error",
      event: "weekly_plan.checkin.unexpected_error",
      message: "Unexpected error while saving a weekly plan check-in.",
      data: {
        actorUserId: viewer.user.id,
        errorName: error instanceof Error ? error.name : "UnknownError",
      },
    });

    return createErrorState(
      "We couldn't save the check-in right now. Please try again.",
    );
  }
}
