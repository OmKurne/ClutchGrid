"use client";

import { useActionState } from "react";

import { regionOptions } from "@/features/profile/domain/profile-options";
import type { FormActionState } from "@/lib/form-state";
import { initialFormState } from "@/lib/form-state";

import { SubmitButton } from "@/features/auth/ui/submit-button";
import { FieldError } from "./field-error";
import { FormFeedback } from "./form-feedback";

interface LinkMockRiotAccountFormProps {
  action: (
    previousState: FormActionState<"gameName" | "tagLine" | "region">,
    formData: FormData,
  ) => Promise<FormActionState<"gameName" | "tagLine" | "region">>;
}

export function LinkMockRiotAccountForm({
  action,
}: LinkMockRiotAccountFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="mock-gameName" className="text-sm font-medium text-ink">
            Game name
          </label>
          <input
            id="mock-gameName"
            name="gameName"
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
            placeholder="DemoController"
          />
          <FieldError message={state.fieldErrors?.gameName?.[0]} />
        </div>

        <div className="space-y-2">
          <label htmlFor="mock-tagLine" className="text-sm font-medium text-ink">
            Tag line
          </label>
          <input
            id="mock-tagLine"
            name="tagLine"
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm uppercase text-ink outline-none transition focus:border-ink"
            placeholder="DEV"
          />
          <FieldError message={state.fieldErrors?.tagLine?.[0]} />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="mock-region" className="text-sm font-medium text-ink">
          Region
        </label>
        <select
          id="mock-region"
          name="region"
          className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          defaultValue="AP"
        >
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
          idleLabel="Link mock account"
          pendingLabel="Linking account..."
        />
        <p className="max-w-xl text-sm leading-6 text-slate-600">
          This stores a development-only encrypted credential so we can test the
          import boundary without pretending a live Riot integration exists.
        </p>
      </div>
    </form>
  );
}
