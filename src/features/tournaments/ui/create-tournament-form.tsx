"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/features/auth/ui/submit-button";
import { createTournamentAction } from "@/features/tournaments/actions";
import {
  TOURNAMENT_SIZE_OPTIONS,
  tournamentRankOptions,
} from "@/features/tournaments/domain/constants";
import { initialFormState } from "@/lib/form-state";
import { regionOptions } from "@/features/profile/domain/profile-options";
import { themeClasses } from "@/lib/theme";

import { FieldError } from "./field-error";
import { FormFeedback } from "./form-feedback";

interface CreateTournamentFormProps {
  initialValues: {
    title: string;
    description: string;
    region: (typeof regionOptions)[number]["value"];
    scheduledAt: string;
    size: (typeof TOURNAMENT_SIZE_OPTIONS)[number]["value"];
    minimumEligibleRank: string;
    maximumEligibleRank: string;
  };
}

export function CreateTournamentForm({
  initialValues,
}: CreateTournamentFormProps) {
  const [state, formAction] = useActionState(
    createTournamentAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="space-y-6">
      <div className="space-y-2">
        <label htmlFor="tournament-title" className="text-sm font-medium text-ink">
          Tournament title
        </label>
        <input
          id="tournament-title"
          name="title"
          defaultValue={initialValues.title}
          className={themeClasses.field}
          placeholder="Example: AP Ranked Cup"
        />
        <FieldError message={state.fieldErrors?.title?.[0]} />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="tournament-description"
          className="text-sm font-medium text-ink"
        >
          Description
        </label>
        <textarea
          id="tournament-description"
          name="description"
          rows={4}
          defaultValue={initialValues.description}
          className={themeClasses.field}
          placeholder="Keep the setup lightweight: format, vibe, and any organizer note."
        />
        <FieldError message={state.fieldErrors?.description?.[0]} />
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <div className="space-y-2">
          <label htmlFor="tournament-region" className="text-sm font-medium text-ink">
            Region
          </label>
          <select
            id="tournament-region"
            name="region"
            defaultValue={initialValues.region}
            className={themeClasses.field}
          >
            {regionOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <FieldError message={state.fieldErrors?.region?.[0]} />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="tournament-scheduledAt"
            className="text-sm font-medium text-ink"
          >
            Start time
          </label>
          <input
            id="tournament-scheduledAt"
            type="datetime-local"
            name="scheduledAt"
            defaultValue={initialValues.scheduledAt}
            className={themeClasses.field}
          />
          <FieldError message={state.fieldErrors?.scheduledAt?.[0]} />
        </div>

        <div className="space-y-2">
          <label htmlFor="tournament-size" className="text-sm font-medium text-ink">
            Bracket size
          </label>
          <select
            id="tournament-size"
            name="size"
            defaultValue={initialValues.size}
            className={themeClasses.field}
          >
            {TOURNAMENT_SIZE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <FieldError message={state.fieldErrors?.size?.[0]} />
        </div>
      </div>

      <div className="space-y-4 rounded-[1.5rem] border border-border/55 bg-panel-muted/72 px-4 py-4">
        <div>
          <p className="text-sm font-semibold text-ink">Rank eligibility</p>
          <p className="mt-1 text-sm leading-6 text-muted">
            Keep tournaments fair with a banded rank window. Leave both fields open
            if the event accepts all ranks.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="tournament-minimumEligibleRank"
              className="text-sm font-medium text-ink"
            >
              Minimum eligible rank
            </label>
            <select
              id="tournament-minimumEligibleRank"
              name="minimumEligibleRank"
              defaultValue={initialValues.minimumEligibleRank}
              className={themeClasses.field}
            >
              <option value="">No minimum rank</option>
              {tournamentRankOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <FieldError message={state.fieldErrors?.minimumEligibleRank?.[0]} />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="tournament-maximumEligibleRank"
              className="text-sm font-medium text-ink"
            >
              Maximum eligible rank
            </label>
            <select
              id="tournament-maximumEligibleRank"
              name="maximumEligibleRank"
              defaultValue={initialValues.maximumEligibleRank}
              className={themeClasses.field}
            >
              <option value="">No maximum rank</option>
              {tournamentRankOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <FieldError message={state.fieldErrors?.maximumEligibleRank?.[0]} />
          </div>
        </div>
      </div>

      <FormFeedback state={state} />

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton
          idleLabel="Create tournament"
          pendingLabel="Creating tournament..."
        />
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          The MVP opens registration immediately and keeps the organizer flow light:
          create, register entrants, generate bracket, and review results.
        </p>
      </div>
    </form>
  );
}
