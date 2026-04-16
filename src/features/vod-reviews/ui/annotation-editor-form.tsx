"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/features/auth/ui/submit-button";
import { saveVodAnnotationAction } from "@/features/vod-reviews/actions";
import { vodReviewTagOptions } from "@/features/vod-reviews/domain/constants";
import { initialFormState } from "@/lib/form-state";

import { FieldError } from "./field-error";
import { FormFeedback } from "./form-feedback";

interface AnnotationEditorFormProps {
  initialValues: {
    reviewId: string;
    annotationId: string;
    timestamp: string;
    tag: (typeof vodReviewTagOptions)[number]["value"];
    note: string;
  };
  submitLabel: string;
  pendingLabel: string;
}

export function AnnotationEditorForm({
  initialValues,
  submitLabel,
  pendingLabel,
}: AnnotationEditorFormProps) {
  const [state, formAction] = useActionState(
    saveVodAnnotationAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="reviewId" value={initialValues.reviewId} />
      <input
        type="hidden"
        name="annotationId"
        value={initialValues.annotationId}
      />

      <div className="grid gap-4 sm:grid-cols-[0.7fr_1fr]">
        <div className="space-y-2">
          <label className="text-sm font-medium text-ink" htmlFor={`${initialValues.reviewId}-${initialValues.annotationId || "new"}-timestamp`}>
            Timestamp
          </label>
          <input
            id={`${initialValues.reviewId}-${initialValues.annotationId || "new"}-timestamp`}
            name="timestamp"
            defaultValue={initialValues.timestamp}
            placeholder="1:24"
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          />
          <FieldError message={state.fieldErrors?.timestamp?.[0]} />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-ink" htmlFor={`${initialValues.reviewId}-${initialValues.annotationId || "new"}-tag`}>
            Mistake tag
          </label>
          <select
            id={`${initialValues.reviewId}-${initialValues.annotationId || "new"}-tag`}
            name="tag"
            defaultValue={initialValues.tag}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          >
            {vodReviewTagOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <FieldError message={state.fieldErrors?.tag?.[0]} />
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-ink" htmlFor={`${initialValues.reviewId}-${initialValues.annotationId || "new"}-note`}>
          Note
        </label>
        <textarea
          id={`${initialValues.reviewId}-${initialValues.annotationId || "new"}-note`}
          name="note"
          rows={4}
          defaultValue={initialValues.note}
          placeholder="Describe what happened, why it matters, and what to try next time."
          className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
        />
        <FieldError message={state.fieldErrors?.note?.[0]} />
      </div>

      <FormFeedback state={state} />

      <SubmitButton idleLabel={submitLabel} pendingLabel={pendingLabel} />
    </form>
  );
}
