import { VodReviewSourceType } from "@prisma/client";
import { z } from "zod";

import {
  VOD_REVIEW_LIMITS,
  vodReviewSourceTypeValues,
  vodReviewTagValues,
} from "./constants";

type SearchParamValue = string | string[] | undefined;

function getFirstSearchParamValue(value: SearchParamValue) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function parseOptionalIntegerField(value: FormDataEntryValue | null) {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmedValue = value.trim();

  if (!trimmedValue) {
    return undefined;
  }

  return Number(trimmedValue);
}

function parseOptionalFormField(value: FormDataEntryValue | null) {
  return value === null ? undefined : value;
}

export function parseTimestampInput(value: string) {
  const trimmedValue = value.trim();

  if (!trimmedValue) {
    return null;
  }

  if (/^\d+$/.test(trimmedValue)) {
    const seconds = Number(trimmedValue);

    return Number.isInteger(seconds) && seconds >= 0 ? seconds : null;
  }

  const parts = trimmedValue.split(":").map((part) => part.trim());

  if (parts.some((part) => !/^\d+$/.test(part))) {
    return null;
  }

  if (parts.length === 2) {
    const minutes = Number(parts[0]);
    const seconds = Number(parts[1]);

    if (!Number.isInteger(minutes) || !Number.isInteger(seconds) || seconds >= 60) {
      return null;
    }

    return minutes * 60 + seconds;
  }

  if (parts.length === 3) {
    const hours = Number(parts[0]);
    const minutes = Number(parts[1]);
    const seconds = Number(parts[2]);

    if (
      !Number.isInteger(hours) ||
      !Number.isInteger(minutes) ||
      !Number.isInteger(seconds) ||
      minutes >= 60 ||
      seconds >= 60
    ) {
      return null;
    }

    return hours * 3600 + minutes * 60 + seconds;
  }

  return null;
}

const optionalMapField = z
  .string()
  .trim()
  .max(
    VOD_REVIEW_LIMITS.mapMaxLength,
    `Keep the map label under ${VOD_REVIEW_LIMITS.mapMaxLength} characters.`,
  )
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();

const optionalSourceUrlField = z
  .string()
  .trim()
  .max(
    VOD_REVIEW_LIMITS.sourceUrlMaxLength,
    `Keep the video link under ${VOD_REVIEW_LIMITS.sourceUrlMaxLength} characters.`,
  )
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();

const optionalIdentifierField = z
  .string()
  .trim()
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();

export const createVodReviewSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(
        VOD_REVIEW_LIMITS.titleMinLength,
        `Title must be at least ${VOD_REVIEW_LIMITS.titleMinLength} characters.`,
      )
      .max(
        VOD_REVIEW_LIMITS.titleMaxLength,
        `Title must be ${VOD_REVIEW_LIMITS.titleMaxLength} characters or fewer.`,
      ),
    matchId: optionalIdentifierField,
    map: optionalMapField,
    sourceType: z.enum(vodReviewSourceTypeValues, {
      errorMap: () => ({ message: "Choose a supported video source type." }),
    }),
    sourceUrl: optionalSourceUrlField,
    durationSeconds: z
      .number()
      .int("Duration must be a whole number of seconds.")
      .min(0, "Duration cannot be negative.")
      .optional(),
  })
  .superRefine((input, context) => {
    if (!input.matchId && !input.map) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["map"],
        message: "Choose a linked match or provide a map focus.",
      });
    }

    if (input.sourceType === VodReviewSourceType.UPLOADED_ASSET) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sourceType"],
        message: "Uploaded assets are not enabled yet. Use an external link for now.",
      });
    }

    if (input.sourceType === VodReviewSourceType.EXTERNAL_LINK) {
      if (!input.sourceUrl) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["sourceUrl"],
          message: "Add a shareable external video link.",
        });
        return;
      }

      const parsedUrl = z.string().url("Enter a valid URL.").safeParse(input.sourceUrl);

      if (!parsedUrl.success) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["sourceUrl"],
          message: parsedUrl.error.issues[0]?.message ?? "Enter a valid URL.",
        });
      }
    }
  });

