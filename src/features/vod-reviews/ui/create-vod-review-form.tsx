"use client";

import { useActionState } from "react";
import { VodReviewSourceType } from "@prisma/client";

import { SubmitButton } from "@/features/auth/ui/submit-button";
import { createVodReviewAction } from "@/features/vod-reviews/actions";
import { initialFormState } from "@/lib/form-state";

import { FieldError } from "./field-error";
import { FormFeedback } from "./form-feedback";

interface CreateVodReviewFormProps {
  initialValues: {
    title: string;
    matchId: string;
    map: string;
    sourceType: VodReviewSourceType;
    sourceUrl: string;
    durationSeconds: string;
  };
  recentMatches: Array<{
    id: string;
    label: string;
    helper: string;
  }>;
}

export function CreateVodReviewForm({
  initialValues,
  recentMatches,
}: CreateVodReviewFormProps) {
  const [state, formAction] = useActionState(
    createVodReviewAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="sourceType" value={initialValues.sourceType} />

      <div className="space-y-2">
        <label htmlFor="review-title" className="text-sm font-medium text-ink">
          Review title
        </label>
        <input
          id="review-title"
          name="title"
          defaultValue={initialValues.title}
          className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          placeholder="Example: Ascent Omen review block"
        />
        <FieldError message={state.fieldErrors?.title?.[0]} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="review-matchId" className="text-sm font-medium text-ink">
            Linked match
          </label>
          <select
            id="review-matchId"
            name="matchId"
            defaultValue={initialValues.matchId}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          >
            <option value="">Map-only review session</option>
            {recentMatches.map((match) => (
              <option key={match.id} value={match.id}>
                {match.label} • {match.helper}
              </option>
            ))}
          </select>
          <FieldError message={state.fieldErrors?.matchId?.[0]} />
        </div>

        <div className="space-y-2">
          <label htmlFor="review-map" className="text-sm font-medium text-ink">
            Map focus
          </label>
          <input
            id="review-map"
            name="map"
            defaultValue={initialValues.map}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
            placeholder="Optional if you linked a match"
          />
          <FieldError message={state.fieldErrors?.map?.[0]} />
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-2">
          <label htmlFor="review-sourceUrl" className="text-sm font-medium text-ink">
            External video link
          </label>
          <input
            id="review-sourceUrl"
            name="sourceUrl"
            defaultValue={initialValues.sourceUrl}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
            placeholder="https://..."
          />
          <p className="text-xs leading-5 text-slate-500">
            External links are supported now. The review model also reserves storage
            metadata for uploaded assets later without changing the annotation flow.
          </p>
          <FieldError message={state.fieldErrors?.sourceUrl?.[0]} />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="review-durationSeconds"
            className="text-sm font-medium text-ink"
          >
            Duration (seconds)
          </label>
          <input
            id="review-durationSeconds"
            name="durationSeconds"
            inputMode="numeric"
            defaultValue={initialValues.durationSeconds}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
            placeholder="Optional"
          />
          <FieldError message={state.fieldErrors?.durationSeconds?.[0]} />
        </div>
      </div>

      <FormFeedback state={state} />

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton
          idleLabel="Create review session"
          pendingLabel="Creating review..."
        />
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Sessions stay lightweight: create the timeline first, then refine it with
          notes and collaborators.
        </p>
      </div>
    </form>
  );
}
