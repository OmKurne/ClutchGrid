import { z } from "zod";

import { rankBandValues } from "@/features/profile/domain/profile-options";

const queueTypeValues = [
  "COMPETITIVE",
  "UNRATED",
  "SWIFTPLAY",
  "PREMIER",
  "CUSTOM",
  "TEAM_DEATHMATCH",
  "OTHER",
] as const;

const matchResultValues = ["WIN", "LOSS", "DRAW"] as const;

const manualImportParticipantSchema = z.object({
  playerHandle: z
    .string()
    .trim()
    .min(3, "Participant handle must be at least 3 characters.")
    .max(32, "Participant handle must be 32 characters or fewer."),
  teamLabel: z
    .string()
    .trim()
    .min(1, "Team label is required.")
    .max(16, "Team label must be 16 characters or fewer."),
  agent: z
    .string()
    .trim()
    .min(2, "Participant agent is required.")
    .max(24, "Participant agent must be 24 characters or fewer."),
  rankBand: z.enum(rankBandValues).optional(),
  kills: z.coerce.number().int().min(0).max(99),
  deaths: z.coerce.number().int().min(0).max(99),
  assists: z.coerce.number().int().min(0).max(99),
  averageCombatScore: z.coerce.number().int().min(0).max(999).optional(),
  isPremade: z.coerce.boolean().optional().default(false),
});

const manualImportMatchSchema = z.object({
  matchId: z
    .string()
    .trim()
    .min(3, "Match id must be at least 3 characters.")
    .max(64, "Match id must be 64 characters or fewer."),
  startedAt: z.coerce.date(),
  sourceCapturedAt: z.coerce.date().optional(),
  map: z
    .string()
    .trim()
    .min(2, "Map is required.")
    .max(32, "Map must be 32 characters or fewer."),
  agent: z
    .string()
    .trim()
    .min(2, "Agent is required.")
    .max(24, "Agent must be 24 characters or fewer."),
  queueType: z.enum(queueTypeValues, {
    errorMap: () => ({ message: "Choose a supported queue type." }),
  }),
  result: z.enum(matchResultValues, {
    errorMap: () => ({ message: "Choose a supported match result." }),
  }),
  scoreFor: z.coerce.number().int().min(0).max(30),
  scoreAgainst: z.coerce.number().int().min(0).max(30),
  kills: z.coerce.number().int().min(0).max(99),
  deaths: z.coerce.number().int().min(0).max(99),
  assists: z.coerce.number().int().min(0).max(99),
  averageCombatScore: z.coerce.number().int().min(0).max(999).optional(),
  headshotPercentage: z.coerce.number().min(0).max(100).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  participants: z
    .array(manualImportParticipantSchema)
    .max(10, "Use at most 10 participant snapshots.")
    .default([]),
}).superRefine((match, context) => {
  if (match.result === "WIN" && match.scoreFor <= match.scoreAgainst) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["result"],
      message: "Wins must have a higher score than losses.",
    });
  }

  if (match.result === "LOSS" && match.scoreFor >= match.scoreAgainst) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["result"],
      message: "Losses must have a lower score than wins.",
    });
  }

  if (match.result === "DRAW" && match.scoreFor !== match.scoreAgainst) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["result"],
      message: "Draws must use matching team scores.",
    });
  }
});

const manualImportMatchesSchema = z
  .array(manualImportMatchSchema)
  .min(1, "Import at least one match.")
  .max(20, "Import up to 20 matches at a time.");

export const manualImportBatchSchema = z.union([
  manualImportMatchesSchema.transform((matches) => ({ matches })),
  z.object({
    matches: manualImportMatchesSchema,
  }),
]);

export const manualImportTextSchema = z.object({
  linkedAccountId: z.string().trim().min(1, "Choose a manual import account."),
  payload: z.string().trim().min(2, "Paste a valid JSON payload."),
});

export type ManualImportBatch = z.infer<typeof manualImportBatchSchema>;
export type ManualImportMatch = ManualImportBatch["matches"][number];
export type ManualImportTextInput = z.infer<typeof manualImportTextSchema>;

export const manualImportSamplePayload = JSON.stringify(
  {
    matches: [
      {
        matchId: "manual-ascent-2026-03-28-1",
        startedAt: "2026-03-28T14:15:00.000Z",
        sourceCapturedAt: "2026-03-28T16:00:00.000Z",
        map: "Ascent",
        agent: "Omen",
        queueType: "COMPETITIVE",
        result: "WIN",
        scoreFor: 13,
        scoreAgainst: 9,
        kills: 21,
        deaths: 14,
        assists: 11,
        averageCombatScore: 228,
        headshotPercentage: 26.4,
        metadata: {
          notes: "Imported from local JSON export",
        },
        participants: [
          {
            playerHandle: "DemoController#AP",
            teamLabel: "ALLY",
            agent: "Omen",
            rankBand: "GOLD",
            kills: 21,
            deaths: 14,
            assists: 11,
            averageCombatScore: 228,
            isPremade: true,
          },
          {
            playerHandle: "EntryPair#AP",
            teamLabel: "ALLY",
            agent: "Jett",
            kills: 17,
            deaths: 16,
            assists: 5,
          },
        ],
      },
    ],
  },
  null,
  2,
);

export function parseManualImportTextFormData(formData: FormData) {
  return manualImportTextSchema.safeParse({
    linkedAccountId: formData.get("linkedAccountId"),
    payload: formData.get("payload"),
  });
}

function createPayloadFieldError(message: string) {
  return {
    success: false,
    error: new z.ZodError([
      {
        code: z.ZodIssueCode.custom,
        path: ["payload"],
        message,
      },
    ]),
  } as const;
}

function formatIssuePath(path: (string | number)[]) {
  if (path.length === 0) {
    return "payload";
  }

  return path.reduce<string>((formatted, segment) => {
    if (typeof segment === "number") {
      return `${formatted}[${segment}]`;
    }

    if (formatted.length === 0) {
      return segment;
    }

    return `${formatted}.${segment}`;
  }, "");
}

export function parseManualImportPayload(payload: string) {
  try {
    const parsedJson = JSON.parse(payload) as unknown;
    const parsedPayload = manualImportBatchSchema.safeParse(parsedJson);

    if (parsedPayload.success) {
      return parsedPayload;
    }

    const firstIssue = parsedPayload.error.issues[0];

    if (!firstIssue) {
      return createPayloadFieldError(
        "The payload does not match the expected manual import shape.",
      );
    }

    const issuePath = formatIssuePath(firstIssue.path);
    const issueMessage =
      issuePath === "payload"
        ? firstIssue.message
        : `Issue at ${issuePath}: ${firstIssue.message}`;

    return createPayloadFieldError(issueMessage);
  } catch {
    return createPayloadFieldError("Paste valid JSON before importing.");
  }
}
