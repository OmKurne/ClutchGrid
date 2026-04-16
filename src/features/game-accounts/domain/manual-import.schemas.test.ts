import {
  manualImportBatchSchema,
  parseManualImportPayload,
} from "@/features/game-accounts/domain/manual-import.schemas";

describe("manual import payload parsing", () => {
  it("accepts a valid batch payload", () => {
    const parsed = manualImportBatchSchema.safeParse({
      matches: [
        {
          matchId: "manual-bind-01",
          startedAt: "2026-03-28T14:15:00.000Z",
          map: "Bind",
          agent: "Omen",
          queueType: "COMPETITIVE",
          result: "WIN",
          scoreFor: 13,
          scoreAgainst: 10,
          kills: 20,
          deaths: 15,
          assists: 8,
          participants: [],
        },
      ],
    });

    expect(parsed.success).toBe(true);

    if (parsed.success) {
      expect(parsed.data.matches[0]?.matchId).toBe("manual-bind-01");
    }
  });

  it("returns a field-shaped validation error for invalid JSON", () => {
    const parsed = parseManualImportPayload("{not-valid-json");

    expect(parsed.success).toBe(false);

    if (!parsed.success) {
      expect(parsed.error.flatten().fieldErrors.payload?.[0]).toMatch(
        /valid JSON/i,
      );
    }
  });

  it("maps schema-level payload issues onto the payload field", () => {
    const parsed = parseManualImportPayload(
      JSON.stringify({
        matches: [
          {
            matchId: "manual-bind-02",
            startedAt: "2026-03-28T14:15:00.000Z",
            map: "Bind",
            agent: "Omen",
            queueType: "COMPETITIVE",
            result: "WIN",
            scoreFor: 10,
            scoreAgainst: 13,
            kills: 20,
            deaths: 15,
            assists: 8,
            participants: [],
          },
        ],
      }),
    );

    expect(parsed.success).toBe(false);

    if (!parsed.success) {
      expect(parsed.error.flatten().fieldErrors.payload?.[0]).toMatch(
        /matches\[0\]\.result/i,
      );
    }
  });
});
