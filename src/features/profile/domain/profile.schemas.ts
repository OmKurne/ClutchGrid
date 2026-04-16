import { z } from "zod";

import {
  agentOptions,
  languageOptions,
  rankBandValues,
  regionValues,
  roleValues,
  weeklyGoalOptions,
} from "./profile-options";

function normalizeMultiSelectValues(values: FormDataEntryValue[]) {
  return [...new Set(values.map(String))];
}

export interface OnboardingFormValues {
  displayName: string;
  region: string;
  rankBand: string;
  mainRole: string;
  preferredAgents: string[];
  languages: string[];
  weeklyGoals: string[];
  playStyleNotes: string;
  scheduleSummary: string;
}

export interface OnboardingFormValuesInput {
  displayName?: string | null;
  region?: string | null;
  rankBand?: string | null;
  mainRole?: string | null;
  preferredAgents?: string[] | null;
  languages?: string[] | null;
  weeklyGoals?: string[] | null;
  playStyleNotes?: string | null;
  scheduleSummary?: string | null;
}

const nonEmptyOptionalText = z
  .string()
  .trim()
  .max(160, "Keep this under 160 characters.")
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();

export const onboardingSchema = z.object({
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
  preferredAgents: z
    .array(z.enum(agentOptions))
    .min(1, "Choose at least one comfort agent.")
    .max(4, "Choose up to four comfort agents."),
  languages: z
    .array(z.enum(languageOptions))
    .min(1, "Choose at least one language.")
    .max(3, "Choose up to three languages."),
  weeklyGoals: z
    .array(z.enum(weeklyGoalOptions))
    .min(1, "Choose at least one weekly goal.")
    .max(3, "Choose up to three weekly goals."),
  playStyleNotes: nonEmptyOptionalText,
  scheduleSummary: nonEmptyOptionalText,
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
export type OnboardingFieldName = keyof OnboardingFormValues;

export function createOnboardingFormValues(
  input?: OnboardingFormValuesInput,
): OnboardingFormValues {
  return {
    displayName: input?.displayName ?? "",
    region: input?.region ?? "",
    rankBand: input?.rankBand ?? "",
    mainRole: input?.mainRole ?? "",
    preferredAgents: input?.preferredAgents ?? [],
    languages: input?.languages ?? [],
    weeklyGoals: input?.weeklyGoals ?? [],
    playStyleNotes: input?.playStyleNotes ?? "",
    scheduleSummary: input?.scheduleSummary ?? "",
  };
}

export function extractOnboardingFormValues(
  formData: FormData,
): OnboardingFormValues {
  return createOnboardingFormValues({
    displayName: String(formData.get("displayName") ?? ""),
    region: String(formData.get("region") ?? ""),
    rankBand: String(formData.get("rankBand") ?? ""),
    mainRole: String(formData.get("mainRole") ?? ""),
    preferredAgents: normalizeMultiSelectValues(formData.getAll("preferredAgents")),
    languages: normalizeMultiSelectValues(formData.getAll("languages")),
    weeklyGoals: normalizeMultiSelectValues(formData.getAll("weeklyGoals")),
    playStyleNotes: String(formData.get("playStyleNotes") ?? ""),
    scheduleSummary: String(formData.get("scheduleSummary") ?? ""),
  });
}

export function toOnboardingDebugPayload(values: OnboardingFormValues) {
  return {
    displayName: values.displayName,
    region: values.region || "[empty]",
    rankBand: values.rankBand || "[empty]",
    mainRole: values.mainRole || "[empty]",
    preferredAgents: values.preferredAgents,
    preferredAgentCount: values.preferredAgents.length,
    languages: values.languages,
    languageCount: values.languages.length,
    weeklyGoals: values.weeklyGoals,
    weeklyGoalCount: values.weeklyGoals.length,
    playStyleNotesLength: values.playStyleNotes.trim().length,
    scheduleSummaryLength: values.scheduleSummary.trim().length,
  };
}

export function parseOnboardingFormData(formData: FormData) {
  return onboardingSchema.safeParse(extractOnboardingFormValues(formData));
}

export { normalizeMultiSelectValues };
