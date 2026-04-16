"use client";

import { useActionState } from "react";

import { regionOptions } from "@/features/profile/domain/profile-options";
import type { FormActionState } from "@/lib/form-state";
import { initialFormState } from "@/lib/form-state";

import { SubmitButton } from "@/features/auth/ui/submit-button";
import { FieldError } from "./field-error";
import { FormFeedback } from "./form-feedback";

interface LinkManualImportAccountFormProps {
  action: (
    previousState: FormActionState<"displayName" | "region">,
    formData: FormData,
  ) => Promise<FormActionState<"displayName" | "region">>;
}

export function LinkManualImportAccountForm({
  action,
}: LinkManualImportAccountFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="manual-displayName" className="text-sm font-medium text-ink">
          Account label
        </label>
        <input
          id="manual-displayName"
          name="displayName"
          className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          placeholder="Solo Queue Export"
        />
        <FieldError message={state.fieldErrors?.displayName?.[0]} />
      </div>

      <div className="space-y-2">
        <label htmlFor="manual-region" className="text-sm font-medium text-ink">
          Region
        </label>
        <select
          id="manual-region"
          name="region"
          className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          defaultValue=""
        >
          <option value="">No region override</option>
          {regionOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <FieldError message={state.fieldErrors?.region?.[0]} />
      </div>

      <FormFeedback state={state} />

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton
          idleLabel="Create manual account"
          pendingLabel="Creating account..."
        />
        <p className="max-w-xl text-sm leading-6 text-slate-600">
          Manual import stays first-class so match history work can continue even
          if live provider approval is still pending.
        </p>
      </div>
    </form>
  );
}
