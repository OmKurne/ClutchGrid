import {
  createMatchHistorySummary,
  formatQueueTypeLabel,
  parseMatchHistoryFilters,
} from "@/features/dashboard/domain/match-history";

function buildMatch(input: {
  id: string;
  startedAt: string;
  map: string;
  agent: string;
  result: "WIN" | "LOSS" | "DRAW";
  kills: number;
  deaths: number;
  assists: number;
  averageCombatScore: number | null;
}) {
  return {
    ...input,
    startedAt: new Date(input.startedAt),
  };
}

describe("match history filters", () => {
  it("parses valid dashboard filters and derives date bounds", () => {
    const parsed = parseMatchHistoryFilters({
      map: "Ascent",
      agent: "Omen",
      queueType: "COMPETITIVE",
      result: "WIN",
      from: "2026-03-01",
      to: "2026-03-31",
    });

    expect(parsed.values).toEqual({
      map: "Ascent",
      agent: "Omen",
      queueType: "COMPETITIVE",
      result: "WIN",
      from: "2026-03-01",
      to: "2026-03-31",
    });
    expect(parsed.activeFilterCount).toBe(6);
    expect(parsed.fromDate?.toISOString()).toBe("2026-03-01T00:00:00.000Z");
    expect(parsed.toDate?.toISOString()).toBe("2026-03-31T23:59:59.999Z");
  });

  it("returns filter errors for invalid date windows", () => {
    const parsed = parseMatchHistoryFilters({
      from: "2026-03-31",
      to: "2026-03-01",
    });

    expect(parsed.errors[0]).toMatch(/End date must be on or after the start date/i);
    expect(parsed.activeFilterCount).toBe(0);
  });

  it("preserves valid filters when one filter input is invalid", () => {
    const parsed = parseMatchHistoryFilters({
      map: "Ascent",
      queueType: "COMPETITIVE",
      to: "2026/03/31",
    });

    expect(parsed.values.map).toBe("Ascent");
    expect(parsed.values.queueType).toBe("COMPETITIVE");
    expect(parsed.values.to).toBeUndefined();
    expect(parsed.activeFilterCount).toBe(2);
    expect(parsed.hasActiveFilters).toBe(true);
    expect(parsed.errors[0]).toMatch(/Use YYYY-MM-DD/i);
  });
});

