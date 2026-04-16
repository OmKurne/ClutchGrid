import {
  ANALYTICS_SAMPLE_THRESHOLDS,
  ANALYTICS_WINDOWS,
} from "@/features/analytics/domain/constants";
import {
  calculateMatchMetrics,
  detectBadMapInsight,
  detectInconsistentKdInsight,
  detectPoorRecentFormInsight,
  detectWeakAgentInsight,
  generateDeterministicInsights,
  hasMinimumSampleSize,
  type AnalyticsMatchInput,
} from "@/features/analytics/domain/rules";

function createMatch(
  index: number,
  input: Partial<AnalyticsMatchInput> &
    Pick<AnalyticsMatchInput, "map" | "agent" | "result" | "kills" | "deaths" | "assists">,
): AnalyticsMatchInput {
  return {
    id: input.id ?? `match-${index}`,
    startedAt:
      input.startedAt ??
      new Date(Date.UTC(2026, 2, 30 - index, 18, 0, 0)),
    map: input.map,
    agent: input.agent,
    result: input.result,
    kills: input.kills,
    deaths: input.deaths,
    assists: input.assists,
    averageCombatScore: input.averageCombatScore ?? null,
  };
}

describe("analytics metric helpers", () => {
  it("calculates stable window metrics from imported matches", () => {
    const metrics = calculateMatchMetrics([
      createMatch(1, {
        map: "Ascent",
        agent: "Omen",
        result: "WIN",
        kills: 20,
        deaths: 10,
        assists: 8,
        averageCombatScore: 230,
      }),
      createMatch(2, {
        map: "Bind",
        agent: "Omen",
        result: "LOSS",
        kills: 12,
        deaths: 18,
        assists: 6,
        averageCombatScore: 180,
      }),
    ]);

    expect(metrics).toEqual({
      matchCount: 2,
      winRate: 0.5,
      kdRatio: 1.14,
      averageCombatScore: 205,
      kdStandardDeviation: 0.67,
      lowKdMatchCount: 1,
      highKdMatchCount: 1,
      lowestKd: 0.67,
      highestKd: 2,
    });
  });
});

