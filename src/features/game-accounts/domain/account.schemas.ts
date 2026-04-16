import { z } from "zod";

import { regionValues } from "@/features/profile/domain/profile-options";

export const mockRiotLinkSchema = z.object({
  gameName: z
    .string()
    .trim()
    .min(3, "Game name must be at least 3 characters.")
    .max(16, "Game name must be 16 characters or fewer."),
  tagLine: z
    .string()
    .trim()
    .min(2, "Tag line must be at least 2 characters.")
    .max(5, "Tag line must be 5 characters or fewer.")
    .regex(/^[a-zA-Z0-9]+$/, "Tag line can only include letters and numbers."),
  region: z.enum(regionValues, {
    errorMap: () => ({ message: "Choose the region this account belongs to." }),
  }),
});

export const manualLinkedAccountSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(3, "Account label must be at least 3 characters.")
    .max(40, "Account label must be 40 characters or fewer."),
  region: z
    .enum(regionValues, {
      errorMap: () => ({ message: "Choose the region this account belongs to." }),
    })
    .optional(),
});

export const linkedAccountSyncSchema = z.object({
  linkedAccountId: z.string().trim().min(1, "Choose an account to sync."),
  limit: z.coerce.number().int().min(1).max(20).default(5),
});

export type MockRiotLinkInput = z.infer<typeof mockRiotLinkSchema>;
export type ManualLinkedAccountInput = z.infer<typeof manualLinkedAccountSchema>;
export type LinkedAccountSyncInput = z.infer<typeof linkedAccountSyncSchema>;

export function parseMockRiotLinkFormData(formData: FormData) {
  return mockRiotLinkSchema.safeParse({
    gameName: formData.get("gameName"),
    tagLine: formData.get("tagLine"),
    region: formData.get("region"),
  });
}

export function parseManualLinkedAccountFormData(formData: FormData) {
  const regionValue = formData.get("region");

  return manualLinkedAccountSchema.safeParse({
    displayName: formData.get("displayName"),
    region:
      typeof regionValue === "string" && regionValue.trim().length > 0
        ? regionValue
        : undefined,
  });
}

export function parseLinkedAccountSyncFormData(formData: FormData) {
  return linkedAccountSyncSchema.safeParse({
    linkedAccountId: formData.get("linkedAccountId"),
    limit: formData.get("limit"),
  });
}
