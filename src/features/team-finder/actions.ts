"use server";

import { revalidatePath } from "next/cache";

import { requireOnboardedUser } from "@/features/auth/server/session";
import {
  parseTeamConnectionRequestActionFormData,
  parseTeamConnectionRequestFormData,
  parseTeamFinderProfileFormData,
  parseTeamFinderReportFormData,
} from "@/features/team-finder/domain/team-finder.schemas";
import {
  reportTeamFinderProfile,
  sendTeamConnectionRequest,
  TeamFinderServiceError,
  updateTeamConnectionRequestStatus,
  upsertTeamFinderProfileForUser,
} from "@/features/team-finder/server/team-finder-service";
import {
  createErrorState,
  createSuccessState,
  flattenFieldErrors,
  type FormActionState,
} from "@/lib/form-state";

type TeamFinderProfileFieldName =
  | "displayName"
  | "region"
  | "rankBand"
  | "mainRole"
  | "preferredRoles"
  | "preferredAgents"
  | "languages"
  | "scheduleSummary"
  | "availability"
  | "commsStyle"
  | "visibility"
  | "bio";

type TeamFinderConnectionFieldName = "recipientUserId" | "message";
type TeamFinderRequestActionFieldName = "requestId" | "intent";
type TeamFinderReportFieldName = "reportedUserId" | "reason" | "details";

function refreshTeamFinderRoutes() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/team-finder");
}

function getRequestActionSuccessMessage(intent: "accept" | "decline" | "withdraw") {
  if (intent === "accept") {
    return "Connection request accepted. You can now coordinate contact details manually.";
  }

  if (intent === "decline") {
    return "Connection request declined.";
  }

  return "Connection request withdrawn.";
}

export async function upsertTeamFinderProfileAction(
  _previousState: FormActionState<TeamFinderProfileFieldName>,
  formData: FormData,
): Promise<FormActionState<TeamFinderProfileFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/team-finder");
  const parsed = parseTeamFinderProfileFormData(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<TeamFinderProfileFieldName>(parsed.error),
    );
  }

  try {
    await upsertTeamFinderProfileForUser(viewer.user.id, parsed.data);
    refreshTeamFinderRoutes();

    return createSuccessState(
      "Team-finder profile saved. Your dashboard baseline and discovery profile are now aligned.",
    );
  } catch (error: unknown) {
    if (error instanceof TeamFinderServiceError) {
      return createErrorState(error.message);
    }

    throw error;
  }
}

export async function sendTeamConnectionRequestAction(
  _previousState: FormActionState<TeamFinderConnectionFieldName>,
  formData: FormData,
): Promise<FormActionState<TeamFinderConnectionFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/team-finder");
  const parsed = parseTeamConnectionRequestFormData(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<TeamFinderConnectionFieldName>(parsed.error),
    );
  }

  try {
    await sendTeamConnectionRequest(viewer.user.id, parsed.data);
    refreshTeamFinderRoutes();

    return createSuccessState("Connection request sent.");
  } catch (error: unknown) {
    if (error instanceof TeamFinderServiceError) {
      return createErrorState(error.message);
    }

    throw error;
  }
}

export async function updateTeamConnectionRequestStatusAction(
  _previousState: FormActionState<TeamFinderRequestActionFieldName>,
  formData: FormData,
): Promise<FormActionState<TeamFinderRequestActionFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/team-finder");
  const parsed = parseTeamConnectionRequestActionFormData(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<TeamFinderRequestActionFieldName>(parsed.error),
    );
  }

  try {
    await updateTeamConnectionRequestStatus(viewer.user.id, parsed.data);
    refreshTeamFinderRoutes();

    return createSuccessState(getRequestActionSuccessMessage(parsed.data.intent));
  } catch (error: unknown) {
    if (error instanceof TeamFinderServiceError) {
      return createErrorState(error.message);
    }

    throw error;
  }
}

export async function reportTeamFinderProfileAction(
  _previousState: FormActionState<TeamFinderReportFieldName>,
  formData: FormData,
): Promise<FormActionState<TeamFinderReportFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/team-finder");
  const parsed = parseTeamFinderReportFormData(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<TeamFinderReportFieldName>(parsed.error),
    );
  }

  try {
    await reportTeamFinderProfile(viewer.user.id, parsed.data);
    refreshTeamFinderRoutes();

    return createSuccessState(
      "Report submitted. The profile is now flagged in the moderation queue for follow-up.",
    );
  } catch (error: unknown) {
    if (error instanceof TeamFinderServiceError) {
      return createErrorState(error.message);
    }

    throw error;
  }
}