describe("deterministic analytics detectors", () => {
  it("detects a bad map versus the rolling baseline", () => {
    const matches = [
      createMatch(1, {
        map: "Split",
        agent: "Omen",
        result: "LOSS",
        kills: 11,
        deaths: 18,
        assists: 7,
        averageCombatScore: 170,
      }),
      createMatch(2, {
        map: "Split",
        agent: "Omen",
        result: "LOSS",
        kills: 10,
        deaths: 17,
        assists: 6,
        averageCombatScore: 166,
      }),
      createMatch(3, {
        map: "Split",
        agent: "Brimstone",
        result: "LOSS",
        kills: 9,
        deaths: 16,
        assists: 8,
        averageCombatScore: 161,
      }),
      createMatch(4, {
        map: "Split",
        agent: "Brimstone",
        result: "WIN",
        kills: 14,
        deaths: 16,
        assists: 9,
        averageCombatScore: 182,
      }),
      createMatch(5, {
        map: "Split",
        agent: "Omen",
        result: "LOSS",
        kills: 12,
        deaths: 19,
        assists: 7,
        averageCombatScore: 174,
      }),
      createMatch(6, {
        map: "Split",
        agent: "Brimstone",
        result: "LOSS",
        kills: 8,
        deaths: 15,
        assists: 6,
        averageCombatScore: 158,
      }),
      ...Array.from({ length: 14 }, (_, offset) =>
        createMatch(offset + 7, {
          map: offset % 2 === 0 ? "Ascent" : "Lotus",
          agent: offset % 3 === 0 ? "Omen" : "Cypher",
          result: offset < 9 ? "WIN" : "LOSS",
          kills: 19 + (offset % 3),
          deaths: 13 + (offset % 2),
          assists: 8 + (offset % 4),
          averageCombatScore: 220 + offset,
        }),
      ),
    ];

    const insight = detectBadMapInsight(matches);

    expect(insight).toMatchObject({
      kind: "bad_map",
      title: "Split is currently dragging down your results",
    });
    expect(insight?.evidence).toContain("6 recent matches on Split");
    expect(insight?.recommendation).toContain("Reduce queue exposure on Split");
  });

  it("detects a weak agent versus the rolling baseline", () => {
    const matches = [
      createMatch(1, {
        map: "Ascent",
        agent: "Phoenix",
        result: "LOSS",
        kills: 12,
        deaths: 18,
        assists: 5,
        averageCombatScore: 181,
      }),
      createMatch(2, {
        map: "Bind",
        agent: "Phoenix",
        result: "LOSS",
        kills: 10,
        deaths: 17,
        assists: 6,
        averageCombatScore: 170,
      }),
      createMatch(3, {
        map: "Lotus",
        agent: "Phoenix",
        result: "WIN",
        kills: 13,
        deaths: 17,
        assists: 7,
        averageCombatScore: 178,
      }),
      createMatch(4, {
        map: "Ascent",
        agent: "Phoenix",
        result: "LOSS",
        kills: 11,
        deaths: 19,
        assists: 4,
        averageCombatScore: 165,
      }),
      ...Array.from({ length: 16 }, (_, offset) =>
        createMatch(offset + 5, {
          map: offset % 2 === 0 ? "Ascent" : "Lotus",
          agent: offset % 2 === 0 ? "Omen" : "Cypher",
          result: offset < 11 ? "WIN" : "LOSS",
          kills: 20 + (offset % 4),
          deaths: 12 + (offset % 3),
          assists: 8 + (offset % 4),
          averageCombatScore: 224 + offset,
        }),
      ),
    ];

    const insight = detectWeakAgentInsight(matches);

    expect(insight).toMatchObject({
      kind: "weak_agent",
      title: "Phoenix is underperforming in your current pool",
    });
    expect(insight?.evidence).toContain("4 recent matches on Phoenix");
  });

  it("detects inconsistent K/D when recent volatility is above baseline", () => {
    const matches = [
      createMatch(1, {
        map: "Ascent",
        agent: "Omen",
        result: "LOSS",
        kills: 9,
        deaths: 18,
        assists: 4,
        averageCombatScore: 168,
      }),
      createMatch(2, {
        map: "Bind",
        agent: "Omen",
        result: "WIN",
        kills: 27,
        deaths: 15,
        assists: 7,
        averageCombatScore: 262,
      }),
      createMatch(3, {
        map: "Lotus",
        agent: "Omen",
        result: "LOSS",
        kills: 8,
        deaths: 17,
        assists: 6,
        averageCombatScore: 160,
      }),
      createMatch(4, {
        map: "Split",
        agent: "Omen",
        result: "WIN",
        kills: 24,
        deaths: 14,
        assists: 10,
        averageCombatScore: 250,
      }),
      createMatch(5, {
        map: "Ascent",
        agent: "Omen",
        result: "LOSS",
        kills: 10,
        deaths: 18,
        assists: 5,
        averageCombatScore: 171,
      }),
      createMatch(6, {
        map: "Bind",
        agent: "Omen",
        result: "WIN",
        kills: 25,
        deaths: 16,
        assists: 8,
        averageCombatScore: 247,
      }),
      createMatch(7, {
        map: "Lotus",
        agent: "Omen",
        result: "LOSS",
        kills: 11,
        deaths: 19,
        assists: 6,
        averageCombatScore: 169,
      }),
      createMatch(8, {
        map: "Split",
        agent: "Omen",
        result: "WIN",
        kills: 26,
        deaths: 15,
        assists: 9,
        averageCombatScore: 255,
      }),
      ...Array.from({ length: 12 }, (_, offset) =>
        createMatch(offset + 9, {
          map: offset % 2 === 0 ? "Ascent" : "Bind",
          agent: "Omen",
          result: offset < 7 ? "WIN" : "LOSS",
          kills: 17 + (offset % 2),
          deaths: 15 + (offset % 2),
          assists: 7 + (offset % 3),
          averageCombatScore: 210 + (offset % 5),
        }),
      ),
    ];

    const insight = detectInconsistentKdInsight(matches);

    expect(insight).toMatchObject({
      kind: "inconsistent_kd",
      title: "Your recent K/D is swinging more than your normal baseline",
    });
    expect(insight?.payload).toMatchObject({
      lowKdMatchCount: 4,
      highKdMatchCount: 4,
    });
  });

  it("detects poor recent form against the previous rolling window", () => {
    const matches = [
      createMatch(1, {
        map: "Ascent",
        agent: "Omen",
        result: "LOSS",
        kills: 11,
        deaths: 18,
        assists: 6,
        averageCombatScore: 170,
      }),
      createMatch(2, {
        map: "Bind",
        agent: "Omen",
        result: "LOSS",
        kills: 10,
        deaths: 17,
        assists: 5,
        averageCombatScore: 168,
      }),
      createMatch(3, {
        map: "Lotus",
        agent: "Omen",
        result: "WIN",
        kills: 14,
        deaths: 18,
        assists: 7,
        averageCombatScore: 184,
      }),
      createMatch(4, {
        map: "Split",
        agent: "Cypher",
        result: "LOSS",
        kills: 9,
        deaths: 16,
        assists: 8,
        averageCombatScore: 162,
      }),
      createMatch(5, {
        map: "Ascent",
        agent: "Cypher",
        result: "LOSS",
        kills: 12,
        deaths: 17,
        assists: 6,
        averageCombatScore: 176,
      }),
      ...Array.from({ length: 10 }, (_, offset) =>
        createMatch(offset + 6, {
          map: offset % 2 === 0 ? "Ascent" : "Lotus",
          agent: offset % 2 === 0 ? "Omen" : "Cypher",
          result: offset < 7 ? "WIN" : "LOSS",
          kills: 21 + (offset % 3),
          deaths: 13 + (offset % 2),
          assists: 9 + (offset % 4),
          averageCombatScore: 226 + offset,
        }),
      ),
    ];

    const insight = detectPoorRecentFormInsight(matches);

    expect(insight).toMatchObject({
      kind: "poor_recent_form",
      title: "Your recent form is below your rolling baseline",
    });
    expect(insight?.evidence).toContain("last 5 matches");
    expect(insight?.recommendation).toContain("Reduce experimentation");
  });
});

