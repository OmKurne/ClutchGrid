"use client";

import type { ChangeEvent } from "react";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import { FieldError } from "@/components/forms/field-error";
import { FormFeedback } from "@/components/forms/form-feedback";
import type { FormActionState } from "@/lib/form-state";
import { initialFormState } from "@/lib/form-state";
import { themeClasses } from "@/lib/theme";
import {
  weeklyPlanCheckInFollowThroughValues,
  weeklyPlanCheckInMetricStatusValues,
} from "@/features/weekly-plans/domain/weekly-plan.schemas";
import { weeklyPlanGoalDefinitions, type WeeklyPlanGoalKey } from "@/features/weekly-plans/domain/goal-library";
import type { StoredWeeklyPlanCheckIn } from "@/features/weekly-plans/domain/weekly-plan";

type WeeklyPlanCheckInFieldName =
  | "weeklyPlanId"
  | "followThrough"
  | "targetMetricStatus"
  | "lingeringWeaknesses"
  | "reflectionNotes";

interface WeeklyPlanCheckInFormProps {
  action: (
    previousState: FormActionState<WeeklyPlanCheckInFieldName>,
    formData: FormData,
  ) => Promise<FormActionState<WeeklyPlanCheckInFieldName>>;
  weeklyPlanId: string;
  initialCheckIn?: StoredWeeklyPlanCheckIn | null | undefined;
}

function CheckInSubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending} className={themeClasses.buttonPrimary}>
      {pending ? "Saving check-in..." : "Save end-of-week check-in"}
    </button>
  );
}

export function WeeklyPlanCheckInForm({
  action,
  weeklyPlanId,
  initialCheckIn,
}: WeeklyPlanCheckInFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);
  const [followThrough, setFollowThrough] = useState(
    initialCheckIn?.followThrough ?? "PARTIAL",
  );
  const [targetMetricStatus, setTargetMetricStatus] = useState(
    initialCheckIn?.targetMetricStatus ?? "UNSURE",
  );
  const [lingeringWeaknesses, setLingeringWeaknesses] = useState<WeeklyPlanGoalKey[]>(
    initialCheckIn?.lingeringWeaknesses ?? [],
  );
  const [reflectionNotes, setReflectionNotes] = useState(
    initialCheckIn?.reflectionNotes ?? "",
  );

  function toggleWeakness(goalKey: WeeklyPlanGoalKey) {
    setLingeringWeaknesses((currentValues) => {
      if (currentValues.includes(goalKey)) {
        return currentValues.filter((value) => value !== goalKey);
      }

      if (currentValues.length >= 3) {
        return currentValues;
      }

      return [...currentValues, goalKey];
    });
  }

  function handleReflectionNotesChange(
    event: ChangeEvent<HTMLTextAreaElement>,
  ) {
    setReflectionNotes(event.currentTarget.value);
  }

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="weeklyPlanId" value={weeklyPlanId} />

      <div className="grid gap-5 lg:grid-cols-2">
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-ink">
            Did you follow the plan?
          </legend>
          {weeklyPlanCheckInFollowThroughValues.map((value) => (
            <label
              key={value}
              className={`${themeClasses.panelSubtle} flex items-center gap-3 px-4 py-3 text-sm text-ink`}
            >
              <input
                type="radio"
                name="followThrough"
                value={value}
                checked={followThrough === value}
                onChange={() => setFollowThrough(value)}
                className="h-4 w-4 border-border/60 bg-panel text-accent focus:ring-accent"
              />
              {value === "FULL"
                ? "Yes, consistently"
                : value === "PARTIAL"
                  ? "Partially"
                  : "Not really"}
            </label>
          ))}
          <FieldError message={state.fieldErrors?.followThrough?.[0]} />
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-ink">
            Did the target metric improve?
          </legend>
          {weeklyPlanCheckInMetricStatusValues.map((value) => (
            <label
              key={value}
              className={`${themeClasses.panelSubtle} flex items-center gap-3 px-4 py-3 text-sm text-ink`}
            >
              <input
                type="radio"
                name="targetMetricStatus"
                value={value}
                checked={targetMetricStatus === value}
                onChange={() => setTargetMetricStatus(value)}
                className="h-4 w-4 border-border/60 bg-panel text-accent focus:ring-accent"
              />
              {value === "IMPROVED"
                ? "Improved"
                : value === "FLAT"
                  ? "Stayed flat"
                  : value === "DECLINED"
                    ? "Declined"
                    : "Not sure yet"}
            </label>
          ))}
          <FieldError message={state.fieldErrors?.targetMetricStatus?.[0]} />
        </fieldset>
      </div>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium text-ink">
          What still felt weak?
        </legend>
        <div className="grid gap-3 lg:grid-cols-2">
          {weeklyPlanGoalDefinitions.map((goal) => (
            <label
              key={goal.key}
              className={`${themeClasses.panelSubtle} flex items-center gap-3 px-4 py-3 text-sm text-ink`}
            >
              <input
                type="checkbox"
                name="lingeringWeaknesses"
                value={goal.key}
                checked={lingeringWeaknesses.includes(goal.key)}
                onChange={() => toggleWeakness(goal.key)}
                className="h-4 w-4 rounded border-border/60 bg-panel text-accent focus:ring-accent"
              />
              {goal.label}
            </label>
          ))}
        </div>
        <FieldError message={state.fieldErrors?.lingeringWeaknesses?.[0]} />
      </fieldset>

      <div className="space-y-2">
        <label htmlFor="reflectionNotes" className="text-sm font-medium text-ink">
          Extra reflection
        </label>
        <textarea
          id="reflectionNotes"
          name="reflectionNotes"
          rows={3}
          value={reflectionNotes}
          onChange={handleReflectionNotesChange}
          className={themeClasses.field}
          placeholder="Example: I followed the queue rules, but my retake positioning still felt rushed on defense."
        />
        <FieldError message={state.fieldErrors?.reflectionNotes?.[0]} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <CheckInSubmitButton />
        <p className="max-w-2xl text-sm leading-6 text-muted">
          This check-in closes the loop for the week and gives the next plan a
          clearer starting point than raw match history alone.
        </p>
      </div>

      <FormFeedback id="weekly-plan-checkin-feedback" state={state} />
    </form>
  );
}
