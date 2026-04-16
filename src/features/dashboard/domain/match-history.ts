import { z } from "zod";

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

type SearchParamValue = string | string[] | undefined;

export type MatchHistoryQueueType = (typeof queueTypeValues)[number];
export type MatchHistoryResult = (typeof matchResultValues)[number];

export interface MatchHistorySearchParams {
  map?: SearchParamValue;
  agent?: SearchParamValue;
  queueType?: SearchParamValue;
  result?: SearchParamValue;
  from?: SearchParamValue;
  to?: SearchParamValue;
}

export interface MatchHistoryFilterValues {
  map?: string;
  agent?: string;
  queueType?: MatchHistoryQueueType;
  result?: MatchHistoryResult;
  from?: string;
  to?: string;
}

export interface ParsedMatchHistoryFilters {
  values: MatchHistoryFilterValues;
  errors: string[];
  hasActiveFilters: boolean;
  activeFilterCount: number;
  fromDate?: Date;
  toDate?: Date;
}

export interface MatchHistorySummaryInput {
  id: string;
  startedAt: Date;
  map: string;
  agent: string;
  result: MatchHistoryResult;
  kills: number;
  deaths: number;
  assists: number;
  averageCombatScore: number | null;
}

export interface RankedPerformanceBucket {
  label: string;
  matchCount: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  averageCombatScore: number | null;
}

export interface MatchHistorySummary {
  sampleSize: number;
  winRate: {
    wins: number;
    losses: number;
    draws: number;
    value: number;
    label: string;
  };
  bestMaps: RankedPerformanceBucket[];
  worstMaps: RankedPerformanceBucket[];
  bestAgents: RankedPerformanceBucket[];
  worstAgents: RankedPerformanceBucket[];
  recentForm: {
    label: string;
    tone: "positive" | "negative" | "neutral";
    summary: string;
  };
}

const trimmedOptionalStringSchema = z
  .string()
  .trim()
  .max(40, "Filter values must be 40 characters or fewer.")
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();

const dateInputSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD for date filters.")
  .optional();

const dateWindowSchema = z
  .object({
    from: dateInputSchema,
    to: dateInputSchema,
  })
  .superRefine((input, context) => {
    if (input.from && input.to && input.from > input.to) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["to"],
        message: "End date must be on or after the start date.",
      });
    }
  });

function getFirstSearchParamValue(value: SearchParamValue) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function createDateBoundary(value: string, boundary: "start" | "end") {
  const timeValue =
    boundary === "start" ? "T00:00:00.000Z" : "T23:59:59.999Z";

  return new Date(`${value}${timeValue}`);
}

function countActiveFilters(values: MatchHistoryFilterValues) {
  return Object.values(values).filter(Boolean).length;
}

function calculateAverageCombatScore(matches: MatchHistorySummaryInput[]) {
  const averageCombatScoreValues = matches
    .map((match) => match.averageCombatScore)
    .filter((value): value is number => value != null);

  if (averageCombatScoreValues.length === 0) {
    return null;
  }

  return Math.round(
    averageCombatScoreValues.reduce((total, value) => total + value, 0) /
      averageCombatScoreValues.length,
  );
}

function getFirstIssueMessage(
  error: z.ZodError<unknown>,
  fallbackMessage: string,
) {
  return error.issues[0]?.message ?? fallbackMessage;
}

function parseOptionalStringFilter(
  value: string | undefined,
  fallbackMessage: string,
) {
  const parsedValue = trimmedOptionalStringSchema.safeParse(value);

  if (!parsedValue.success) {
    return {
      value: undefined,
      error: getFirstIssueMessage(parsedValue.error, fallbackMessage),
    };
  }

  return {
    value: parsedValue.data,
    error: null,
  };
}

function parseOptionalDateFilter(value: string | undefined) {
  const parsedValue = dateInputSchema.safeParse(value);

  if (!parsedValue.success) {
    return {
      value: undefined,
      error: getFirstIssueMessage(
        parsedValue.error,
        "Use YYYY-MM-DD for date filters.",
      ),
    };
  }

  return {
    value: parsedValue.data,
    error: null,
  };
}

function parseEnumFilter<TValue extends string>(
  value: string | undefined,
  schema: z.ZodType<TValue | undefined>,
  fallbackMessage: string,
) {
  const parsedValue = schema.safeParse(value);

  if (!parsedValue.success) {
    return {
      value: undefined,
      error: fallbackMessage,
    };
  }

  return {
    value: parsedValue.data,
    error: null,
  };
}

