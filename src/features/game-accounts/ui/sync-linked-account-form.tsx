"use client";

import { useActionState } from "react";

import type { FormActionState } from "@/lib/form-state";
import { initialFormState } from "@/lib/form-state";

import { SubmitButton } from "@/features/auth/ui/submit-button";
import { FormFeedback } from "./form-feedback";

interface SyncLinkedAccountFormProps {
  linkedAccountId: string;
  action: (
    previousState: FormActionState<"linkedAccountId" | "limit">,
    formData: FormData,
  ) => Promise<FormActionState<"linkedAccountId" | "limit">>;
  limit?: number;
}

export function SyncLinkedAccountForm({
  linkedAccountId,
  action,
  limit = 5,
}: SyncLinkedAccountFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="linkedAccountId" value={linkedAccountId} />
      <input type="hidden" name="limit" value={String(limit)} />
      <SubmitButton idleLabel="Sync now" pendingLabel="Syncing..." />
      <FormFeedback state={state} />
    </form>
  );
}
