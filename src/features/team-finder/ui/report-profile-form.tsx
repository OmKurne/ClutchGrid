"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/features/auth/ui/submit-button";
import { reportTeamFinderProfileAction } from "@/features/team-finder/actions";
import { reportReasonOptions } from "@/features/team-finder/domain/team-finder-options";
import { initialFormState } from "@/lib/form-state";

import { FieldError } from "./field-error";
import { FormFeedback } from "./form-feedback";

export function ReportProfileForm({
  reportedUserId,
}: {
  reportedUserId: string;
}) {
  const [state, formAction] = useActionState(
    reportTeamFinderProfileAction,
    initialFormState,
  );

  return (
    <details className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
      <summary className="cursor-pointer text-sm font-semibold text-slate-700">
        Report profile
      </summary>
      <form action={formAction} className="mt-4 space-y-3">
        <input type="hidden" name="reportedUserId" value={reportedUserId} />

        <div className="space-y-2">
          <label
            htmlFor={`report-reason-${reportedUserId}`}
            className="text-sm font-medium text-ink"
          >
            Reason
          </label>
          <select
            id={`report-reason-${reportedUserId}`}
            name="reason"
            defaultValue=""
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          >
            <option value="" disabled>
              Choose a reason
            </option>
            {reportReasonOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <FieldError message={state.fieldErrors?.reason?.[0]} />
        </div>

        <div className="space-y-2">
          <label
            htmlFor={`report-details-${reportedUserId}`}
            className="text-sm font-medium text-ink"
          >
            Details
          </label>
          <textarea
            id={`report-details-${reportedUserId}`}
            name="details"
            rows={3}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
            placeholder="Optional: add concise context for moderation follow-up."
          />
          <FieldError message={state.fieldErrors?.details?.[0]} />
          <FieldError message={state.fieldErrors?.reportedUserId?.[0]} />
        </div>

        <FormFeedback state={state} />

        <SubmitButton
          idleLabel="Submit report"
          pendingLabel="Submitting report..."
        />
      </form>
    </details>
  );
}