function pushError(errors: string[], error: string | null) {
  if (!error || errors.includes(error)) {
    return;
  }

  errors.push(error);
}

function buildWinRateLabel(wins: number, totalMatches: number) {
  if (totalMatches === 0) {
    return "No matches";
  }

  return `${wins}/${totalMatches} wins`;
}

function calculateWinRate(matches: MatchHistorySummaryInput[]) {
  const wins = matches.filter((match) => match.result === "WIN").length;
  const losses = matches.filter((match) => match.result === "LOSS").length;
  const draws = matches.filter((match) => match.result === "DRAW").length;
  const value =
    matches.length === 0 ? 0 : Math.round((wins / matches.length) * 100);

  return {
    wins,
    losses,
    draws,
    value,
    label: buildWinRateLabel(wins, matches.length),
  };
}

function rankPerformanceBuckets(
  matches: MatchHistorySummaryInput[],
  key: "map" | "agent",
) {
  const bucketMap = new Map<string, MatchHistorySummaryInput[]>();

  for (const match of matches) {
    const bucketKey = match[key];
    const existingMatches = bucketMap.get(bucketKey) ?? [];
    existingMatches.push(match);
    bucketMap.set(bucketKey, existingMatches);
  }

  return [...bucketMap.entries()]
    .map<RankedPerformanceBucket>(([label, bucketMatches]) => {
      const winRate = calculateWinRate(bucketMatches);

      return {
        label,
        matchCount: bucketMatches.length,
        wins: winRate.wins,
        losses: winRate.losses,
        draws: winRate.draws,
        winRate: winRate.value,
        averageCombatScore: calculateAverageCombatScore(bucketMatches),
      };
    })
    .sort((left, right) => {
      if (right.winRate !== left.winRate) {
        return right.winRate - left.winRate;
      }

      if (right.matchCount !== left.matchCount) {
        return right.matchCount - left.matchCount;
      }

      return (
        (right.averageCombatScore ?? Number.NEGATIVE_INFINITY) -
        (left.averageCombatScore ?? Number.NEGATIVE_INFINITY)
      );
    });
}

function createRecentFormSummary(matches: MatchHistorySummaryInput[]) {
  const currentWindow = matches.slice(0, 5);
  const previousWindow = matches.slice(5, 10);

  if (currentWindow.length === 0) {
    return {
      label: "No trend yet",
      tone: "neutral" as const,
      summary: "Import matches to unlock recent-form tracking.",
    };
  }

  const currentWins = currentWindow.filter((match) => match.result === "WIN").length;
  const currentLosses = currentWindow.filter(
    (match) => match.result === "LOSS",
  ).length;
  const currentAverageCombatScore = calculateAverageCombatScore(currentWindow);

  if (previousWindow.length < 3) {
    return {
      label: "Building sample",
      tone: "neutral" as const,
      summary: `${currentWins}W-${currentLosses}L across your latest ${currentWindow.length} matches.`,
    };
  }

  const currentWinRate = calculateWinRate(currentWindow).value;
  const previousWinRate = calculateWinRate(previousWindow).value;
  const previousAverageCombatScore = calculateAverageCombatScore(previousWindow);
  const winRateDelta = currentWinRate - previousWinRate;
  const combatScoreDelta =
    currentAverageCombatScore != null && previousAverageCombatScore != null
      ? currentAverageCombatScore - previousAverageCombatScore
      : null;

  if (winRateDelta >= 20 || (combatScoreDelta != null && combatScoreDelta >= 25)) {
    return {
      label: "Heating up",
      tone: "positive" as const,
      summary: `${currentWins}W-${currentLosses}L in your last ${currentWindow.length}, up from ${previousWinRate}% before.`,
    };
  }

  if (
    winRateDelta <= -20 ||
    (combatScoreDelta != null && combatScoreDelta <= -25)
  ) {
    return {
      label: "Cooling off",
      tone: "negative" as const,
      summary: `${currentWins}W-${currentLosses}L in your last ${currentWindow.length}, down from ${previousWinRate}% before.`,
    };
  }

  return {
    label: "Holding steady",
    tone: "neutral" as const,
    summary: `${currentWins}W-${currentLosses}L in your last ${currentWindow.length} with stable recent output.`,
  };
}

function splitRankedPerformanceExtremes(
  buckets: RankedPerformanceBucket[],
): {
  best: RankedPerformanceBucket[];
  worst: RankedPerformanceBucket[];
} {
  const determineEdgeSliceCount = () => {
    if (buckets.length <= 1) {
      return 1;
    }

    if (buckets.length === 2) {
      return 1;
    }

    return 2;
  };

  const edgeSliceCount = determineEdgeSliceCount();
  const best = buckets.slice(0, edgeSliceCount);
  const bestLabels = new Set(best.map((bucket) => bucket.label));
  const worst = [...buckets]
    .reverse()
    .filter((bucket) => !bestLabels.has(bucket.label))
    .slice(0, edgeSliceCount);

  return {
    best,
    worst,
  };
}

