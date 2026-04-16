"use client";

import { useActionState, useState } from "react";

import { SubmitButton } from "@/features/auth/ui/submit-button";
import { registerTournamentEntrantAction } from "@/features/tournaments/actions";
import {
  TOURNAMENT_ENTRY_KIND_OPTIONS,
  type TournamentEntryKind,
} from "@/features/tournaments/domain/constants";
import { initialFormState } from "@/lib/form-state";
import { rankBandOptions } from "@/features/profile/domain/profile-options";
import { themeClasses } from "@/lib/theme";

import { FieldError } from "./field-error";
import { FormFeedback } from "./form-feedback";

interface RegisterTournamentFormProps {
  initialValues: {
    tournamentId: string;
    entryKind: TournamentEntryKind;
    inGameName: string;
    currentRank: (typeof rankBandOptions)[number]["value"];
    peakRank: (typeof rankBandOptions)[number]["value"];
    teamName: string;
    rosterInput: string;
  };
  viewerDisplayName: string;
  eligibilityHelper: string;
}

export function RegisterTournamentForm({
  initialValues,
  viewerDisplayName,
  eligibilityHelper,
}: RegisterTournamentFormProps) {
  const [entryKind, setEntryKind] = useState<TournamentEntryKind>(
    initialValues.entryKind,
  );
  const [state, formAction] = useActionState(
    registerTournamentEntrantAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="tournamentId" value={initialValues.tournamentId} />

      <div className="space-y-3">
        <p className="text-sm font-medium text-ink">Registration mode</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {TOURNAMENT_ENTRY_KIND_OPTIONS.map((option) => (
            <label
              key={option.value}
              className="flex items-start gap-3 rounded-2xl border border-border/60 bg-panel-muted/82 px-4 py-4 text-sm text-slate-700"
            >
              <input
                type="radio"
                name="entryKind"
                value={option.value}
                defaultChecked={option.value === initialValues.entryKind}
                onChange={() => setEntryKind(option.value)}
                className="mt-1 h-4 w-4 border-border/70 bg-panel text-accent focus:ring-accent/30"
              />
              <span>
                <span className="block font-semibold text-ink">{option.label}</span>
                <span className="mt-1 block text-xs leading-5 text-slate-500">
                  {option.value === "SOLO"
                    ? "Register yourself as a single entrant."
                    : "Register a named team with your own roster notes."}
                </span>
              </span>
            </label>
          ))}
        </div>
        <FieldError message={state.fieldErrors?.entryKind?.[0]} />
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <div className="space-y-2 md:col-span-1">
          <label htmlFor="tournament-inGameName" className="text-sm font-medium text-ink">
            In-game name
          </label>
          <input
            id="tournament-inGameName"
            name="inGameName"
            defaultValue={initialValues.inGameName}
            placeholder={viewerDisplayName}
            className={themeClasses.field}
          />
          <p className="text-xs leading-5 text-slate-500">
            This is the name organizers review for bracket admin and rank checks.
          </p>
          <FieldError message={state.fieldErrors?.inGameName?.[0]} />
        </div>

        <div className="space-y-2">
          <label htmlFor="tournament-currentRank" className="text-sm font-medium text-ink">
            Current rank
          </label>
          <select
            id="tournament-currentRank"
            name="currentRank"
            defaultValue={initialValues.currentRank}
            className={themeClasses.field}
          >
            {rankBandOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <FieldError message={state.fieldErrors?.currentRank?.[0]} />
        </div>

        <div className="space-y-2">
          <label htmlFor="tournament-peakRank" className="text-sm font-medium text-ink">
            Peak rank
          </label>
          <select
            id="tournament-peakRank"
            name="peakRank"
            defaultValue={initialValues.peakRank}
            className={themeClasses.field}
          >
            {rankBandOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <FieldError message={state.fieldErrors?.peakRank?.[0]} />
        </div>
      </div>

      <div className="rounded-[1.5rem] border border-border/55 bg-panel-muted/72 px-4 py-4 text-sm leading-6 text-muted">
        {eligibilityHelper}
      </div>

      {entryKind === "TEAM" ? (
        <div className="space-y-2">
          <label htmlFor="tournament-teamName" className="text-sm font-medium text-ink">
            Team name
          </label>
          <input
            id="tournament-teamName"
            name="teamName"
            defaultValue={initialValues.teamName}
            placeholder="Example: Utility School"
            className={themeClasses.field}
          />
          <p className="text-xs leading-5 text-slate-500">
            Use a shared team label for bracket display and organizer review.
          </p>
          <FieldError message={state.fieldErrors?.teamName?.[0]} />
        </div>
      ) : null}

      {entryKind === "TEAM" ? (
        <div className="space-y-2">
          <label htmlFor="tournament-rosterInput" className="text-sm font-medium text-ink">
            Teammates
          </label>
          <textarea
            id="tournament-rosterInput"
            name="rosterInput"
            rows={4}
            defaultValue={initialValues.rosterInput}
            placeholder={"One teammate per line or comma-separated.\nExample:\nFlash Caller\nAnchor Lock"}
            className={themeClasses.field}
          />
          <p className="text-xs leading-5 text-slate-500">
            Your own name, {viewerDisplayName}, is added automatically as captain.
          </p>
          <FieldError message={state.fieldErrors?.rosterInput?.[0]} />
        </div>
      ) : null}

      <FormFeedback state={state} />

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton
          idleLabel="Register for tournament"
          pendingLabel="Registering entrant..."
        />
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Team rosters stay lightweight in MVP: names are enough for bracket
          display, while linked users can be layered in later.
        </p>
      </div>
    </form>
  );
}
