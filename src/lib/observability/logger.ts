import { env } from "@/server/env";

type LogLevel = "debug" | "info" | "warn" | "error";

interface LogData {
  [key: string]: unknown;
}

export interface ServerLogInput {
  level: LogLevel;
  event: string;
  message: string;
  data?: LogData;
}

export interface StructuredLogEntry {
  timestamp: string;
  level: LogLevel;
  event: string;
  message: string;
  appName: string;
  environment: string;
  release: string;
  data?: LogData;
}

const logPriority: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const sensitiveKeyPattern =
  /pass(word)?|secret|token|cookie|authorization|payload|credential/i;

function maskEmail(value: string) {
  const [localPart, domain] = value.split("@");

  if (!localPart || !domain) {
    return value;
  }

  if (localPart.length <= 2) {
    return `***@${domain}`;
  }

  return `${localPart.slice(0, 2)}***@${domain}`;
}

function sanitizeLogValue(value: unknown, key?: string): unknown {
  if (key && sensitiveKeyPattern.test(key)) {
    return "[REDACTED]";
  }

  if (typeof value === "string") {
    if (key?.toLowerCase().includes("email")) {
      return maskEmail(value);
    }

    return value.length > 240 ? `${value.slice(0, 237)}...` : value;
  }

  if (Array.isArray(value)) {
    return value.map((entry) => sanitizeLogValue(entry));
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([entryKey, entryValue]) => [
        entryKey,
        sanitizeLogValue(entryValue, entryKey),
      ]),
    );
  }

  return value;
}

function shouldWriteLog(level: LogLevel) {
  return logPriority[level] >= logPriority[env.LOG_LEVEL];
}

function getConsoleMethod(level: LogLevel) {
  if (level === "error") {
    return console.error;
  }

  if (level === "warn") {
    return console.warn;
  }

  if (level === "debug") {
    return console.debug;
  }

  return console.info;
}

export function createStructuredLogEntry(
  input: ServerLogInput,
): StructuredLogEntry {
  return {
    timestamp: new Date().toISOString(),
    level: input.level,
    event: input.event,
    message: input.message,
    appName: env.APP_NAME,
    environment: env.NODE_ENV,
    release: env.APP_RELEASE,
    ...(input.data ? { data: sanitizeLogValue(input.data) as LogData } : {}),
  };
}

export function logServerEvent(input: ServerLogInput) {
  const entry = createStructuredLogEntry(input);

  if (env.NODE_ENV !== "test" && shouldWriteLog(input.level)) {
    getConsoleMethod(input.level)(JSON.stringify(entry));
  }

  return entry;
}
