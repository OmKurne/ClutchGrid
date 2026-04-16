const { mockedEnv } = vi.hoisted(() => ({
  mockedEnv: {
    env: {
      APP_NAME: "Clutchgrid",
      NODE_ENV: "test",
      APP_RELEASE: "test-release",
      LOG_LEVEL: "info",
    },
  },
}));

vi.mock("@/server/env", () => mockedEnv);

import {
  createStructuredLogEntry,
  logServerEvent,
} from "@/lib/observability/logger";

describe("structured logging", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("redacts sensitive fields and masks email-like values", () => {
    const entry = createStructuredLogEntry({
      level: "info",
      event: "imports.sync.completed",
      message: "Structured log test",
      data: {
        userEmail: "demo@valo.local",
        accessToken: "super-secret-token",
        nested: {
          password: "password-123",
          contactEmail: "anchor@valo.local",
        },
        notes: "x".repeat(260),
      },
    });

    expect(entry.data).toEqual({
      userEmail: "de***@valo.local",
      accessToken: "[REDACTED]",
      nested: {
        password: "[REDACTED]",
        contactEmail: "an***@valo.local",
      },
      notes: `${"x".repeat(237)}...`,
    });
  });

  it("returns a structured entry without writing to the console during tests", () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);

    const entry = logServerEvent({
      level: "info",
      event: "auth.sign_in.completed",
      message: "User signed in.",
      data: {
        actorUserId: "user-1",
      },
    });

    expect(entry).toMatchObject({
      level: "info",
      event: "auth.sign_in.completed",
      message: "User signed in.",
      environment: "test",
    });
    expect(infoSpy).not.toHaveBeenCalled();
  });
});
