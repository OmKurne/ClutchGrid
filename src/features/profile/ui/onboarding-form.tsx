"use client";

import type { ChangeEvent, FormEvent } from "react";
import { useActionState, useEffect, useState } from "react";

import { FieldError } from "@/components/forms/field-error";
import { FormFeedback } from "@/components/forms/form-feedback";
import type { FormActionState } from "@/lib/form-state";
import { initialFormState } from "@/lib/form-state";
import { themeClasses } from "@/lib/theme";
import { SubmitButton } from "@/features/auth/ui/submit-button";

import {
  createOnboardingFormValues,
  extractOnboardingFormValues,
  type OnboardingFieldName,
  type OnboardingFormValues,
  type OnboardingFormValuesInput,
  toOnboardingDebugPayload,
} from "../domain/profile.schemas";
import {
  agentOptions,
  languageOptions,
  rankBandOptions,
  regionOptions,
  roleOptions,
  weeklyGoalOptions,
} from "../domain/profile-options";

interface OnboardingFormProps {
  action: (
    previousState: OnboardingFormState,
    formData: FormData,
  ) => Promise<OnboardingFormState>;
  initialValues?: OnboardingFormValuesInput | undefined;
}

type OnboardingFormState = FormActionState<OnboardingFieldName> & {
  values: OnboardingFormValues;
};

function getFieldErrorId(fieldName: string) {
  return `onboarding-${fieldName}-error`;
}

type MultiValueFieldName = "preferredAgents" | "languages" | "weeklyGoals";
type SingleValueFieldName = Exclude<OnboardingFieldName, MultiValueFieldName>;

function createInitialOnboardingFormState(
  initialValues?: OnboardingFormValuesInput,
): OnboardingFormState {
  return {
    ...initialFormState,
    values: createOnboardingFormValues(initialValues),
  };
}

function toggleMultiSelectValue(
  currentValues: string[],
  nextValue: string,
  isChecked: boolean,
) {
  if (isChecked) {
    if (currentValues.includes(nextValue)) {
      return currentValues;
    }

    return [...currentValues, nextValue];
  }

  return currentValues.filter((value) => value !== nextValue);
}

function logOnboardingClientEvent(
  level: "info" | "warn",
  event: string,
  data: Record<string, unknown>,
) {
  if (process.env.NODE_ENV === "production") {
    return;
  }

  if (level === "warn") {
    console.warn(event, data);
    return;
  }

  console.info(event, data);
}

