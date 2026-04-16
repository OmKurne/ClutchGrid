"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { updateTeamConnectionRequestStatusAction } from "@/features/team-finder/actions";
import { initialFormState } from "@/lib/form-state";

import { FormFeedback } from "./form-feedback";

function RequestActionButtons({
  direction,
}: {
  direction: "incoming" | "outgoing";
}) {
  const { pending } = useFormStatus();

  if (direction === "outgoing") {
    return (
      <button
        type="submit"
        name="intent"
        value="withdraw"
        disabled={pending}
        className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {pending ? "Updating..." : "Withdraw request"}
      </button>
    );
  }

  return (
    <div className="flex flex-wrap gap-3">
      <button
        type="submit"
        name="intent"
        value="accept"
        disabled={pending}
        className="inline-flex items-center justify-center rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {pending ? "Updating..." : "Accept"}
      </button>
      <button
        type="submit"
        name="intent"
        value="decline"
        disabled={pending}
        className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-70"
      >
        Decline
      </button>
    </div>
  );
}

export function RequestActionForm({
  requestId,
  direction,
}: {
  requestId: string;
  direction: "incoming" | "outgoing";
}) {
  const [state, formAction] = useActionState(
    updateTeamConnectionRequestStatusAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="requestId" value={requestId} />
      <RequestActionButtons direction={direction} />
      <FormFeedback state={state} />
    </form>
  );
}
