import { z } from "zod";

import {
  regionValues,
  rankBandValues,
} from "@/features/profile/domain/profile-options";

import {
  isPeakRankAtLeastCurrentRank,
  isTournamentRankRangeValid,
  TOURNAMENT_ENTRY_KIND_OPTIONS,
  TOURNAMENT_LIMITS,
  TOURNAMENT_MODERATION_STATUS_OPTIONS,
  TOURNAMENT_SIZE_OPTIONS,
} from "./constants";

const optionalDescriptionField = z
  .string()
  .trim()
  .max(
    TOURNAMENT_LIMITS.maxTournamentDescriptionLength,
    `Keep the description under ${TOURNAMENT_LIMITS.maxTournamentDescriptionLength} characters.`,
  )
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();

const optionalReportNoteField = z
  .string()
  .trim()
  .max(
    TOURNAMENT_LIMITS.maxReportNoteLength,
    `Keep the result note under ${TOURNAMENT_LIMITS.maxReportNoteLength} characters.`,
  )
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();

const optionalIntegerField = z
  .string()
  .trim()
  .transform((value) => (value.length > 0 ? Number(value) : undefined))
  .refine(
    (value) => value === undefined || (Number.isInteger(value) && value >= 0),
    "Scores must be whole numbers.",
  )
  .optional();

const tournamentSizeValues = TOURNAMENT_SIZE_OPTIONS.map(
  (option) => option.value,
) as [
  (typeof TOURNAMENT_SIZE_OPTIONS)[number]["value"],
  ...(typeof TOURNAMENT_SIZE_OPTIONS)[number]["value"][],
];

const tournamentEntryKindValues = TOURNAMENT_ENTRY_KIND_OPTIONS.map(
  (option) => option.value,
) as [
  (typeof TOURNAMENT_ENTRY_KIND_OPTIONS)[number]["value"],
  ...(typeof TOURNAMENT_ENTRY_KIND_OPTIONS)[number]["value"][],
];

const tournamentCreateDateField = z
  .string()
  .trim()
  .min(1, "Choose the tournament date and time.")
  .transform((value) => new Date(value))
  .refine(
    (value) => !Number.isNaN(value.getTime()),
    "Choose a valid tournament date and time.",
  );

const optionalRankBandField = z.preprocess(
  (value) => {
    if (typeof value !== "string") {
      return undefined;
    }

    const trimmedValue = value.trim();
    return trimmedValue.length > 0 ? trimmedValue : undefined;
  },
  z.enum(rankBandValues).optional(),
);

const optionalPartyCodeField = z
  .string()
  .trim()
  .max(
    TOURNAMENT_LIMITS.maxPartyCodeLength,
    `Keep the party code under ${TOURNAMENT_LIMITS.maxPartyCodeLength} characters.`,
  )
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();

const moderationStatusValues = TOURNAMENT_MODERATION_STATUS_OPTIONS.map(
  (option) => option.value,
) as [
  (typeof TOURNAMENT_MODERATION_STATUS_OPTIONS)[number]["value"],
  ...(typeof TOURNAMENT_MODERATION_STATUS_OPTIONS)[number]["value"][],
];

export const createTournamentSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(
        TOURNAMENT_LIMITS.minTournamentTitleLength,
        `Tournament title must be at least ${TOURNAMENT_LIMITS.minTournamentTitleLength} characters.`,
      )
      .max(
        TOURNAMENT_LIMITS.maxTournamentTitleLength,
        `Tournament title must be ${TOURNAMENT_LIMITS.maxTournamentTitleLength} characters or fewer.`,
      ),
    description: optionalDescriptionField,
    region: z.enum(regionValues, {
      errorMap: () => ({ message: "Choose the tournament region." }),
    }),
    scheduledAt: tournamentCreateDateField,
    size: z.enum(tournamentSizeValues, {
      errorMap: () => ({ message: "Choose a supported bracket size." }),
    }),
    minimumEligibleRank: optionalRankBandField,
    maximumEligibleRank: optionalRankBandField,
  })
  .superRefine((input, context) => {
    if (
      !isTournamentRankRangeValid({
        ...(input.minimumEligibleRank
          ? { minimumEligibleRank: input.minimumEligibleRank }
          : {}),
        ...(input.maximumEligibleRank
          ? { maximumEligibleRank: input.maximumEligibleRank }
          : {}),
      })
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["maximumEligibleRank"],
        message: "Choose a valid rank window. The maximum rank must not sit below the minimum rank.",
      });
    }
  });

