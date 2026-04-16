"use server";

import { revalidatePath } from "next/cache";

import { requireOnboardedUser } from "@/features/auth/server/session";
import {
  parseCreateVodReviewFormData,
  parseSaveVodAnnotationFormData,
  parseShareVodReviewFormData,
} from "@/features/vod-reviews/domain/review.schemas";
import {
  createVodReviewForUser,
  saveVodAnnotationForUser,
  shareVodReviewWithCollaborator,
  VodReviewServiceError,
} from "@/features/vod-reviews/server/vod-review-service";
import {
  createErrorState,
  createSuccessState,
  flattenFieldErrors,
  type FormActionState,
} from "@/lib/form-state";

type CreateVodReviewFieldName =
  | "title"
  | "matchId"
  | "map"
  | "sourceType"
  | "sourceUrl"
  | "durationSeconds";
type SaveVodAnnotationFieldName =
  | "reviewId"
  | "annotationId"
  | "timestamp"
  | "tag"
  | "note";
type ShareVodReviewFieldName = "reviewId" | "collaboratorUserId";

function refreshVodReviewRoutes(reviewId?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/reviews");

  if (reviewId) {
    revalidatePath(`/dashboard/reviews/${reviewId}`);
  }
}

export async function createVodReviewAction(
  _previousState: FormActionState<CreateVodReviewFieldName>,
  formData: FormData,
): Promise<FormActionState<CreateVodReviewFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/reviews");
  const parsed = parseCreateVodReviewFormData(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<CreateVodReviewFieldName>(parsed.error),
    );
  }

  try {
    const review = await createVodReviewForUser(viewer.user.id, parsed.data);
    refreshVodReviewRoutes(review.id);

    return createSuccessState(`Review session created: ${review.title}.`);
  } catch (error: unknown) {
    if (error instanceof VodReviewServiceError) {
      return createErrorState(error.message);
    }

    throw error;
  }
}

export async function saveVodAnnotationAction(
  _previousState: FormActionState<SaveVodAnnotationFieldName>,
  formData: FormData,
): Promise<FormActionState<SaveVodAnnotationFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/reviews");
  const parsed = parseSaveVodAnnotationFormData(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<SaveVodAnnotationFieldName>(parsed.error),
    );
  }

  try {
    await saveVodAnnotationForUser(viewer.user.id, parsed.data);
    refreshVodReviewRoutes(parsed.data.reviewId);

    return createSuccessState(
      parsed.data.annotationId
        ? "Annotation updated."
        : "Annotation added to the timeline.",
    );
  } catch (error: unknown) {
    if (error instanceof VodReviewServiceError) {
      return createErrorState(error.message);
    }

    throw error;
  }
}

export async function shareVodReviewAction(
  _previousState: FormActionState<ShareVodReviewFieldName>,
  formData: FormData,
): Promise<FormActionState<ShareVodReviewFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/reviews");
  const parsed = parseShareVodReviewFormData(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<ShareVodReviewFieldName>(parsed.error),
    );
  }

  try {
    await shareVodReviewWithCollaborator(viewer.user.id, parsed.data);
    refreshVodReviewRoutes(parsed.data.reviewId);

    return createSuccessState("Review session shared with teammate.");
  } catch (error: unknown) {
    if (error instanceof VodReviewServiceError) {
      return createErrorState(error.message);
    }

    throw error;
  }
}
