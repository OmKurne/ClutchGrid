"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/features/auth/ui/submit-button";
import { updateTournamentParticipantModerationAction } from "@/features/tournaments/actions";
import { TOURNAMENT_MODERATION_STATUS_OPTIONS } from "@/features/tournaments/domain/constants";
import { initialFormState } from "@/lib/form-state";
import { themeClasses } from "@/lib/theme";

import { FieldError } from "./field-error";
import { FormFeedback } from "./form-feedback";

interface TournamentModerationFormProps {
  tournamentId: string;
  entrantId: string;
  subjectUserId: string;
  initialStatus?: (typeof TOURNAMENT_MODERATION_STATUS_OPTIONS)[number]["value"] | null;
  initialReason?: string | null;
}

export function TournamentModerationForm({
  tournamentId,
  entrantId,
  subjectUserId,
  initialStatus,
  initialReason,
}: TournamentModerationFormProps) {
  const [state, formAction] = useActionState(
    updateTournamentParticipantModerationAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="space-y-4 rounded-[1.5rem] border border-danger/35 bg-danger/10 p-4">
      <input type="hidden" name="tournamentId" value={tournamentId} />
      <input type="hidden" name="entrantId" value={entrantId} />
      <input type="hidden" name="subjectUserId" value={subjectUserId} />

      <div className="grid gap-4 md:grid-cols-[0.42fr_0.58fr]">
        <div className="space-y-2">
          <label htmlFor={`${entrantId}-status`} className="text-sm font-medium text-ink">
            Moderation action
          </label>
          <select
            id={`${entrantId}-status`}
            name="status"
            defaultValue={initialStatus ?? "DISQUALIFIED"}
            className={themeClasses.field}
          >
            {TOURNAMENT_MODERATION_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <FieldError message={state.fieldErrors?.status?.[0]} />
        </div>

        <div className="space-y-2">
          <label htmlFor={`${entrantId}-reason`} className="text-sm font-medium text-ink">
            Reason
          </label>
          <textarea
            id={`${entrantId}-reason`}
            name="reason"
            rows={3}
            defaultValue={initialReason ?? ""}
            placeholder="Document the rank fraud, smurfing, or policy breach clearly for future review."
            className={themeClasses.field}
          />
          <FieldError message={state.fieldErrors?.reason?.[0]} />
        </div>
      </div>

      <FormFeedback state={state} />

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton
          idleLabel="Save moderation status"
          pendingLabel="Saving moderation..."
        />
        <p className="text-xs leading-5 text-danger-foreground">
          This blocks future tournament registration for the linked participant.
        </p>
      </div>
    </form>
  );
}