export function OnboardingForm({
  action,
  initialValues,
}: OnboardingFormProps) {
  const initialState = createInitialOnboardingFormState(initialValues);
  const [state, formAction] = useActionState(action, initialState);
  const [values, setValues] = useState<OnboardingFormValues>(initialState.values);
  const feedbackId = "onboarding-form-feedback";

  useEffect(() => {
    if (state.status !== "error") {
      return;
    }

    setValues(state.values);
    logOnboardingClientEvent("warn", "[onboarding] validation_or_save_failed", {
      fieldErrors: state.fieldErrors,
      submittedProfile: toOnboardingDebugPayload(state.values),
    });
  }, [state.fieldErrors, state.status, state.values]);

  function handleSingleValueChange(fieldName: SingleValueFieldName) {
    return function handleFieldChange(
      event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    ) {
      const nextValue = event.currentTarget.value;

      setValues((currentValues) => ({
        ...currentValues,
        [fieldName]: nextValue,
      }));
    };
  }

  function handleMultiValueChange(
    fieldName: MultiValueFieldName,
    option: string,
  ) {
    return function handleCheckboxChange(
      event: ChangeEvent<HTMLInputElement>,
    ) {
      const isChecked = event.currentTarget.checked;

      setValues((currentValues) => ({
        ...currentValues,
        [fieldName]: toggleMultiSelectValue(
          currentValues[fieldName],
          option,
          isChecked,
        ),
      }));
    };
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const submittedValues = extractOnboardingFormValues(
      new FormData(event.currentTarget),
    );

    logOnboardingClientEvent("info", "[onboarding] submit", {
      submittedProfile: toOnboardingDebugPayload(submittedValues),
    });
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} className="space-y-8">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <label htmlFor="displayName" className="text-sm font-medium text-ink">
            Display name
          </label>
          <input
            id="displayName"
            name="displayName"
            value={values.displayName}
            onChange={handleSingleValueChange("displayName")}
            aria-invalid={Boolean(state.fieldErrors?.displayName)}
            aria-describedby={
              state.fieldErrors?.displayName
                ? getFieldErrorId("displayName")
                : undefined
            }
            className={themeClasses.field}
            placeholder="How should your squad know you?"
          />
          <FieldError
            id={getFieldErrorId("displayName")}
            message={state.fieldErrors?.displayName?.[0]}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="region" className="text-sm font-medium text-ink">
            Region
          </label>
          <select
            id="region"
            name="region"
            value={values.region}
            onChange={handleSingleValueChange("region")}
            aria-invalid={Boolean(state.fieldErrors?.region)}
            aria-describedby={
              state.fieldErrors?.region ? getFieldErrorId("region") : undefined
            }
            className={themeClasses.field}
          >
            <option value="">Select a region</option>
            {regionOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <FieldError
            id={getFieldErrorId("region")}
            message={state.fieldErrors?.region?.[0]}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="rankBand" className="text-sm font-medium text-ink">
            Rank band
          </label>
          <select
            id="rankBand"
            name="rankBand"
            value={values.rankBand}
            onChange={handleSingleValueChange("rankBand")}
            aria-invalid={Boolean(state.fieldErrors?.rankBand)}
            aria-describedby={
              state.fieldErrors?.rankBand
                ? getFieldErrorId("rankBand")
                : undefined
            }
            className={themeClasses.field}
          >
            <option value="">Select your rank</option>
            {rankBandOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <FieldError
            id={getFieldErrorId("rankBand")}
            message={state.fieldErrors?.rankBand?.[0]}
          />
        </div>

        <div className="space-y-2 md:col-span-2">
          <label htmlFor="mainRole" className="text-sm font-medium text-ink">
            Main role
          </label>
          <select
            id="mainRole"
            name="mainRole"
            value={values.mainRole}
            onChange={handleSingleValueChange("mainRole")}
            aria-invalid={Boolean(state.fieldErrors?.mainRole)}
            aria-describedby={
              state.fieldErrors?.mainRole
                ? getFieldErrorId("mainRole")
                : undefined
            }
            className={themeClasses.field}
          >
            <option value="">Select your role</option>
            {roleOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <FieldError
            id={getFieldErrorId("mainRole")}
            message={state.fieldErrors?.mainRole?.[0]}
          />
        </div>
      </div>

      <fieldset
        className="space-y-3"
        aria-describedby={
          state.fieldErrors?.preferredAgents
            ? getFieldErrorId("preferredAgents")
            : undefined
        }
      >
        <legend className="text-sm font-medium text-ink">
          Comfort agents
        </legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {agentOptions.map((agent) => (
            <label
              key={agent}
              className="theme-panel-subtle flex items-center gap-3 px-4 py-3 text-sm text-ink"
            >
              <input
                type="checkbox"
                name="preferredAgents"
                value={agent}
                checked={values.preferredAgents.includes(agent)}
                onChange={handleMultiValueChange("preferredAgents", agent)}
                aria-invalid={Boolean(state.fieldErrors?.preferredAgents)}
                className="h-4 w-4 rounded border-border/60 bg-panel text-accent focus:ring-accent"
              />
              {agent}
            </label>
          ))}
        </div>
        <FieldError
          id={getFieldErrorId("preferredAgents")}
          message={state.fieldErrors?.preferredAgents?.[0]}
        />
      </fieldset>

      <fieldset
        className="space-y-3"
        aria-describedby={
          state.fieldErrors?.languages
            ? getFieldErrorId("languages")
            : undefined
        }
      >
        <legend className="text-sm font-medium text-ink">Languages</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {languageOptions.map((language) => (
            <label
              key={language}
              className="theme-panel-subtle flex items-center gap-3 px-4 py-3 text-sm text-ink"
            >
              <input
                type="checkbox"
                name="languages"
                value={language}
                checked={values.languages.includes(language)}
                onChange={handleMultiValueChange("languages", language)}
                aria-invalid={Boolean(state.fieldErrors?.languages)}
                className="h-4 w-4 rounded border-border/60 bg-panel text-accent focus:ring-accent"
              />
              {language}
            </label>
          ))}
        </div>
        <FieldError
          id={getFieldErrorId("languages")}
          message={state.fieldErrors?.languages?.[0]}
        />
      </fieldset>

      <fieldset
        className="space-y-3"
        aria-describedby={
          state.fieldErrors?.weeklyGoals
            ? getFieldErrorId("weeklyGoals")
            : undefined
        }
      >
        <legend className="text-sm font-medium text-ink">Weekly goals</legend>
        <div className="grid gap-3 lg:grid-cols-2">
          {weeklyGoalOptions.map((goal) => (
            <label
              key={goal}
              className="theme-panel-subtle flex items-center gap-3 px-4 py-3 text-sm text-ink"
            >
              <input
                type="checkbox"
                name="weeklyGoals"
                value={goal}
                checked={values.weeklyGoals.includes(goal)}
                onChange={handleMultiValueChange("weeklyGoals", goal)}
                aria-invalid={Boolean(state.fieldErrors?.weeklyGoals)}
                className="h-4 w-4 rounded border-border/60 bg-panel text-accent focus:ring-accent"
              />
              {goal}
            </label>
          ))}
        </div>
        <FieldError
          id={getFieldErrorId("weeklyGoals")}
          message={state.fieldErrors?.weeklyGoals?.[0]}
        />
      </fieldset>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="playStyleNotes" className="text-sm font-medium text-ink">
            Playstyle notes
          </label>
          <textarea
            id="playStyleNotes"
            name="playStyleNotes"
            rows={4}
            value={values.playStyleNotes}
            onChange={handleSingleValueChange("playStyleNotes")}
            aria-invalid={Boolean(state.fieldErrors?.playStyleNotes)}
            aria-describedby={
              state.fieldErrors?.playStyleNotes
                ? getFieldErrorId("playStyleNotes")
                : undefined
            }
            className={themeClasses.field}
            placeholder="Example: disciplined defaults, prefers mid-round calling, avoids ego peeks."
          />
          <FieldError
            id={getFieldErrorId("playStyleNotes")}
            message={state.fieldErrors?.playStyleNotes?.[0]}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="scheduleSummary" className="text-sm font-medium text-ink">
            Weekly schedule
          </label>
          <textarea
            id="scheduleSummary"
            name="scheduleSummary"
            rows={4}
            value={values.scheduleSummary}
            onChange={handleSingleValueChange("scheduleSummary")}
            aria-invalid={Boolean(state.fieldErrors?.scheduleSummary)}
            aria-describedby={
              state.fieldErrors?.scheduleSummary
                ? getFieldErrorId("scheduleSummary")
                : undefined
            }
            className={themeClasses.field}
            placeholder="Example: Tue/Thu 8-10 PM IST, weekends open for VOD review."
          />
          <FieldError
            id={getFieldErrorId("scheduleSummary")}
            message={state.fieldErrors?.scheduleSummary?.[0]}
          />
        </div>
      </div>

      <FormFeedback id={feedbackId} state={state} />

      <div className="flex flex-wrap gap-3">
        <SubmitButton
          idleLabel="Complete onboarding"
          pendingLabel="Saving profile..."
        />
        <p className="max-w-xl text-sm leading-6 text-muted">
          This profile powers your future Clutchgrid insights, team-fit scoring,
          and weekly plans. You can refine it later as your playstyle evolves.
        </p>
      </div>
    </form>
  );
}
