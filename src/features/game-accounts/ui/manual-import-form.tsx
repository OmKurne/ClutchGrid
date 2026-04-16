"use client";

import { useActionState } from "react";

import { manualImportSamplePayload } from "@/features/game-accounts/domain/manual-import.schemas";
import type { FormActionState } from "@/lib/form-state";
import { initialFormState } from "@/lib/form-state";
import { themeClasses } from "@/lib/theme";

import { SubmitButton } from "@/features/auth/ui/submit-button";
import { FieldError } from "./field-error";
import { FormFeedback } from "./form-feedback";

interface ManualImportAccountOption {
  id: string;
  displayName: string;
}

interface ManualImportFormProps {
  action: (
    previousState: FormActionState<"linkedAccountId" | "payload">,
    formData: FormData,
  ) => Promise<FormActionState<"linkedAccountId" | "payload">>;
  accounts: ManualImportAccountOption[];
  defaultPayload?: string | undefined;
}

export function ManualImportForm({
  action,
  accounts,
  defaultPayload,
}: ManualImportFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);
  const linkedAccountErrorId = "manual-import-account-error";
  const payloadErrorId = "manual-import-payload-error";
  const feedbackId = "manual-import-form-feedback";

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <label
          htmlFor="manual-import-account"
          className="text-sm font-medium text-ink"
        >
          Manual import account
        </label>
        <select
          id="manual-import-account"
          name="linkedAccountId"
          aria-invalid={Boolean(state.fieldErrors?.linkedAccountId)}
          aria-describedby={
            state.fieldErrors?.linkedAccountId ? linkedAccountErrorId : undefined
          }
          className={themeClasses.field}
          defaultValue={accounts[0]?.id ?? ""}
        >
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.displayName}
            </option>
          ))}
        </select>
        <FieldError
          id={linkedAccountErrorId}
          message={state.fieldErrors?.linkedAccountId?.[0]}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="manual-import-payload" className="text-sm font-medium text-ink">
          JSON payload
        </label>
        <textarea
          id="manual-import-payload"
          name="payload"
          rows={18}
          defaultValue={defaultPayload}
          aria-invalid={Boolean(state.fieldErrors?.payload)}
          aria-describedby={state.fieldErrors?.payload ? payloadErrorId : undefined}
          className={`${themeClasses.field} font-mono`}
          placeholder={manualImportSamplePayload}
        />
        <FieldError
          id={payloadErrorId}
          message={state.fieldErrors?.payload?.[0]}
        />
      </div>

      <FormFeedback id={feedbackId} state={state} />

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton
          idleLabel="Import matches"
          pendingLabel="Importing matches..."
        />
        <p className="max-w-xl text-sm leading-6 text-slate-600">
          Imported matches keep traceable provenance through sync jobs and import
          records, so later analytics can explain exactly where each row came
          from.
        </p>
      </div>
    </form>
  );
}
