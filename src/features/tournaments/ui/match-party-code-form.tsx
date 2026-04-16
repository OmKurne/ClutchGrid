"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/features/auth/ui/submit-button";
import { updateTournamentMatchPartyCodeAction } from "@/features/tournaments/actions";
import { initialFormState } from "@/lib/form-state";
import { themeClasses } from "@/lib/theme";

import { FieldError } from "./field-error";
import { FormFeedback } from "./form-feedback";

interface MatchPartyCodeFormProps {
  tournamentId: string;
  matchId: string;
  initialPartyCode: string;
}

export function MatchPartyCodeForm({
  tournamentId,
  matchId,
  initialPartyCode,
}: MatchPartyCodeFormProps) {
  const [state, formAction] = useActionState(
    updateTournamentMatchPartyCodeAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="space-y-4 rounded-[1.5rem] border border-border/55 bg-panel-muted/74 p-4">
      <input type="hidden" name="tournamentId" value={tournamentId} />
      <input type="hidden" name="matchId" value={matchId} />

      <div className="space-y-2">
        <label htmlFor={`${matchId}-partyCode`} className="text-sm font-medium text-ink">
          Party code
        </label>
        <input
          id={`${matchId}-partyCode`}
          name="partyCode"
          defaultValue={initialPartyCode}
          placeholder="Enter the live lobby code"
          className={themeClasses.field}
        />
        <FieldError message={state.fieldErrors?.partyCode?.[0]} />
      </div>

      <FormFeedback state={state} />

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton
          idleLabel="Save party code"
          pendingLabel="Saving code..."
        />
        <p className="text-xs leading-5 text-muted">
          Leave the field blank and save if the lobby code needs to be cleared.
        </p>
      </div>
    </form>
  );
}
