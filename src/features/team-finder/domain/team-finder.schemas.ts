import { z } from "zod";

import {
  agentOptions,
  languageOptions,
  rankBandValues,
  regionValues,
  roleValues,
} from "@/features/profile/domain/profile-options";
import { normalizeMultiSelectValues } from "@/features/profile/domain/profile.schemas";

import {
  availabilityDayValues,
  commsStyleValues,
  reportReasonValues,
  sessionBlockValues,
  teamFinderVisibilityValues,
  type AvailabilityDayValue,
  type SessionBlockValue,
} from "./team-finder-options";

type SearchParamValue = string | string[] | undefined;

const optionalTextField = z
  .string()
  .trim()
  .max(180, "Keep this under 180 characters.")
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();

const optionalBioField = z
  .string()
  .trim()
  .max(280, "Keep this under 280 characters.")
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();

const searchTextField = z
  .string()
  .trim()
  .max(40, "Search text must be 40 characters or fewer.")
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();

export const teamFinderAvailabilitySchema = z.object({
  days: z
    .array(z.enum(availabilityDayValues))
    .min(1, "Choose at least one available day.")
    .max(7, "Choose up to seven available days."),
  sessionBlocks: z
    .array(z.enum(sessionBlockValues))
    .min(1, "Choose at least one session block.")
    .max(4, "Choose up to four session blocks."),
});

export const teamFinderProfileSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, "Display name must be at least 2 characters.")
      .max(32, "Display name must be 32 characters or fewer."),
    region: z.enum(regionValues, {
      errorMap: () => ({ message: "Choose your primary region." }),
    }),
    rankBand: z.enum(rankBandValues, {
      errorMap: () => ({ message: "Choose your current rank band." }),
    }),
    mainRole: z.enum(roleValues, {
      errorMap: () => ({ message: "Choose your main role." }),
    }),
    preferredRoles: z
      .array(z.enum(roleValues))
      .min(1, "Choose at least one role you want to queue around.")
      .max(3, "Choose up to three preferred roles."),
    preferredAgents: z
      .array(z.enum(agentOptions))
      .min(1, "Choose at least one preferred agent.")
      .max(5, "Choose up to five preferred agents."),
    languages: z
      .array(z.enum(languageOptions))
      .min(1, "Choose at least one language.")
      .max(4, "Choose up to four languages."),
    scheduleSummary: optionalTextField,
    availability: teamFinderAvailabilitySchema,
    commsStyle: z.enum(commsStyleValues, {
      errorMap: () => ({ message: "Choose your comms style." }),
    }),
    visibility: z.enum(teamFinderVisibilityValues, {
      errorMap: () => ({ message: "Choose a team-finder visibility mode." }),
    }),
    bio: optionalBioField,
  })
  .superRefine((input, context) => {
    if (!input.preferredRoles.includes(input.mainRole)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["preferredRoles"],
        message: "Include your main role in your preferred role pool.",
      });
    }
  });

export const teamConnectionRequestSchema = z.object({
  recipientUserId: z.string().trim().min(1, "Choose a target player."),
  message: z
    .string()
    .trim()
    .max(180, "Keep the connection note under 180 characters.")
    .transform((value) => (value.length > 0 ? value : undefined))
    .optional(),
});

export const teamConnectionRequestActionSchema = z.object({
  requestId: z.string().trim().min(1, "Choose a request."),
  intent: z.enum(["accept", "decline", "withdraw"], {
    errorMap: () => ({ message: "Choose a valid request action." }),
  }),
});

export const teamFinderReportSchema = z.object({
  reportedUserId: z.string().trim().min(1, "Choose a target profile."),
  reason: z.enum(reportReasonValues, {
    errorMap: () => ({ message: "Choose a report reason." }),
  }),
  details: z
    .string()
    .trim()
    .max(280, "Keep the report note under 280 characters.")
    .transform((value) => (value.length > 0 ? value : undefined))
    .optional(),
});

export interface TeamFinderSearchParams {
  query?: SearchParamValue;
  region?: SearchParamValue;
  rankBand?: SearchParamValue;
  role?: SearchParamValue;
  language?: SearchParamValue;
  agent?: SearchParamValue;
  day?: SearchParamValue;
  sessionBlock?: SearchParamValue;
  commsStyle?: SearchParamValue;
}