export const saveVodAnnotationSchema = z.object({
  reviewId: z.string().trim().min(1, "Choose a review session."),
  annotationId: optionalIdentifierField,
  timestamp: z
    .string()
    .trim()
    .min(1, "Add a timestamp like 1:24 or 01:24.")
    .refine((value) => parseTimestampInput(value) != null, {
      message: "Use seconds, mm:ss, or h:mm:ss.",
    }),
  tag: z.enum(vodReviewTagValues, {
    errorMap: () => ({ message: "Choose a mistake tag." }),
  }),
  note: z
    .string()
    .trim()
    .min(2, "Add at least a short review note.")
    .max(
      VOD_REVIEW_LIMITS.noteMaxLength,
      `Keep the note under ${VOD_REVIEW_LIMITS.noteMaxLength} characters.`,
    ),
});

export const shareVodReviewSchema = z.object({
  reviewId: z.string().trim().min(1, "Choose a review session."),
  collaboratorUserId: z.string().trim().min(1, "Choose a teammate to share with."),
});

export interface VodReviewDetailSearchParams {
  tag?: SearchParamValue;
}

export interface ParsedVodReviewDetailFilters {
  selectedTag?: (typeof vodReviewTagValues)[number] | undefined;
  errors: string[];
}

export type CreateVodReviewInput = z.infer<typeof createVodReviewSchema>;
export type SaveVodAnnotationInput = z.infer<typeof saveVodAnnotationSchema> & {
  timestampSeconds: number;
};
export type ShareVodReviewInput = z.infer<typeof shareVodReviewSchema>;

export function parseCreateVodReviewFormData(formData: FormData) {
  const parsed = createVodReviewSchema.safeParse({
    title: formData.get("title"),
    matchId: parseOptionalFormField(formData.get("matchId")),
    map: parseOptionalFormField(formData.get("map")),
    sourceType: formData.get("sourceType"),
    sourceUrl: parseOptionalFormField(formData.get("sourceUrl")),
    durationSeconds: parseOptionalIntegerField(formData.get("durationSeconds")),
  });

  return parsed;
}

export function parseSaveVodAnnotationFormData(formData: FormData) {
  const parsed = saveVodAnnotationSchema.safeParse({
    reviewId: formData.get("reviewId"),
    annotationId: parseOptionalFormField(formData.get("annotationId")),
    timestamp: formData.get("timestamp"),
    tag: formData.get("tag"),
    note: formData.get("note"),
  });

  if (!parsed.success) {
    return parsed;
  }

  const timestampSeconds = parseTimestampInput(parsed.data.timestamp);

  if (timestampSeconds == null) {
    return {
      success: false as const,
      error: new z.ZodError([
        {
          code: z.ZodIssueCode.custom,
          path: ["timestamp"],
          message: "Use seconds, mm:ss, or h:mm:ss.",
        },
      ]),
    };
  }

  return {
    success: true as const,
    data: {
      ...parsed.data,
      timestampSeconds,
    },
  };
}

export function parseShareVodReviewFormData(formData: FormData) {
  return shareVodReviewSchema.safeParse({
    reviewId: formData.get("reviewId"),
    collaboratorUserId: formData.get("collaboratorUserId"),
  });
}

export function parseVodReviewDetailSearchParams(
  input: VodReviewDetailSearchParams,
): ParsedVodReviewDetailFilters {
  const rawTag = getFirstSearchParamValue(input.tag);
  const parsedTag = z.enum(vodReviewTagValues).optional().safeParse(rawTag);

  if (!parsedTag.success) {
    return {
      selectedTag: undefined,
      errors: ["Tag filter is invalid."],
    };
  }

  return {
    selectedTag: parsedTag.data,
    errors: [],
  };
}
