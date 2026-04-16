"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/features/auth/ui/submit-button";
import { shareVodReviewAction } from "@/features/vod-reviews/actions";
import { initialFormState } from "@/lib/form-state";

import { FieldError } from "./field-error";
import { FormFeedback } from "./form-feedback";

interface ShareVodReviewFormProps {
  reviewId: string;
  shareableCollaborators: Array<{
    userId: string;
    displayName: string;
  }>;
}

export function ShareVodReviewForm({
  reviewId,
  shareableCollaborators,
}: ShareVodReviewFormProps) {
  const [state, formAction] = useActionState(
    shareVodReviewAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="reviewId" value={reviewId} />

      <div className="space-y-2">
        <label
          htmlFor="review-collaboratorUserId"
          className="text-sm font-medium text-ink"
        >
          Share with teammate
        </label>
        <select
          id="review-collaboratorUserId"
          name="collaboratorUserId"
          defaultValue=""
          className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
        >
          <option value="">Choose accepted connection</option>
          {shareableCollaborators.map((collaborator) => (
            <option key={collaborator.userId} value={collaborator.userId}>
              {collaborator.displayName}
            </option>
          ))}
        </select>
        <FieldError message={state.fieldErrors?.collaboratorUserId?.[0]} />
      </div>

      <FormFeedback state={state} />

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton
          idleLabel="Share review"
          pendingLabel="Sharing review..."
          variant="secondary"
        />
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Sharing is limited to accepted teammate connections so permissions stay
          simple and intentional for MVP.
        </p>
      </div>
    </form>
  );
}