export const registerTournamentEntrySchema = z
  .object({
    tournamentId: z.string().trim().min(1, "Choose a tournament."),
    entryKind: z.enum(tournamentEntryKindValues, {
      errorMap: () => ({ message: "Choose a valid registration mode." }),
    }),
    inGameName: z
      .string()
      .trim()
      .min(
        TOURNAMENT_LIMITS.minInGameNameLength,
        `In-game name must be at least ${TOURNAMENT_LIMITS.minInGameNameLength} characters.`,
      )
      .max(
        TOURNAMENT_LIMITS.maxInGameNameLength,
        `Keep the in-game name under ${TOURNAMENT_LIMITS.maxInGameNameLength} characters.`,
      ),
    currentRank: z.enum(rankBandValues, {
      errorMap: () => ({ message: "Choose your current rank." }),
    }),
    peakRank: z.enum(rankBandValues, {
      errorMap: () => ({ message: "Choose your peak rank." }),
    }),
    teamName: z
      .string()
      .trim()
      .max(
        TOURNAMENT_LIMITS.maxTeamNameLength,
        `Keep the team name under ${TOURNAMENT_LIMITS.maxTeamNameLength} characters.`,
      )
      .transform((value) => (value.length > 0 ? value : undefined))
      .optional(),
    rosterInput: z
      .string()
      .trim()
      .max(280, "Keep the roster note under 280 characters.")
      .transform((value) => (value.length > 0 ? value : undefined))
      .optional(),
  })
  .superRefine((input, context) => {
    const rosterNames = parseRosterNames(input.rosterInput);

    if (input.entryKind === "TEAM") {
      if (
        !input.teamName ||
        input.teamName.length < TOURNAMENT_LIMITS.minTeamNameLength
      ) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["teamName"],
          message: `Team name must be at least ${TOURNAMENT_LIMITS.minTeamNameLength} characters.`,
        });
      }

      if (
        rosterNames.length <
        TOURNAMENT_LIMITS.minAdditionalRosterMembersForTeamEntry
      ) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["rosterInput"],
          message:
            "Add at least one teammate name for team registration. Solo registration has its own mode.",
        });
      }

      if (rosterNames.length + 1 > TOURNAMENT_LIMITS.maxRosterSize) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["rosterInput"],
          message: `A roster can include up to ${TOURNAMENT_LIMITS.maxRosterSize} players.`,
        });
      }
    }

    if (!isPeakRankAtLeastCurrentRank(input.currentRank, input.peakRank)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["peakRank"],
        message: "Peak rank should be at least as high as your current rank.",
      });
    }
  });

export const generateTournamentBracketSchema = z.object({
  tournamentId: z.string().trim().min(1, "Choose a tournament."),
  intent: z.literal("generate-bracket"),
});

export const tournamentMatchOutcomeSchema = z
  .object({
    tournamentId: z.string().trim().min(1, "Choose a tournament."),
    matchId: z.string().trim().min(1, "Choose a match."),
    winnerTeamId: z.string().trim().min(1, "Choose the winning team."),
    teamAScore: optionalIntegerField,
    teamBScore: optionalIntegerField,
    reportNote: optionalReportNoteField,
  })
  .superRefine((input, context) => {
    const hasTeamAScore = input.teamAScore !== undefined;
    const hasTeamBScore = input.teamBScore !== undefined;

    if (hasTeamAScore !== hasTeamBScore) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["teamAScore"],
        message: "Enter both scores or leave both blank.",
      });
    }

    if (
      hasTeamAScore &&
      hasTeamBScore &&
      input.teamAScore === input.teamBScore
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["teamAScore"],
        message: "Scores must produce a winner.",
      });
    }
  });

export const tournamentMatchPartyCodeSchema = z.object({
  tournamentId: z.string().trim().min(1, "Choose a tournament."),
  matchId: z.string().trim().min(1, "Choose a match."),
  partyCode: optionalPartyCodeField,
});

