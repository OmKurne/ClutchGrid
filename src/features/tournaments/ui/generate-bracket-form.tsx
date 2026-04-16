"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/features/auth/ui/submit-button";
import { generateTournamentBracketAction } from "@/features/tournaments/actions";
import { initialFormState } from "@/lib/form-state";
import { themeClasses } from "@/lib/theme";

import { FormFeedback } from "./form-feedback";

interface GenerateBracketFormProps {
  tournamentId: string;
  entrantCount: number;
}

export function GenerateBracketForm({
  tournamentId,
  entrantCount,
}: GenerateBracketFormProps) {
  const [state, formAction] = useActionState(
    generateTournamentBracketAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="tournamentId" value={tournamentId} />
      <input type="hidden" name="intent" value="generate-bracket" />

      <div className={`${themeClasses.panelSubtle} px-4 py-4 text-sm leading-6 text-slate-600`}>
        Current field size: {entrantCount}. Generating the bracket assigns seeds by
        registration order and opens match reporting immediately.
      </div>

      <FormFeedback state={state} />

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton
          idleLabel="Generate bracket"
          pendingLabel="Generating bracket..."
        />
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Single elimination only in MVP. You can still correct reported results
          later from the organizer view.
        </p>
      </div>
    </form>
  );
}
