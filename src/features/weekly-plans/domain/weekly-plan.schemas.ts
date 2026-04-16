import { z } from "zod";

import {
  weeklyPlanGoalDefinitions,
  type WeeklyPlanGoalKey,
} from "@/features/weekly-plans/domain/goal-library";

const weeklyPlanGoalKeyValues = weeklyPlanGoalDefinitions.map(
  (definition) => definition.key,
) as [WeeklyPlanGoalKey, ...WeeklyPlanGoalKey[]];

function normalizeMultiSelectValues(values: FormDataEntryValue[]) {
  return [...new Set(values.map(String))];
}

const optionalTrimmedText = z
  .string()
  .trim()
  .max(180, "Keep this under 180 characters.")
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();

export const weeklyPlanFocusSchema = z
  .object({
    selectedGoals: z
      .array(z.enum(weeklyPlanGoalKeyValues))
      .min(1, "Choose at least one improvement focus.")
      .max(3, "Choose up to three improvement focuses."),
    customFocusNote: optionalTrimmedText,
  })
  .superRefine((input, context) => {
    if (input.selectedGoals.length > 0 || input.customFocusNote) {
      return;
    }

    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["selectedGoals"],
      message: "Add at least one focus or a short custom note.",
    });
  });

export type WeeklyPlanFocusInput = z.infer<typeof weeklyPlanFocusSchema>;

export function parseWeeklyPlanFocusFormData(formData: FormData) {
  return weeklyPlanFocusSchema.safeParse({
    selectedGoals: normalizeMultiSelectValues(formData.getAll("selectedGoals")),
    customFocusNote: String(formData.get("customFocusNote") ?? ""),
  });
}

export const weeklyPlanCheckInFollowThroughValues = [
  "FULL",
  "PARTIAL",
  "NO",
] as const;

export const weeklyPlanCheckInMetricStatusValues = [
  "IMPROVED",
  "FLAT",
  "DECLINED",
  "UNSURE",
] as const;

export const weeklyPlanCheckInSchema = z.object({
  weeklyPlanId: z.string().trim().min(1),
  followThrough: z.enum(weeklyPlanCheckInFollowThroughValues, {
    errorMap: () => ({ message: "Choose how closely you followed the plan." }),
  }),
  targetMetricStatus: z.enum(weeklyPlanCheckInMetricStatusValues, {
    errorMap: () => ({ message: "Choose how the target metric moved." }),
  }),
  lingeringWeaknesses: z
    .array(z.enum(weeklyPlanGoalKeyValues))
    .max(3, "Choose up to three lingering weak spots."),
  reflectionNotes: z
    .string()
    .trim()
    .max(240, "Keep this under 240 characters.")
    .transform((value) => (value.length > 0 ? value : undefined))
    .optional(),
});

export type WeeklyPlanCheckInInput = z.infer<typeof weeklyPlanCheckInSchema>;

export function parseWeeklyPlanCheckInFormData(formData: FormData) {
  return weeklyPlanCheckInSchema.safeParse({
    weeklyPlanId: String(formData.get("weeklyPlanId") ?? ""),
    followThrough: String(formData.get("followThrough") ?? ""),
    targetMetricStatus: String(formData.get("targetMetricStatus") ?? ""),
    lingeringWeaknesses: normalizeMultiSelectValues(
      formData.getAll("lingeringWeaknesses"),
    ),
    reflectionNotes: String(formData.get("reflectionNotes") ?? ""),
  });
}

