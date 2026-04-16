"use client";

import type { ChangeEvent } from "react";
import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";

import { FieldError } from "@/components/forms/field-error";
import { FormFeedback } from "@/components/forms/form-feedback";
import type { FormActionState } from "@/lib/form-state";
import { initialFormState } from "@/lib/form-state";
import { themeClasses } from "@/lib/theme";
import { weeklyPlanGoalDefinitions, type WeeklyPlanGoalKey } from "@/features/weekly-plans/domain/goal-library";

type WeeklyPlanFocusFieldName = "selectedGoals" | "customFocusNote";

interface WeeklyPlanFocusFormProps {
  action: (
    previousState: FormActionState<WeeklyPlanFocusFieldName>,
    formData: FormData,
  ) => Promise<FormActionState<WeeklyPlanFocusFieldName>>;
  initialGoals: WeeklyPlanGoalKey[];
  initialCustomFocusNote?: string | null | undefined;
  disabled?: boolean;
}

function GoalSaveButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className={themeClasses.buttonPrimary}
    >
      {pending ? "Saving focus..." : "Save weekly focus"}
    </button>
  );
}

function getFieldErrorId(fieldName: WeeklyPlanFocusFieldName) {
  return `weekly-plan-focus-${fieldName}-error`;
}

export function WeeklyPlanFocusForm({
  action,
  initialGoals,
  initialCustomFocusNote,
  disabled = false,
}: WeeklyPlanFocusFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);
  const [selectedGoals, setSelectedGoals] = useState<WeeklyPlanGoalKey[]>(
    initialGoals,
  );
  const [customFocusNote, setCustomFocusNote] = useState(
    initialCustomFocusNote ?? "",
  );

  useEffect(() => {
    if (state.status !== "success") {
      return;
    }

    setSelectedGoals((currentGoals) => [...currentGoals]);
  }, [state.status]);

  function toggleGoal(goalKey: WeeklyPlanGoalKey) {
    setSelectedGoals((currentGoals) => {
      if (currentGoals.includes(goalKey)) {
        return currentGoals.filter((currentGoal) => currentGoal !== goalKey);
      }

      if (currentGoals.length >= 3) {
        return currentGoals;
      }

      return [...currentGoals, goalKey];
    });
  }

  function handleCustomFocusNoteChange(
    event: ChangeEvent<HTMLTextAreaElement>,
  ) {
    setCustomFocusNote(event.currentTarget.value);
  }

  return (
    <form action={formAction} className="space-y-5">
      <div className="grid gap-3 lg:grid-cols-2">
        {weeklyPlanGoalDefinitions.map((goal) => {
          const checked = selectedGoals.includes(goal.key);

          return (
            <label
              key={goal.key}
              className={`${themeClasses.panelSubtle} flex cursor-pointer items-start gap-3 px-4 py-4 transition ${checked ? "border-accent/60 shadow-glow" : ""}`}
            >
              <input
                type="checkbox"
                name="selectedGoals"
                value={goal.key}
                checked={checked}
                onChange={() => toggleGoal(goal.key)}
                aria-invalid={Boolean(state.fieldErrors?.selectedGoals)}
                className="mt-1 h-4 w-4 rounded border-border/60 bg-panel text-accent focus:ring-accent"
              />
              <span className="space-y-1">
                <span className="block font-medium text-ink">{goal.label}</span>
                <span className="block text-sm leading-6 text-muted">
                  {goal.description}
                </span>
              </span>
            </label>
          );
        })}
      </div>

      <FieldError
        id={getFieldErrorId("selectedGoals")}
        message={state.fieldErrors?.selectedGoals?.[0]}
      />

      <div className="space-y-2">
        <label htmlFor="customFocusNote" className="text-sm font-medium text-ink">
          Optional custom note
        </label>
        <textarea
          id="customFocusNote"
          name="customFocusNote"
          rows={3}
          value={customFocusNote}
          onChange={handleCustomFocusNoteChange}
          aria-invalid={Boolean(state.fieldErrors?.customFocusNote)}
          aria-describedby={
            state.fieldErrors?.customFocusNote
              ? getFieldErrorId("customFocusNote")
              : undefined
          }
          className={themeClasses.field}
          placeholder="Example: I want my next plan to keep me calmer on defense and stop rushed retakes."
        />
        <FieldError
          id={getFieldErrorId("customFocusNote")}
          message={state.fieldErrors?.customFocusNote?.[0]}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <GoalSaveButton disabled={disabled} />
        <p className="max-w-2xl text-sm leading-6 text-muted">
          Save one to three focus lanes. Clutchgrid will keep these goals attached
          to future weekly plans and compare them against what your match sample is
          actually showing.
        </p>
      </div>

      <FormFeedback id="weekly-plan-focus-feedback" state={state} />
    </form>
  );
}