describe("match history summary", () => {
  it("computes best and worst maps and recent form from the current sample", () => {
    const summary = createMatchHistorySummary([
      buildMatch({
        id: "1",
        startedAt: "2026-03-29T18:00:00.000Z",
        map: "Ascent",
        agent: "Omen",
        result: "WIN",
        kills: 22,
        deaths: 14,
        assists: 8,
        averageCombatScore: 240,
      }),
      buildMatch({
        id: "2",
        startedAt: "2026-03-28T18:00:00.000Z",
        map: "Ascent",
        agent: "Omen",
        result: "WIN",
        kills: 19,
        deaths: 15,
        assists: 10,
        averageCombatScore: 221,
      }),
      buildMatch({
        id: "3",
        startedAt: "2026-03-27T18:00:00.000Z",
        map: "Bind",
        agent: "Sova",
        result: "LOSS",
        kills: 14,
        deaths: 18,
        assists: 6,
        averageCombatScore: 171,
      }),
      buildMatch({
        id: "4",
        startedAt: "2026-03-26T18:00:00.000Z",
        map: "Bind",
        agent: "Sova",
        result: "LOSS",
        kills: 16,
        deaths: 19,
        assists: 7,
        averageCombatScore: 165,
      }),
      buildMatch({
        id: "5",
        startedAt: "2026-03-25T18:00:00.000Z",
        map: "Lotus",
        agent: "Cypher",
        result: "WIN",
        kills: 18,
        deaths: 13,
        assists: 11,
        averageCombatScore: 205,
      }),
      buildMatch({
        id: "6",
        startedAt: "2026-03-24T18:00:00.000Z",
        map: "Lotus",
        agent: "Cypher",
        result: "LOSS",
        kills: 11,
        deaths: 17,
        assists: 8,
        averageCombatScore: 162,
      }),
    ]);

    expect(summary.winRate.value).toBe(50);
    expect(summary.bestMaps[0]?.label).toBe("Ascent");
    expect(summary.worstMaps[0]?.label).toBe("Bind");
    expect(summary.bestAgents[0]?.label).toBe("Omen");
    expect(summary.worstAgents[0]?.label).toBe("Sova");
    expect(summary.recentForm.label).toBe("Building sample");
  });

  it("avoids duplicating best and worst buckets when the sample is small", () => {
    const summary = createMatchHistorySummary([
      buildMatch({
        id: "1",
        startedAt: "2026-03-29T18:00:00.000Z",
        map: "Ascent",
        agent: "Omen",
        result: "WIN",
        kills: 22,
        deaths: 14,
        assists: 8,
        averageCombatScore: 240,
      }),
      buildMatch({
        id: "2",
        startedAt: "2026-03-28T18:00:00.000Z",
        map: "Bind",
        agent: "Sova",
        result: "LOSS",
        kills: 14,
        deaths: 18,
        assists: 6,
        averageCombatScore: 171,
      }),
    ]);

    expect(summary.bestMaps.map((item) => item.label)).toEqual(["Ascent"]);
    expect(summary.worstMaps.map((item) => item.label)).toEqual(["Bind"]);
    expect(summary.bestAgents.map((item) => item.label)).toEqual(["Omen"]);
    expect(summary.worstAgents.map((item) => item.label)).toEqual(["Sova"]);
  });

  it("does not treat missing ACS as a negative trend signal", () => {
    const summary = createMatchHistorySummary([
      buildMatch({
        id: "1",
        startedAt: "2026-03-30T18:00:00.000Z",
        map: "Ascent",
        agent: "Omen",
        result: "WIN",
        kills: 20,
        deaths: 15,
        assists: 9,
        averageCombatScore: null,
      }),
      buildMatch({
        id: "2",
        startedAt: "2026-03-29T18:00:00.000Z",
        map: "Ascent",
        agent: "Omen",
        result: "WIN",
        kills: 19,
        deaths: 16,
        assists: 10,
        averageCombatScore: null,
      }),
      buildMatch({
        id: "3",
        startedAt: "2026-03-28T18:00:00.000Z",
        map: "Bind",
        agent: "Omen",
        result: "LOSS",
        kills: 14,
        deaths: 18,
        assists: 6,
        averageCombatScore: null,
      }),
      buildMatch({
        id: "4",
        startedAt: "2026-03-27T18:00:00.000Z",
        map: "Bind",
        agent: "Omen",
        result: "WIN",
        kills: 18,
        deaths: 14,
        assists: 8,
        averageCombatScore: null,
      }),
      buildMatch({
        id: "5",
        startedAt: "2026-03-26T18:00:00.000Z",
        map: "Lotus",
        agent: "Omen",
        result: "LOSS",
        kills: 13,
        deaths: 17,
        assists: 5,
        averageCombatScore: null,
      }),
      buildMatch({
        id: "6",
        startedAt: "2026-03-25T18:00:00.000Z",
        map: "Lotus",
        agent: "Omen",
        result: "WIN",
        kills: 22,
        deaths: 13,
        assists: 7,
        averageCombatScore: 212,
      }),
      buildMatch({
        id: "7",
        startedAt: "2026-03-24T18:00:00.000Z",
        map: "Ascent",
        agent: "Omen",
        result: "WIN",
        kills: 21,
        deaths: 15,
        assists: 9,
        averageCombatScore: 208,
      }),
      buildMatch({
        id: "8",
        startedAt: "2026-03-23T18:00:00.000Z",
        map: "Ascent",
        agent: "Omen",
        result: "LOSS",
        kills: 16,
        deaths: 17,
        assists: 6,
        averageCombatScore: 194,
      }),
      buildMatch({
        id: "9",
        startedAt: "2026-03-22T18:00:00.000Z",
        map: "Bind",
        agent: "Omen",
        result: "WIN",
        kills: 18,
        deaths: 14,
        assists: 8,
        averageCombatScore: 206,
      }),
      buildMatch({
        id: "10",
        startedAt: "2026-03-21T18:00:00.000Z",
        map: "Bind",
        agent: "Omen",
        result: "LOSS",
        kills: 15,
        deaths: 18,
        assists: 5,
        averageCombatScore: 188,
      }),
    ]);

    expect(summary.recentForm.label).toBe("Holding steady");
  });
});

describe("queue type formatting", () => {
  it("formats enum-like queue labels for the dashboard", () => {
    expect(formatQueueTypeLabel("TEAM_DEATHMATCH")).toBe("Team Deathmatch");
  });
});