describe("deterministic analytics guardrails", () => {
  it("does not emit insights when the total sample is too small", () => {
    const matches = Array.from(
      { length: ANALYTICS_SAMPLE_THRESHOLDS.minimumMatchesForAnalytics - 1 },
      (_, index) =>
        createMatch(index + 1, {
          map: "Ascent",
          agent: "Omen",
          result: index % 2 === 0 ? "WIN" : "LOSS",
          kills: 16,
          deaths: 15,
          assists: 7,
          averageCombatScore: 205,
        }),
    );

    expect(generateDeterministicInsights(matches).insights).toEqual([]);
  });

  it("does not misread missing ACS as poor recent form", () => {
    const matches = [
      ...Array.from({ length: ANALYTICS_WINDOWS.recentFormCurrentMatches }, (_, index) =>
        createMatch(index + 1, {
          map: "Ascent",
          agent: "Omen",
          result: index < 3 ? "WIN" : "LOSS",
          kills: 17,
          deaths: 16,
          assists: 7,
          averageCombatScore: null,
        }),
      ),
      ...Array.from({ length: ANALYTICS_WINDOWS.recentFormPreviousMatches }, (_, index) =>
        createMatch(index + 6, {
          map: "Bind",
          agent: "Omen",
          result: index < 6 ? "WIN" : "LOSS",
          kills: 18,
          deaths: 16,
          assists: 8,
          averageCombatScore: 205,
        }),
      ),
    ];

    expect(detectPoorRecentFormInsight(matches)).toBeNull();
  });

  it("treats the minimum sample boundary as actionable input", () => {
    expect(
      hasMinimumSampleSize(ANALYTICS_SAMPLE_THRESHOLDS.badMapMatches),
    ).toBe(true);
  });
});
