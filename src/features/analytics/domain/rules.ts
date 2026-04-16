import {
  ANALYTICS_CONFIDENCE,
  ANALYTICS_REGRESSION_THRESHOLDS,
  ANALYTICS_SAMPLE_THRESHOLDS,
  ANALYTICS_WINDOWS,
} from "@/features/analytics/domain/constants";

export type AnalyticsInsightKind =
  | "bad_map"
  | "weak_agent"
  | "inconsistent_kd"
  | "poor_recent_form";

export type ConfidenceLevel = "low" | "medium" | "high";

export interface AnalyticsMatchInput {
  id: string;
  startedAt: Date;
  map: string;
  agent: string;
  result: "WIN" | "LOSS" | "DRAW";
  kills: number;
  deaths: number;
  assists: number;
  averageCombatScore: number | null;
}

export interface AnalyticsMetricSnapshot {
  matchCount: number;
  winRate: number;
  kdRatio: number;
  averageCombatScore: number | null;
  kdStandardDeviation: number | null;
  lowKdMatchCount: number;
  highKdMatchCount: number;
  lowestKd: number | null;
  highestKd: number | null;
}

export interface AnalyticsConfidence {
  score: number;
  label: ConfidenceLevel;
}

export interface AnalyticsInsight {
  kind: AnalyticsInsightKind;
  title: string;
  evidence: string;
  recommendation: string;
  confidence: AnalyticsConfidence;
  sampleSize: number;
  windowSize: number;
  baselineWindowSize: number;
  payload: Record<string, unknown>;
}

export interface DeterministicAnalyticsResult {
  totalMatches: number;
  matchesConsidered: number;
  baselineWindowSize: number;
  insights: AnalyticsInsight[];
}

interface RegressionSignal {
  drop: number;
  threshold: number;
  normalizedScore: number;
  actionable: boolean;
}

interface EntityCandidateInsight {
  label: string;
  metrics: AnalyticsMetricSnapshot;
  winRateSignal: RegressionSignal;
  kdSignal: RegressionSignal;
  regressionScore: number;
  confidence: AnalyticsConfidence;
}

interface EntityInsightConfig {
  kind: "bad_map" | "weak_agent";
  minimumSampleSize: number;
  winRateDropThreshold: number;
  kdDropThreshold: number;
  minimumRegressionScore: number;
  title: (label: string) => string;
  recommendation: (label: string) => string;
}

export const DEFAULT_MINIMUM_SAMPLE_SIZE =
  ANALYTICS_SAMPLE_THRESHOLDS.badMapMatches;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function roundToTwo(value: number) {
  return Number(value.toFixed(2));
}

function roundToPercent(value: number) {
  return `${Math.round(value * 100)}%`;
}

function formatDecimal(value: number) {
  return value.toFixed(2);
}