export interface TeamFinderSearchFilterValues {
  query?: string;
  region?: (typeof regionValues)[number];
  rankBand?: (typeof rankBandValues)[number];
  role?: (typeof roleValues)[number];
  language?: (typeof languageOptions)[number];
  agent?: (typeof agentOptions)[number];
  day?: AvailabilityDayValue;
  sessionBlock?: SessionBlockValue;
  commsStyle?: (typeof commsStyleValues)[number];
}

export interface ParsedTeamFinderSearchFilters {
  values: TeamFinderSearchFilterValues;
  errors: string[];
  hasActiveFilters: boolean;
  activeFilterCount: number;
}

export type TeamFinderProfileInput = z.infer<typeof teamFinderProfileSchema>;
export type TeamConnectionRequestInput = z.infer<
  typeof teamConnectionRequestSchema
>;
export type TeamConnectionRequestActionInput = z.infer<
  typeof teamConnectionRequestActionSchema
>;
export type TeamFinderReportInput = z.infer<typeof teamFinderReportSchema>;
export type TeamFinderAvailability = z.infer<typeof teamFinderAvailabilitySchema>;

function getFirstSearchParamValue(value: SearchParamValue) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function countActiveFilters(values: TeamFinderSearchFilterValues) {
  return Object.values(values).filter(Boolean).length;
}

function pushError(errors: string[], error: string | null) {
  if (!error || errors.includes(error)) {
    return;
  }

  errors.push(error);
}

function getFirstIssueMessage(
  error: z.ZodError<unknown>,
  fallbackMessage: string,
) {
  return error.issues[0]?.message ?? fallbackMessage;
}

function parseOptionalEnumFilter<TValue extends string>(
  value: string | undefined,
  schema: z.ZodType<TValue | undefined>,
  fallbackMessage: string,
) {
  const parsed = schema.safeParse(value);

  if (!parsed.success) {
    return {
      value: undefined,
      error: fallbackMessage,
    };
  }

  return {
    value: parsed.data,
    error: null,
  };
}

function parseOptionalStringFilter(value: string | undefined) {
  const parsed = searchTextField.safeParse(value);

  if (!parsed.success) {
    return {
      value: undefined,
      error: getFirstIssueMessage(parsed.error, "Search text is invalid."),
    };
  }

  return {
    value: parsed.data,
    error: null,
  };
}

export function parseTeamFinderProfileFormData(formData: FormData) {
  return teamFinderProfileSchema.safeParse({
    displayName: formData.get("displayName"),
    region: formData.get("region"),
    rankBand: formData.get("rankBand"),
    mainRole: formData.get("mainRole"),
    preferredRoles: normalizeMultiSelectValues(formData.getAll("preferredRoles")),
    preferredAgents: normalizeMultiSelectValues(
      formData.getAll("preferredAgents"),
    ),
    languages: normalizeMultiSelectValues(formData.getAll("languages")),
    scheduleSummary: formData.get("scheduleSummary"),
    availability: {
      days: normalizeMultiSelectValues(formData.getAll("availabilityDays")),
      sessionBlocks: normalizeMultiSelectValues(
        formData.getAll("availabilitySessionBlocks"),
      ),
    },
    commsStyle: formData.get("commsStyle"),
    visibility: formData.get("visibility"),
    bio: formData.get("bio"),
  });
}

export function parseTeamConnectionRequestFormData(formData: FormData) {
  return teamConnectionRequestSchema.safeParse({
    recipientUserId: formData.get("recipientUserId"),
    message: formData.get("message"),
  });
}

export function parseTeamConnectionRequestActionFormData(formData: FormData) {
  return teamConnectionRequestActionSchema.safeParse({
    requestId: formData.get("requestId"),
    intent: formData.get("intent"),
  });
}

export function parseTeamFinderReportFormData(formData: FormData) {
  return teamFinderReportSchema.safeParse({
    reportedUserId: formData.get("reportedUserId"),
    reason: formData.get("reason"),
    details: formData.get("details"),
  });
}

