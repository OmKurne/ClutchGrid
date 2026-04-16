"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/features/auth/ui/submit-button";
import {
  reportTournamentMatchOutcomeAction,
  reviewTournamentMatchOutcomeAction,
} from "@/features/tournaments/actions";
import { initialFormState } from "@/lib/form-state";
import { themeClasses } from "@/lib/theme";

import { FieldError } from "./field-error";
import { FormFeedback } from "./form-feedback";

interface MatchOutcomeFormProps {
  mode: "report" | "review";
  tournamentId: string;
  matchId: string;
  winnerOptions: Array<{
    value: string;
    label: string;
  }>;
  initialValues: {
    winnerTeamId: string;
    teamAScore: string;
    teamBScore: string;
    reportNote: string;
  };
}

export function MatchOutcomeForm({
  mode,
  tournamentId,
  matchId,
  winnerOptions,
  initialValues,
}: MatchOutcomeFormProps) {
  const action =
    mode === "report"
      ? reportTournamentMatchOutcomeAction
      : reviewTournamentMatchOutcomeAction;
  const [state, formAction] = useActionState(action, initialFormState);
  const buttonLabel =
    mode === "report" ? "Report result" : "Confirm / correct result";
  const pendingLabel =
    mode === "report" ? "Submitting report..." : "Saving correction...";

  return (
    <form action={formAction} className="space-y-4 rounded-[1.5rem] border border-border/55 bg-panel-muted/74 p-4">
      <input type="hidden" name="tournamentId" value={tournamentId} />
      <input type="hidden" name="matchId" value={matchId} />

      <div className="space-y-2">
        <label className="text-sm font-medium text-ink" htmlFor={`${matchId}-winner`}>
          Winner
        </label>
        <select
          id={`${matchId}-winner`}
          name="winnerTeamId"
          defaultValue={initialValues.winnerTeamId}
          className={themeClasses.field}
        >
          <option value="">Choose winner</option>
          {winnerOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <FieldError message={state.fieldErrors?.winnerTeamId?.[0]} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label
            htmlFor={`${matchId}-teamAScore`}
            className="text-sm font-medium text-ink"
          >
            Team A score
          </label>
          <input
            id={`${matchId}-teamAScore`}
            name="teamAScore"
            inputMode="numeric"
            defaultValue={initialValues.teamAScore}
            className={themeClasses.field}
            placeholder="13"
          />
        </div>
        <div className="space-y-2">
          <label
            htmlFor={`${matchId}-teamBScore`}
            className="text-sm font-medium text-ink"
          >
            Team B score
          </label>
          <input
            id={`${matchId}-teamBScore`}
            name="teamBScore"
            inputMode="numeric"
            defaultValue={initialValues.teamBScore}
            className={themeClasses.field}
            placeholder="10"
          />
        </div>
      </div>
      <FieldError message={state.fieldErrors?.teamAScore?.[0]} />

      <div className="space-y-2">
        <label htmlFor={`${matchId}-reportNote`} className="text-sm font-medium text-ink">
          Note
        </label>
        <textarea
          id={`${matchId}-reportNote`}
          name="reportNote"
          rows={3}
          defaultValue={initialValues.reportNote}
          className={themeClasses.field}
          placeholder={
            mode === "report"
              ? "Optional context for the organizer."
              : "Optional correction note or organizer confirmation."
          }
        />
        <FieldError message={state.fieldErrors?.reportNote?.[0]} />
      </div>

      <FormFeedback state={state} />

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton idleLabel={buttonLabel} pendingLabel={pendingLabel} />
        <p className="text-xs leading-5 text-slate-500">
          {mode === "report"
            ? "Participants can submit the outcome, and organizers can verify it."
            : "Organizer confirmation can also correct an earlier mistake and refresh later rounds."}
        </p>
      </div>
    </form>
  );
}