function calculateAverage(values: number[]) {
  if (values.length === 0) {
    return null;
  }

  return roundToTwo(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function calculateStandardDeviation(values: number[]) {
  if (values.length < 2) {
    return null;
  }

  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance =
    values.reduce((sum, value) => sum + (value - average) ** 2, 0) /
    values.length;

  return roundToTwo(Math.sqrt(variance));
}

function calculateMatchKd(match: Pick<AnalyticsMatchInput, "kills" | "deaths">) {
  return roundToTwo(match.kills / Math.max(match.deaths, 1));
}

function buildConfidence(
  sampleSize: number,
  minimumSampleSize: number,
  severityScore: number,
  minimumRegressionScore: number,
): AnalyticsConfidence {
  const sampleFactor = clamp(
    (sampleSize - minimumSampleSize) / minimumSampleSize,
    0,
    1,
  );
  const severityFactor = clamp(
    severityScore / Math.max(minimumRegressionScore * 1.5, 1),
    0,
    1,
  );
  const score = roundToTwo(
    clamp(
      ANALYTICS_CONFIDENCE.baseScore +
        sampleFactor * ANALYTICS_CONFIDENCE.sampleWeight +
        severityFactor * ANALYTICS_CONFIDENCE.severityWeight,
      ANALYTICS_CONFIDENCE.baseScore,
      ANALYTICS_CONFIDENCE.maximumScore,
    ),
  );

  if (score >= ANALYTICS_CONFIDENCE.highScore) {
    return {
      score,
      label: "high",
    };
  }

  if (score >= ANALYTICS_CONFIDENCE.mediumScore) {
    return {
      score,
      label: "medium",
    };
  }

  return {
    score,
    label: "low",
  };
}

function createRegressionSignal(
  baselineValue: number,
  observedValue: number,
  threshold: number,
): RegressionSignal {
  const drop = roundToTwo(baselineValue - observedValue);
  const normalizedScore = drop <= 0 ? 0 : roundToTwo(drop / threshold);

  return {
    drop,
    threshold,
    normalizedScore,
    actionable: drop >= threshold,
  };
}

function sortMatchesByStartedAtDescending(matches: AnalyticsMatchInput[]) {
  return [...matches].sort(
    (left, right) => right.startedAt.getTime() - left.startedAt.getTime(),
  );
}

export function hasMinimumSampleSize(
  sampleSize: number,
  minimumSampleSize: number = DEFAULT_MINIMUM_SAMPLE_SIZE,
) {
  return sampleSize >= minimumSampleSize;
}

export function calculateMatchMetrics(
  matches: AnalyticsMatchInput[],
): AnalyticsMetricSnapshot {
  const kdValues = matches.map(calculateMatchKd);
  const totalKills = matches.reduce((sum, match) => sum + match.kills, 0);
  const totalDeaths = matches.reduce((sum, match) => sum + match.deaths, 0);
  const averageCombatScoreValues = matches
    .map((match) => match.averageCombatScore)
    .filter((value): value is number => value != null);
  const wins = matches.filter((match) => match.result === "WIN").length;

  return {
    matchCount: matches.length,
    winRate:
      matches.length === 0 ? 0 : roundToTwo(wins / Math.max(matches.length, 1)),
    kdRatio: roundToTwo(totalKills / Math.max(totalDeaths, 1)),
    averageCombatScore: calculateAverage(averageCombatScoreValues),
    kdStandardDeviation: calculateStandardDeviation(kdValues),
    lowKdMatchCount: kdValues.filter(
      (value) => value < ANALYTICS_REGRESSION_THRESHOLDS.consistency.lowKdFloor,
    ).length,
    highKdMatchCount: kdValues.filter(
      (value) => value > ANALYTICS_REGRESSION_THRESHOLDS.consistency.highKdFloor,
    ).length,
    lowestKd: kdValues.length > 0 ? Math.min(...kdValues) : null,
    highestKd: kdValues.length > 0 ? Math.max(...kdValues) : null,
  };
}

function buildEntityCandidateInsight(
  label: string,
  matches: AnalyticsMatchInput[],
  baselineMetrics: AnalyticsMetricSnapshot,
  config: EntityInsightConfig,
): EntityCandidateInsight | null {
  if (!hasMinimumSampleSize(matches.length, config.minimumSampleSize)) {
    return null;
  }

  const metrics = calculateMatchMetrics(matches);
  const winRateSignal = createRegressionSignal(
    baselineMetrics.winRate,
    metrics.winRate,
    config.winRateDropThreshold,
  );
  const kdSignal = createRegressionSignal(
    baselineMetrics.kdRatio,
    metrics.kdRatio,
    config.kdDropThreshold,
  );
  const regressionScore = roundToTwo(
    winRateSignal.normalizedScore + kdSignal.normalizedScore,
  );

  if (
    regressionScore < config.minimumRegressionScore ||
    (!winRateSignal.actionable && !kdSignal.actionable)
  ) {
    return null;
  }

  return {
    label,
    metrics,
    winRateSignal,
    kdSignal,
    regressionScore,
    confidence: buildConfidence(
      matches.length,
      config.minimumSampleSize,
      regressionScore,
      config.minimumRegressionScore,
    ),
  };
}

function selectStrongestEntityCandidate(
  groupedMatches: Map<string, AnalyticsMatchInput[]>,
  baselineMetrics: AnalyticsMetricSnapshot,
  config: EntityInsightConfig,
) {
  return [...groupedMatches.entries()]
    .map(([label, matches]) =>
      buildEntityCandidateInsight(label, matches, baselineMetrics, config),
    )
    .filter((candidate): candidate is EntityCandidateInsight => candidate != null)
    .sort((left, right) => {
      if (right.regressionScore !== left.regressionScore) {
        return right.regressionScore - left.regressionScore;
      }

      if (right.metrics.matchCount !== left.metrics.matchCount) {
        return right.metrics.matchCount - left.metrics.matchCount;
      }

      return right.confidence.score - left.confidence.score;
    })[0];
}

function groupMatchesByKey(
  matches: AnalyticsMatchInput[],
  key: "map" | "agent",
) {
  const groupedMatches = new Map<string, AnalyticsMatchInput[]>();

  for (const match of matches) {
    const groupKey = match[key];
    const existingGroup = groupedMatches.get(groupKey) ?? [];
    existingGroup.push(match);
    groupedMatches.set(groupKey, existingGroup);
  }

  return groupedMatches;
}

function createEntityInsight(
  candidate: EntityCandidateInsight,
  baselineMetrics: AnalyticsMetricSnapshot,
  config: EntityInsightConfig,
  windowSize: number,
): AnalyticsInsight {
  return {
    kind: config.kind,
    title: config.title(candidate.label),
    evidence: `Across ${candidate.metrics.matchCount} recent matches on ${candidate.label}, your win rate is ${roundToPercent(candidate.metrics.winRate)} versus ${roundToPercent(baselineMetrics.winRate)} in your rolling baseline, and your K/D is ${formatDecimal(candidate.metrics.kdRatio)} versus ${formatDecimal(baselineMetrics.kdRatio)} overall.`,
    recommendation: config.recommendation(candidate.label),
    confidence: candidate.confidence,
    sampleSize: candidate.metrics.matchCount,
    windowSize,
    baselineWindowSize: windowSize,
    payload: {
      entityLabel: candidate.label,
      observedWinRate: candidate.metrics.winRate,
      baselineWinRate: baselineMetrics.winRate,
      observedKdRatio: candidate.metrics.kdRatio,
      baselineKdRatio: baselineMetrics.kdRatio,
      matchCount: candidate.metrics.matchCount,
      winRateDrop: candidate.winRateSignal.drop,
      kdDrop: candidate.kdSignal.drop,
      regressionScore: candidate.regressionScore,
    },
  };
}

export function detectBadMapInsight(
  matches: AnalyticsMatchInput[],
): AnalyticsInsight | null {
  const rollingMatches = sortMatchesByStartedAtDescending(matches).slice(
    0,
    ANALYTICS_WINDOWS.rollingBaselineMatches,
  );

  if (
    !hasMinimumSampleSize(
      rollingMatches.length,
      ANALYTICS_SAMPLE_THRESHOLDS.minimumMatchesForAnalytics,
    )
  ) {
    return null;
  }

  const baselineMetrics = calculateMatchMetrics(rollingMatches);
  const candidate = selectStrongestEntityCandidate(
    groupMatchesByKey(rollingMatches, "map"),
    baselineMetrics,
    {
      kind: "bad_map",
      minimumSampleSize: ANALYTICS_SAMPLE_THRESHOLDS.badMapMatches,
      winRateDropThreshold: ANALYTICS_REGRESSION_THRESHOLDS.badMap.winRateDrop,
      kdDropThreshold: ANALYTICS_REGRESSION_THRESHOLDS.badMap.kdDrop,
      minimumRegressionScore:
        ANALYTICS_REGRESSION_THRESHOLDS.badMap.minimumRegressionScore,
      title: (label) => `${label} is currently dragging down your results`,
      recommendation: (label) =>
        `Reduce queue exposure on ${label} this week, prioritize a comfort setup there, and review 2-3 recent losses to find repeat mistakes.`,
    },
  );

  if (!candidate) {
    return null;
  }

  return createEntityInsight(candidate, baselineMetrics, {
    kind: "bad_map",
    minimumSampleSize: ANALYTICS_SAMPLE_THRESHOLDS.badMapMatches,
    winRateDropThreshold: ANALYTICS_REGRESSION_THRESHOLDS.badMap.winRateDrop,
    kdDropThreshold: ANALYTICS_REGRESSION_THRESHOLDS.badMap.kdDrop,
    minimumRegressionScore:
      ANALYTICS_REGRESSION_THRESHOLDS.badMap.minimumRegressionScore,
    title: (label) => `${label} is currently dragging down your results`,
    recommendation: (label) =>
      `Reduce queue exposure on ${label} this week, prioritize a comfort setup there, and review 2-3 recent losses to find repeat mistakes.`,
  }, rollingMatches.length);
}

export function detectWeakAgentInsight(
  matches: AnalyticsMatchInput[],
): AnalyticsInsight | null {
  const rollingMatches = sortMatchesByStartedAtDescending(matches).slice(
    0,
    ANALYTICS_WINDOWS.rollingBaselineMatches,
  );

  if (
    !hasMinimumSampleSize(
      rollingMatches.length,
      ANALYTICS_SAMPLE_THRESHOLDS.minimumMatchesForAnalytics,
    )
  ) {
    return null;
  }

  const baselineMetrics = calculateMatchMetrics(rollingMatches);
  const candidate = selectStrongestEntityCandidate(
    groupMatchesByKey(rollingMatches, "agent"),
    baselineMetrics,
    {
      kind: "weak_agent",
      minimumSampleSize: ANALYTICS_SAMPLE_THRESHOLDS.weakAgentMatches,
      winRateDropThreshold:
        ANALYTICS_REGRESSION_THRESHOLDS.weakAgent.winRateDrop,
      kdDropThreshold: ANALYTICS_REGRESSION_THRESHOLDS.weakAgent.kdDrop,
      minimumRegressionScore:
        ANALYTICS_REGRESSION_THRESHOLDS.weakAgent.minimumRegressionScore,
      title: (label) => `${label} is underperforming in your current pool`,
      recommendation: (label) =>
        `Trim ${label} out of your default queue rotation this week unless the map strongly favors it, and lean on your better-performing comfort picks.`,
    },
  );

  if (!candidate) {
    return null;
  }

  return createEntityInsight(candidate, baselineMetrics, {
    kind: "weak_agent",
    minimumSampleSize: ANALYTICS_SAMPLE_THRESHOLDS.weakAgentMatches,
    winRateDropThreshold:
      ANALYTICS_REGRESSION_THRESHOLDS.weakAgent.winRateDrop,
    kdDropThreshold: ANALYTICS_REGRESSION_THRESHOLDS.weakAgent.kdDrop,
    minimumRegressionScore:
      ANALYTICS_REGRESSION_THRESHOLDS.weakAgent.minimumRegressionScore,
    title: (label) => `${label} is underperforming in your current pool`,
    recommendation: (label) =>
      `Trim ${label} out of your default queue rotation this week unless the map strongly favors it, and lean on your better-performing comfort picks.`,
  }, rollingMatches.length);
}

export function detectInconsistentKdInsight(
  matches: AnalyticsMatchInput[],
): AnalyticsInsight | null {
  const orderedMatches = sortMatchesByStartedAtDescending(matches);
  const currentMatches = orderedMatches.slice(
    0,
    ANALYTICS_WINDOWS.consistencyCurrentMatches,
  );
  const previousMatches = orderedMatches.slice(
    ANALYTICS_WINDOWS.consistencyCurrentMatches,
    ANALYTICS_WINDOWS.consistencyCurrentMatches +
      ANALYTICS_WINDOWS.consistencyPreviousMatches,
  );

  if (
    !hasMinimumSampleSize(
      currentMatches.length,
      ANALYTICS_SAMPLE_THRESHOLDS.consistencyCurrentMatches,
    ) ||
    !hasMinimumSampleSize(
      previousMatches.length,
      ANALYTICS_SAMPLE_THRESHOLDS.consistencyPreviousMatches,
    )
  ) {
    return null;
  }

  const currentMetrics = calculateMatchMetrics(currentMatches);
  const previousMetrics = calculateMatchMetrics(previousMatches);

  if (
    currentMetrics.kdStandardDeviation == null ||
    previousMetrics.kdStandardDeviation == null
  ) {
    return null;
  }

  const kdVarianceIncrease = roundToTwo(
    currentMetrics.kdStandardDeviation - previousMetrics.kdStandardDeviation,
  );
  const normalizedVarianceScore =
    kdVarianceIncrease <= 0
      ? 0
      : roundToTwo(
          kdVarianceIncrease /
            ANALYTICS_REGRESSION_THRESHOLDS.consistency.kdStandardDeviationIncrease,
        );

  if (
    kdVarianceIncrease <
      ANALYTICS_REGRESSION_THRESHOLDS.consistency.kdStandardDeviationIncrease ||
    currentMetrics.lowKdMatchCount <
      ANALYTICS_REGRESSION_THRESHOLDS.consistency.minimumLowKdMatches ||
    currentMetrics.highKdMatchCount <
      ANALYTICS_REGRESSION_THRESHOLDS.consistency.minimumHighKdMatches
  ) {
    return null;
  }

  const swingScore = roundToTwo(
    normalizedVarianceScore +
      currentMetrics.lowKdMatchCount /
        ANALYTICS_REGRESSION_THRESHOLDS.consistency.minimumLowKdMatches +
      currentMetrics.highKdMatchCount /
        ANALYTICS_REGRESSION_THRESHOLDS.consistency.minimumHighKdMatches,
  );

  return {
    kind: "inconsistent_kd",
    title: "Your recent K/D is swinging more than your normal baseline",
    evidence: `Across your last ${currentMatches.length} matches, K/D ranged from ${formatDecimal(currentMetrics.lowestKd ?? 0)} to ${formatDecimal(currentMetrics.highestKd ?? 0)} with a ${formatDecimal(currentMetrics.kdStandardDeviation)} standard deviation, versus ${formatDecimal(previousMetrics.kdStandardDeviation)} in the prior ${previousMatches.length} matches.`,
    recommendation:
      "Stabilize your next session by narrowing to a comfort role or two-agent pool, then review the lowest-K/D matches for repeat early-fight mistakes.",
    confidence: buildConfidence(
      currentMatches.length,
      ANALYTICS_SAMPLE_THRESHOLDS.consistencyCurrentMatches,
      swingScore,
      2.5,
    ),
    sampleSize: currentMatches.length,
    windowSize: currentMatches.length,
    baselineWindowSize: previousMatches.length,
    payload: {
      currentKdStandardDeviation: currentMetrics.kdStandardDeviation,
      baselineKdStandardDeviation: previousMetrics.kdStandardDeviation,
      kdVarianceIncrease,
      lowKdMatchCount: currentMetrics.lowKdMatchCount,
      highKdMatchCount: currentMetrics.highKdMatchCount,
      lowestKd: currentMetrics.lowestKd,
      highestKd: currentMetrics.highestKd,
    },
  };
}

export function detectPoorRecentFormInsight(
  matches: AnalyticsMatchInput[],
): AnalyticsInsight | null {
  const orderedMatches = sortMatchesByStartedAtDescending(matches);
  const currentMatches = orderedMatches.slice(
    0,
    ANALYTICS_WINDOWS.recentFormCurrentMatches,
  );
  const previousMatches = orderedMatches.slice(
    ANALYTICS_WINDOWS.recentFormCurrentMatches,
    ANALYTICS_WINDOWS.recentFormCurrentMatches +
      ANALYTICS_WINDOWS.recentFormPreviousMatches,
  );

  if (
    !hasMinimumSampleSize(
      currentMatches.length,
      ANALYTICS_SAMPLE_THRESHOLDS.recentFormCurrentMatches,
    ) ||
    !hasMinimumSampleSize(
      previousMatches.length,
      ANALYTICS_SAMPLE_THRESHOLDS.recentFormPreviousMatches,
    )
  ) {
    return null;
  }

  const currentMetrics = calculateMatchMetrics(currentMatches);
  const previousMetrics = calculateMatchMetrics(previousMatches);
  const winRateSignal = createRegressionSignal(
    previousMetrics.winRate,
    currentMetrics.winRate,
    ANALYTICS_REGRESSION_THRESHOLDS.recentForm.winRateDrop,
  );
  const kdSignal = createRegressionSignal(
    previousMetrics.kdRatio,
    currentMetrics.kdRatio,
    ANALYTICS_REGRESSION_THRESHOLDS.recentForm.kdDrop,
  );
  const averageCombatScoreSignal =
    currentMetrics.averageCombatScore != null &&
    previousMetrics.averageCombatScore != null
      ? createRegressionSignal(
          previousMetrics.averageCombatScore,
          currentMetrics.averageCombatScore,
          ANALYTICS_REGRESSION_THRESHOLDS.recentForm.averageCombatScoreDrop,
        )
      : null;
  const regressionScore = roundToTwo(
    winRateSignal.normalizedScore +
      kdSignal.normalizedScore +
      (averageCombatScoreSignal?.normalizedScore ?? 0),
  );

  if (
    regressionScore <
      ANALYTICS_REGRESSION_THRESHOLDS.recentForm.minimumRegressionScore ||
    (!winRateSignal.actionable &&
      !kdSignal.actionable &&
      !averageCombatScoreSignal?.actionable)
  ) {
    return null;
  }

  return {
    kind: "poor_recent_form",
    title: "Your recent form is below your rolling baseline",
    evidence: `In your last ${currentMatches.length} matches, win rate fell to ${roundToPercent(currentMetrics.winRate)} from ${roundToPercent(previousMetrics.winRate)} in the previous ${previousMatches.length}, and K/D dropped to ${formatDecimal(currentMetrics.kdRatio)} from ${formatDecimal(previousMetrics.kdRatio)}.${averageCombatScoreSignal ? ` ACS is ${currentMetrics.averageCombatScore ?? "not recorded"} versus ${previousMetrics.averageCombatScore ?? "not recorded"} before.` : ""}`,
    recommendation:
      "Reduce experimentation for your next block, queue your comfort pool, and review the latest losses before the next session instead of immediately running it back.",
    confidence: buildConfidence(
      currentMatches.length,
      ANALYTICS_SAMPLE_THRESHOLDS.recentFormCurrentMatches,
      regressionScore,
      ANALYTICS_REGRESSION_THRESHOLDS.recentForm.minimumRegressionScore,
    ),
    sampleSize: currentMatches.length,
    windowSize: currentMatches.length,
    baselineWindowSize: previousMatches.length,
    payload: {
      currentWinRate: currentMetrics.winRate,
      baselineWinRate: previousMetrics.winRate,
      currentKdRatio: currentMetrics.kdRatio,
      baselineKdRatio: previousMetrics.kdRatio,
      currentAverageCombatScore: currentMetrics.averageCombatScore,
      baselineAverageCombatScore: previousMetrics.averageCombatScore,
      winRateDrop: winRateSignal.drop,
      kdDrop: kdSignal.drop,
      averageCombatScoreDrop: averageCombatScoreSignal?.drop ?? null,
      regressionScore,
    },
  };
}

export function generateDeterministicInsights(
  matches: AnalyticsMatchInput[],
): DeterministicAnalyticsResult {
  const orderedMatches = sortMatchesByStartedAtDescending(matches);
  const rollingMatches = orderedMatches.slice(
    0,
    ANALYTICS_WINDOWS.rollingBaselineMatches,
  );
  const insights = [
    detectBadMapInsight(rollingMatches),
    detectWeakAgentInsight(rollingMatches),
    detectInconsistentKdInsight(rollingMatches),
    detectPoorRecentFormInsight(rollingMatches),
  ]
    .filter((insight): insight is AnalyticsInsight => insight != null)
    .sort((left, right) => {
      if (right.confidence.score !== left.confidence.score) {
        return right.confidence.score - left.confidence.score;
      }

      if (right.sampleSize !== left.sampleSize) {
        return right.sampleSize - left.sampleSize;
      }

      return left.kind.localeCompare(right.kind);
    });

  return {
    totalMatches: orderedMatches.length,
    matchesConsidered: rollingMatches.length,
    baselineWindowSize: rollingMatches.length,
    insights,
  };
}