export function formatQueueTypeLabel(value: MatchHistoryQueueType) {
  return value
    .toLowerCase()
    .split("_")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

export function formatMatchResultLabel(value: MatchHistoryResult) {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

export function parseMatchHistoryFilters(
  input: MatchHistorySearchParams,
): ParsedMatchHistoryFilters {
  const normalizedInput = {
    map: getFirstSearchParamValue(input.map),
    agent: getFirstSearchParamValue(input.agent),
    queueType: getFirstSearchParamValue(input.queueType),
    result: getFirstSearchParamValue(input.result),
    from: getFirstSearchParamValue(input.from),
    to: getFirstSearchParamValue(input.to),
  };
  const values: MatchHistoryFilterValues = {};
  const errors: string[] = [];

  const parsedMap = parseOptionalStringFilter(
    normalizedInput.map,
    "Map filter is invalid.",
  );
  const parsedAgent = parseOptionalStringFilter(
    normalizedInput.agent,
    "Agent filter is invalid.",
  );
  const parsedQueueType = parseEnumFilter(
    normalizedInput.queueType,
    z.enum(queueTypeValues).optional(),
    "Queue filter is invalid.",
  );
  const parsedResult = parseEnumFilter(
    normalizedInput.result,
    z.enum(matchResultValues).optional(),
    "Result filter is invalid.",
  );
  const parsedFrom = parseOptionalDateFilter(normalizedInput.from);
  const parsedTo = parseOptionalDateFilter(normalizedInput.to);

  pushError(errors, parsedMap.error);
  pushError(errors, parsedAgent.error);
  pushError(errors, parsedQueueType.error);
  pushError(errors, parsedResult.error);
  pushError(errors, parsedFrom.error);
  pushError(errors, parsedTo.error);

  if (parsedMap.value) {
    values.map = parsedMap.value;
  }

  if (parsedAgent.value) {
    values.agent = parsedAgent.value;
  }

  if (parsedQueueType.value) {
    values.queueType = parsedQueueType.value;
  }

  if (parsedResult.value) {
    values.result = parsedResult.value;
  }

  if (parsedFrom.value) {
    values.from = parsedFrom.value;
  }

  if (parsedTo.value) {
    values.to = parsedTo.value;
  }

  const parsedDateWindow = dateWindowSchema.safeParse({
    from: values.from,
    to: values.to,
  });

  if (!parsedDateWindow.success) {
    pushError(
      errors,
      getFirstIssueMessage(
        parsedDateWindow.error,
        "End date must be on or after the start date.",
      ),
    );
  }

  const appliedFilterValues: MatchHistoryFilterValues = {
    ...(values.map ? { map: values.map } : {}),
    ...(values.agent ? { agent: values.agent } : {}),
    ...(values.queueType ? { queueType: values.queueType } : {}),
    ...(values.result ? { result: values.result } : {}),
    ...(parsedDateWindow.success && values.from ? { from: values.from } : {}),
    ...(parsedDateWindow.success && values.to ? { to: values.to } : {}),
  };

  return {
    values,
    errors,
    hasActiveFilters: countActiveFilters(appliedFilterValues) > 0,
    activeFilterCount: countActiveFilters(appliedFilterValues),
    ...(parsedDateWindow.success && values.from
      ? { fromDate: createDateBoundary(values.from, "start") }
      : {}),
    ...(parsedDateWindow.success && values.to
      ? { toDate: createDateBoundary(values.to, "end") }
      : {}),
  };
}

export function createMatchHistorySummary(
  matches: MatchHistorySummaryInput[],
): MatchHistorySummary {
  const rankedMaps = rankPerformanceBuckets(matches, "map");
  const rankedAgents = rankPerformanceBuckets(matches, "agent");
  const mapExtremes = splitRankedPerformanceExtremes(rankedMaps);
  const agentExtremes = splitRankedPerformanceExtremes(rankedAgents);

  return {
    sampleSize: matches.length,
    winRate: calculateWinRate(matches),
    bestMaps: mapExtremes.best,
    worstMaps: mapExtremes.worst,
    bestAgents: agentExtremes.best,
    worstAgents: agentExtremes.worst,
    recentForm: createRecentFormSummary(matches),
  };
}
