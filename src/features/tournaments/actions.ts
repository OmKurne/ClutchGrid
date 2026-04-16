"use server";

import { revalidatePath } from "next/cache";

import { requireOnboardedUser } from "@/features/auth/server/session";
import {
  parseCreateTournamentFormData,
  parseGenerateTournamentBracketFormData,
  parseRegisterTournamentEntryFormData,
  parseTournamentMatchOutcomeFormData,
  parseTournamentMatchPartyCodeFormData,
  parseTournamentParticipantModerationFormData,
} from "@/features/tournaments/domain/tournament.schemas";
import {
  createTournamentForUser,
  generateTournamentBracketForOwner,
  registerTournamentEntrant,
  reportTournamentMatchOutcome,
  reviewTournamentMatchOutcome,
  TournamentServiceError,
  updateTournamentMatchPartyCode,
  updateTournamentParticipantModerationStatus,
} from "@/features/tournaments/server/tournament-service";
import {
  createErrorState,
  createSuccessState,
  flattenFieldErrors,
  type FormActionState,
} from "@/lib/form-state";

type CreateTournamentFieldName =
  | "title"
  | "description"
  | "region"
  | "scheduledAt"
  | "size"
  | "minimumEligibleRank"
  | "maximumEligibleRank";
type RegisterTournamentFieldName =
  | "tournamentId"
  | "entryKind"
  | "inGameName"
  | "currentRank"
  | "peakRank"
  | "teamName"
  | "rosterInput";
type GenerateBracketFieldName = "tournamentId" | "intent";
type MatchOutcomeFieldName =
  | "tournamentId"
  | "matchId"
  | "winnerTeamId"
  | "teamAScore"
  | "teamBScore"
  | "reportNote";
type MatchPartyCodeFieldName = "tournamentId" | "matchId" | "partyCode";
type TournamentModerationFieldName =
  | "tournamentId"
  | "entrantId"
  | "subjectUserId"
  | "status"
  | "reason";

function refreshTournamentRoutes(tournamentId?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/tournaments");

  if (tournamentId) {
    revalidatePath(`/dashboard/tournaments/${tournamentId}`);
  }
}

export async function createTournamentAction(
  _previousState: FormActionState<CreateTournamentFieldName>,
  formData: FormData,
): Promise<FormActionState<CreateTournamentFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/tournaments");
  const parsed = parseCreateTournamentFormData(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<CreateTournamentFieldName>(parsed.error),
    );
  }

  try {
    const tournament = await createTournamentForUser(viewer.user.id, parsed.data);
    refreshTournamentRoutes(tournament.id);

    return createSuccessState(
      `Tournament created. ${tournament.title} is ready for registrations.`,
    );
  } catch (error: unknown) {
    if (error instanceof TournamentServiceError) {
      return createErrorState(error.message);
    }

    throw error;
  }
}

export async function registerTournamentEntrantAction(
  _previousState: FormActionState<RegisterTournamentFieldName>,
  formData: FormData,
): Promise<FormActionState<RegisterTournamentFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/tournaments");
  const parsed = parseRegisterTournamentEntryFormData(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<RegisterTournamentFieldName>(parsed.error),
    );
  }

  try {
    const registration = await registerTournamentEntrant(viewer.user.id, parsed.data);
    refreshTournamentRoutes(parsed.data.tournamentId);

    return createSuccessState(
      `${registration.name} is now registered for the bracket.`,
    );
  } catch (error: unknown) {
    if (error instanceof TournamentServiceError) {
      return createErrorState(error.message);
    }

    throw error;
  }
}

export async function generateTournamentBracketAction(
  _previousState: FormActionState<GenerateBracketFieldName>,
  formData: FormData,
): Promise<FormActionState<GenerateBracketFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/tournaments");
  const parsed = parseGenerateTournamentBracketFormData(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<GenerateBracketFieldName>(parsed.error),
    );
  }

  try {
    const result = await generateTournamentBracketForOwner(
      viewer.user.id,
      parsed.data.tournamentId,
    );
    refreshTournamentRoutes(parsed.data.tournamentId);

    return createSuccessState(
      `Bracket generated with ${result.createdMatchCount} matches across ${result.totalRounds} rounds.`,
    );
  } catch (error: unknown) {
    if (error instanceof TournamentServiceError) {
      return createErrorState(error.message);
    }

    throw error;
  }
}

export async function reportTournamentMatchOutcomeAction(
  _previousState: FormActionState<MatchOutcomeFieldName>,
  formData: FormData,
): Promise<FormActionState<MatchOutcomeFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/tournaments");
  const parsed = parseTournamentMatchOutcomeFormData(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<MatchOutcomeFieldName>(parsed.error),
    );
  }

  try {
    await reportTournamentMatchOutcome(viewer.user.id, parsed.data);
    refreshTournamentRoutes(parsed.data.tournamentId);

    return createSuccessState("Match report submitted for organizer review.");
  } catch (error: unknown) {
    if (error instanceof TournamentServiceError) {
      return createErrorState(error.message);
    }

    throw error;
  }
}

export async function reviewTournamentMatchOutcomeAction(
  _previousState: FormActionState<MatchOutcomeFieldName>,
  formData: FormData,
): Promise<FormActionState<MatchOutcomeFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/tournaments");
  const parsed = parseTournamentMatchOutcomeFormData(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<MatchOutcomeFieldName>(parsed.error),
    );
  }

  try {
    await reviewTournamentMatchOutcome(viewer.user.id, parsed.data);
    refreshTournamentRoutes(parsed.data.tournamentId);

    return createSuccessState("Result confirmed and downstream bracket state refreshed.");
  } catch (error: unknown) {
    if (error instanceof TournamentServiceError) {
      return createErrorState(error.message);
    }

    throw error;
  }
}

export async function updateTournamentMatchPartyCodeAction(
  _previousState: FormActionState<MatchPartyCodeFieldName>,
  formData: FormData,
): Promise<FormActionState<MatchPartyCodeFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/tournaments");
  const parsed = parseTournamentMatchPartyCodeFormData(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<MatchPartyCodeFieldName>(parsed.error),
    );
  }

  try {
    await updateTournamentMatchPartyCode(viewer.user.id, parsed.data);
    refreshTournamentRoutes(parsed.data.tournamentId);

    return createSuccessState(
      parsed.data.partyCode
        ? "Party code updated for registered players."
        : "Party code cleared for this match.",
    );
  } catch (error: unknown) {
    if (error instanceof TournamentServiceError) {
      return createErrorState(error.message);
    }

    throw error;
  }
}

export async function updateTournamentParticipantModerationAction(
  _previousState: FormActionState<TournamentModerationFieldName>,
  formData: FormData,
): Promise<FormActionState<TournamentModerationFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/tournaments");
  const parsed = parseTournamentParticipantModerationFormData(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<TournamentModerationFieldName>(parsed.error),
    );
  }

  try {
    await updateTournamentParticipantModerationStatus(viewer.user.id, parsed.data);
    refreshTournamentRoutes(parsed.data.tournamentId);

    return createSuccessState(
      "Participant moderation status saved and future registration is now blocked.",
    );
  } catch (error: unknown) {
    if (error instanceof TournamentServiceError) {
      return createErrorState(error.message);
    }

    throw error;
  }
}