export const tournamentParticipantModerationSchema = z.object({
  tournamentId: z.string().trim().min(1, "Choose a tournament."),
  entrantId: z.string().trim().min(1, "Choose an entrant."),
  subjectUserId: z.string().trim().min(1, "Choose a participant."),
  status: z.enum(moderationStatusValues, {
    errorMap: () => ({ message: "Choose a valid moderation action." }),
  }),
  reason: z
    .string()
    .trim()
    .min(
      TOURNAMENT_LIMITS.minModerationReasonLength,
      `Add at least ${TOURNAMENT_LIMITS.minModerationReasonLength} characters so the moderation note is reviewable.`,
    )
    .max(
      TOURNAMENT_LIMITS.maxModerationReasonLength,
      `Keep the moderation note under ${TOURNAMENT_LIMITS.maxModerationReasonLength} characters.`,
    ),
});

export type CreateTournamentInput = Omit<
  z.infer<typeof createTournamentSchema>,
  "size"
> & {
  size: number;
};
export type RegisterTournamentEntryInput = z.infer<
  typeof registerTournamentEntrySchema
> & {
  rosterNames: string[];
};
export type GenerateTournamentBracketInput = z.infer<
  typeof generateTournamentBracketSchema
>;
export type TournamentMatchOutcomeInput = z.infer<
  typeof tournamentMatchOutcomeSchema
>;
export type TournamentMatchPartyCodeInput = z.infer<
  typeof tournamentMatchPartyCodeSchema
>;
export type TournamentParticipantModerationInput = z.infer<
  typeof tournamentParticipantModerationSchema
>;

export function parseRosterNames(rosterInput: string | undefined) {
  if (!rosterInput) {
    return [];
  }

  const seenNames = new Set<string>();
  const rosterNames: string[] = [];

  for (const value of rosterInput.split(/\r?\n|,/)) {
    const trimmedValue = value.trim();
    const normalizedValue = trimmedValue.toLowerCase();

    if (!trimmedValue || seenNames.has(normalizedValue)) {
      continue;
    }

    seenNames.add(normalizedValue);
    rosterNames.push(trimmedValue);
  }

  return rosterNames;
}

export function parseCreateTournamentFormData(formData: FormData) {
  const parsed = createTournamentSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    region: formData.get("region"),
    scheduledAt: formData.get("scheduledAt"),
    size: formData.get("size"),
    minimumEligibleRank: formData.get("minimumEligibleRank"),
    maximumEligibleRank: formData.get("maximumEligibleRank"),
  });

  if (!parsed.success) {
    return parsed;
  }

  return {
    success: true as const,
    data: {
      ...parsed.data,
      size: Number(parsed.data.size),
    },
  };
}

export function parseRegisterTournamentEntryFormData(formData: FormData) {
  const parsed = registerTournamentEntrySchema.safeParse({
    tournamentId: formData.get("tournamentId"),
    entryKind: formData.get("entryKind"),
    inGameName: formData.get("inGameName"),
    currentRank: formData.get("currentRank"),
    peakRank: formData.get("peakRank"),
    teamName: formData.get("teamName"),
    rosterInput: formData.get("rosterInput"),
  });

  if (!parsed.success) {
    return parsed;
  }

  return {
    success: true as const,
    data: {
      ...parsed.data,
      rosterNames: parseRosterNames(parsed.data.rosterInput),
    },
  };
}

export function parseGenerateTournamentBracketFormData(formData: FormData) {
  return generateTournamentBracketSchema.safeParse({
    tournamentId: formData.get("tournamentId"),
    intent: formData.get("intent"),
  });
}

export function parseTournamentMatchOutcomeFormData(formData: FormData) {
  return tournamentMatchOutcomeSchema.safeParse({
    tournamentId: formData.get("tournamentId"),
    matchId: formData.get("matchId"),
    winnerTeamId: formData.get("winnerTeamId"),
    teamAScore: formData.get("teamAScore"),
    teamBScore: formData.get("teamBScore"),
    reportNote: formData.get("reportNote"),
  });
}

export function parseTournamentMatchPartyCodeFormData(formData: FormData) {
  return tournamentMatchPartyCodeSchema.safeParse({
    tournamentId: formData.get("tournamentId"),
    matchId: formData.get("matchId"),
    partyCode: formData.get("partyCode"),
  });
}

export function parseTournamentParticipantModerationFormData(formData: FormData) {
  return tournamentParticipantModerationSchema.safeParse({
    tournamentId: formData.get("tournamentId"),
    entrantId: formData.get("entrantId"),
    subjectUserId: formData.get("subjectUserId"),
    status: formData.get("status"),
    reason: formData.get("reason"),
  });
}
