import { z } from "zod";

const postgresConnectionPattern = /^postgres(ql)?:\/\//;
const placeholderSecretPattern = /^replace-with-/i;

const serverEnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default(
      "development",
    ),
    NEXT_PUBLIC_APP_URL: z.string().url(),
    APP_NAME: z.string().min(1).default("Clutchgrid"),
    APP_RELEASE: z.string().trim().min(1).default("local-dev"),
    DATABASE_URL: z
      .string()
      .regex(
        postgresConnectionPattern,
        "DATABASE_URL must start with postgres:// or postgresql://",
      ),
    DIRECT_URL: z
      .string()
      .regex(
        postgresConnectionPattern,
        "DIRECT_URL must start with postgres:// or postgresql://",
      )
      .optional(),
    LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
    AUTH_SECRET: z.string().min(32),
    INTEGRATION_TOKEN_SECRET: z.string().min(32),
    SESSION_COOKIE_NAME: z.string().min(3).default("vio_session"),
    SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(30),
  })
  .superRefine((input, context) => {
    if (input.NODE_ENV !== "production") {
      return;
    }

    if (placeholderSecretPattern.test(input.AUTH_SECRET)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["AUTH_SECRET"],
        message: "AUTH_SECRET must be replaced before running in production.",
      });
    }

    if (placeholderSecretPattern.test(input.INTEGRATION_TOKEN_SECRET)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["INTEGRATION_TOKEN_SECRET"],
        message:
          "INTEGRATION_TOKEN_SECRET must be replaced before running in production.",
      });
    }
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(
  input: Record<string, string | undefined>,
): ServerEnv {
  return serverEnvSchema.parse(input);
}

let cachedEnv: ServerEnv | undefined;

export function getEnv(): ServerEnv {
  if (!cachedEnv) {
    cachedEnv = parseServerEnv(process.env);
  }

  return cachedEnv;
}

export const env = new Proxy({} as ServerEnv, {
  get(_target, property) {
    return getEnv()[property as keyof ServerEnv];
  },
}) as ServerEnv;
