import { Prisma } from "@prisma/client";

const SENSITIVE_KEY_PATTERN =
  /(token|secret|password|authorization|cookie|session)/i;

function truncateText(value: string) {
  if (value.length <= 160) {
    return value;
  }

  return `${value.slice(0, 157)}...`;
}

function sanitizeValue(
  value: unknown,
  depth = 0,
): Prisma.InputJsonValue | null {
  if (value == null) {
    return null;
  }

  if (depth > 3) {
    return "[Truncated]";
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return typeof value === "string" ? truncateText(value) : value;
  }

  if (Array.isArray(value)) {
    return value
      .slice(0, 12)
      .map((item) => sanitizeValue(item, depth + 1)) as Prisma.InputJsonArray;
  }

  if (typeof value === "object") {
    const sanitizedEntries = Object.entries(value as Record<string, unknown>)
      .slice(0, 20)
      .map(([key, nestedValue]) => {
        if (SENSITIVE_KEY_PATTERN.test(key)) {
          return [key, "[REDACTED]"] as const;
        }

        return [key, sanitizeValue(nestedValue, depth + 1)] as const;
      });

    return Object.fromEntries(sanitizedEntries) as Prisma.InputJsonObject;
  }

  return String(value);
}

export function sanitizeLogMetadata(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return undefined;
  }

  return sanitizeValue(input) as Prisma.InputJsonObject;
}

export function buildSafeSyncErrorMessage(error: unknown) {
  if (error instanceof Error && error.message.trim().length > 0) {
    return truncateText(error.message);
  }

  return "The sync failed before any data was stored.";
}