export function parseTeamFinderSearchParams(
  input: TeamFinderSearchParams,
): ParsedTeamFinderSearchFilters {
  const normalizedInput = {
    query: getFirstSearchParamValue(input.query),
    region: getFirstSearchParamValue(input.region),
    rankBand: getFirstSearchParamValue(input.rankBand),
    role: getFirstSearchParamValue(input.role),
    language: getFirstSearchParamValue(input.language),
    agent: getFirstSearchParamValue(input.agent),
    day: getFirstSearchParamValue(input.day),
    sessionBlock: getFirstSearchParamValue(input.sessionBlock),
    commsStyle: getFirstSearchParamValue(input.commsStyle),
  };
  const errors: string[] = [];
  const values: TeamFinderSearchFilterValues = {};

  const parsedQuery = parseOptionalStringFilter(normalizedInput.query);
  const parsedRegion = parseOptionalEnumFilter(
    normalizedInput.region,
    z.enum(regionValues).optional(),
    "Region filter is invalid.",
  );
  const parsedRankBand = parseOptionalEnumFilter(
    normalizedInput.rankBand,
    z.enum(rankBandValues).optional(),
    "Rank filter is invalid.",
  );
  const parsedRole = parseOptionalEnumFilter(
    normalizedInput.role,
    z.enum(roleValues).optional(),
    "Role filter is invalid.",
  );
  const parsedLanguage = parseOptionalEnumFilter(
    normalizedInput.language,
    z.enum(languageOptions).optional(),
    "Language filter is invalid.",
  );
  const parsedAgent = parseOptionalEnumFilter(
    normalizedInput.agent,
    z.enum(agentOptions).optional(),
    "Agent filter is invalid.",
  );
  const parsedDay = parseOptionalEnumFilter(
    normalizedInput.day,
    z.enum(availabilityDayValues).optional(),
    "Schedule filter is invalid.",
  );
  const parsedSessionBlock = parseOptionalEnumFilter(
    normalizedInput.sessionBlock,
    z.enum(sessionBlockValues).optional(),
    "Session block filter is invalid.",
  );
  const parsedCommsStyle = parseOptionalEnumFilter(
    normalizedInput.commsStyle,
    z.enum(commsStyleValues).optional(),
    "Comms filter is invalid.",
  );

  pushError(errors, parsedQuery.error);
  pushError(errors, parsedRegion.error);
  pushError(errors, parsedRankBand.error);
  pushError(errors, parsedRole.error);
  pushError(errors, parsedLanguage.error);
  pushError(errors, parsedAgent.error);
  pushError(errors, parsedDay.error);
  pushError(errors, parsedSessionBlock.error);
  pushError(errors, parsedCommsStyle.error);

  if (parsedQuery.value) {
    values.query = parsedQuery.value;
  }

  if (parsedRegion.value) {
    values.region = parsedRegion.value;
  }

  if (parsedRankBand.value) {
    values.rankBand = parsedRankBand.value;
  }

  if (parsedRole.value) {
    values.role = parsedRole.value;
  }

  if (parsedLanguage.value) {
    values.language = parsedLanguage.value;
  }

  if (parsedAgent.value) {
    values.agent = parsedAgent.value;
  }

  if (parsedDay.value) {
    values.day = parsedDay.value;
  }

  if (parsedSessionBlock.value) {
    values.sessionBlock = parsedSessionBlock.value;
  }

  if (parsedCommsStyle.value) {
    values.commsStyle = parsedCommsStyle.value;
  }

  return {
    values,
    errors,
    hasActiveFilters: countActiveFilters(values) > 0,
    activeFilterCount: countActiveFilters(values),
  };
}

export function parseTeamFinderAvailability(input: unknown): TeamFinderAvailability {
  const parsedCurrentShape = teamFinderAvailabilitySchema.safeParse(input);

  if (parsedCurrentShape.success) {
    return parsedCurrentShape.data;
  }

  const legacyAvailabilitySchema = z.object({
    weekdays: z.array(z.string()).optional(),
    weekend: z.array(z.string()).optional(),
  });
  const parsedLegacyShape = legacyAvailabilitySchema.safeParse(input);

  if (parsedLegacyShape.success) {
    const legacyDays = [
      ...(parsedLegacyShape.data.weekdays ?? []),
      ...(parsedLegacyShape.data.weekend ?? []),
    ]
      .map((value) => value.toUpperCase().slice(0, 3))
      .filter((value): value is AvailabilityDayValue =>
        availabilityDayValues.includes(value as AvailabilityDayValue),
      );

    if (legacyDays.length > 0) {
      return {
        days: [...new Set(legacyDays)],
        sessionBlocks: ["EVENING"],
      };
    }
  }

  return createEmptyAvailability();
}

export function createEmptyAvailability(): TeamFinderAvailability {
  return {
    days: ["THU"],
    sessionBlocks: ["EVENING"],
  };
}
