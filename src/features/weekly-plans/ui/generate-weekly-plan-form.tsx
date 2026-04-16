"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { FormFeedback } from "@/components/forms/form-feedback";
import type { FormActionState } from "@/lib/form-state";
import { initialFormState } from "@/lib/form-state";
import { themeClasses } from "@/lib/theme";

interface GenerateWeeklyPlanFormProps {
  action: (
    previousState: FormActionState<"intent">,
    formData: FormData,
  ) => Promise<FormActionState<"intent">>;
  disabled?: boolean;
  helperText: string;
}

function GenerateButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className={themeClasses.buttonPrimary}
    >
      {pending ? "Building weekly plan..." : "Generate weekly plan"}
    </button>
  );
}

export function GenerateWeeklyPlanForm({
  action,
  disabled = false,
  helperText,
}: GenerateWeeklyPlanFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);
  const feedbackId = "weekly-plan-form-feedback";

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="intent" value="generate-weekly-plan" />
      <div className="flex flex-wrap items-center gap-3">
        <GenerateButton disabled={disabled} />
        <p className="max-w-2xl text-sm leading-6 text-muted">{helperText}</p>
      </div>
      <FormFeedback id={feedbackId} state={state} />
    </form>
  );
}
