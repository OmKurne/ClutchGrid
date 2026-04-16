"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/features/auth/ui/submit-button";
import { sendTeamConnectionRequestAction } from "@/features/team-finder/actions";
import { initialFormState } from "@/lib/form-state";

import { FieldError } from "./field-error";
import { FormFeedback } from "./form-feedback";

export function SendConnectionRequestForm({
  recipientUserId,
}: {
  recipientUserId: string;
}) {
  const [state, formAction] = useActionState(
    sendTeamConnectionRequestAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="recipientUserId" value={recipientUserId} />
      <div className="space-y-2">
        <label
          htmlFor={`request-message-${recipientUserId}`}
          className="text-sm font-medium text-ink"
        >
          Intro note
        </label>
        <textarea
          id={`request-message-${recipientUserId}`}
          name="message"
          rows={2}
          className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          placeholder="Optional: mention your preferred block or queue goal."
        />
        <FieldError message={state.fieldErrors?.message?.[0]} />
        <FieldError message={state.fieldErrors?.recipientUserId?.[0]} />
      </div>

      <FormFeedback state={state} />

      <SubmitButton
        idleLabel="Send connection request"
        pendingLabel="Sending request..."
      />
    </form>
  );
}
