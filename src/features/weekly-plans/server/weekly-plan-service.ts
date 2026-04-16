import { PlanStatus, Prisma } from "@prisma/client";

import { ANALYTICS_SAMPLE_THRESHOLDS } from "@/features/analytics/domain/constants";
import { getLatestAnalyticsBatchForUser, getAnalyticsMatchesForUser, persistDeterministicInsightsForUser } from "@/features/analytics/server/analytics-service";
import {
  getWeeklyPlanGoalDefinition,
  mapOnboardingGoalsToImprovementFocuses,
  type WeeklyPlanGoalKey,
} from "@/features/weekly-plans/domain/goal-library";
import {
  buildWeeklyPlan,
  getWeeklyPlanSourceInsightCount,
  hasMatchingPlanContext,
  parseStoredWeeklyPlan,
  parseStoredWeeklyPlanCheckIn,
  type WeeklyPlanFeedbackContext,
  type WeeklyPlanPlayerContext,
} from "@/features/weekly-plans/domain/weekly-plan";
import { parseWeeklyPlanCheckInFormData, parseWeeklyPlanFocusFormData, type WeeklyPlanCheckInInput, type WeeklyPlanFocusInput } from "@/features/weekly-plans/domain/weekly-plan.schemas";
import { WEEKLY_PLAN_LIMITS } from "@/features/weekly-plans/domain/constants";
import { logServerEvent } from "@/lib/observability/logger";
import { prisma } from "@/server/db/client";

type WeeklyPlanServiceErrorCode =
  | "NOT_ENOUGH_MATCHES"
  | "PROFILE_NOT_READY"
  | "ANALYTICS_REFRESH_FAILED"
  | "PLAN_COMPOSITION_FAILED"
  | "PLAN_PERSISTENCE_FAILED"
  | "INVALID_PLAN_CHECKIN";

interface LatestAnalyticsBatchSnapshot {
  id: string | null;
  generatedAt: Date | null;
  insights: Awaited<ReturnType<typeof getLatestAnalyticsBatchForUser>> extends infer T
    ? T extends { insights: infer U }
      ? U
      : []
    : [];
  createdBatch: boolean;
  insightCount: number;
}

interface StoredWeeklyPlanRecord {
  id: string;
  version: number | null;
  status: PlanStatus;
  sourceAnalyticsBatchId: string | null;
  generatedFromMatchCount: number;
  headline: string | null;
  objective: string | null;
  summary: string;
  goalSnapshot: Prisma.JsonValue | null;
  planSnapshot: Prisma.JsonValue | null;
  legacyPriorities: Prisma.JsonValue | null;
  legacyRecommendationSnapshot: Prisma.JsonValue | null;
  createdAt: Date;
  updatedAt: Date;
  checkIn?: unknown;
}

export class WeeklyPlanServiceError extends Error {
  code: WeeklyPlanServiceErrorCode;

  constructor(code: WeeklyPlanServiceErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = "WeeklyPlanServiceError";
  }
}

function createWeeklyPlanServiceError(input: {
  userId: string;
  code: WeeklyPlanServiceErrorCode;
  message: string;
  logEvent: string;
  logMessage: string;
  data?: Record<string, unknown>;
}) {
  logServerEvent({
    level: input.code === "NOT_ENOUGH_MATCHES" ? "warn" : "error",
    event: input.logEvent,
    message: input.logMessage,
    data: {
      actorUserId: input.userId,
      ...(input.data ?? {}),
    },
  });

  return new WeeklyPlanServiceError(input.code, input.message);
}

function getNewestStartedAtIso(
  matches: Awaited<ReturnType<typeof getAnalyticsMatchesForUser>>,
) {
  return matches[0]?.startedAt.toISOString() ?? null;
}

function getOldestStartedAtIso(
  matches: Awaited<ReturnType<typeof getAnalyticsMatchesForUser>>,
) {
  return matches.at(-1)?.startedAt.toISOString() ?? null;
}

function normalizeImprovementFocuses(values: string[]): WeeklyPlanGoalKey[] {
  return values.filter(
    (value): value is WeeklyPlanGoalKey =>
      getWeeklyPlanGoalDefinition(value as WeeklyPlanGoalKey) != null,
  );
}

async function getWeeklyPlanPlayerContext(
  userId: string,
): Promise<WeeklyPlanPlayerContext> {
  const profile = await prisma.userProfile.findUnique({
    where: {
      userId,
    },
    select: {
      displayName: true,
      rankBand: true,
      mainRole: true,
      preferredAgents: true,
      weeklyGoals: true,
      improvementFocuses: true,
      improvementFocusNote: true,
      playStyleNotes: true,
      scheduleSummary: true,
    },
  });

  if (!profile) {
    throw createWeeklyPlanServiceError({
      userId,
      code: "PROFILE_NOT_READY",
      message: "Finish onboarding before generating a weekly plan.",
      logEvent: "weekly_plan.profile_missing",
      logMessage: "Weekly plan generation could not find an onboarded profile.",
    });
  }

  return {
    ...profile,
    improvementFocuses:
      profile.improvementFocuses.length > 0
        ? normalizeImprovementFocuses(profile.improvementFocuses)
        : mapOnboardingGoalsToImprovementFocuses(profile.weeklyGoals),
  };
}

async function getLatestWeeklyPlanCheckInForUser(userId: string) {
  const latestCheckIn = await prisma.weeklyPlanCheckIn.findFirst({
    where: {
      userId,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  if (!latestCheckIn) {
    return null;
  }

  return parseStoredWeeklyPlanCheckIn(latestCheckIn) satisfies WeeklyPlanFeedbackContext;
}

async function ensureLatestAnalyticsBatch(userId: string): Promise<LatestAnalyticsBatchSnapshot> {
  const [latestMatch, latestAnalyticsBatch] = await Promise.all([
    prisma.match.findFirst({
      where: {
        userId,
      },
      orderBy: {
        updatedAt: "desc",
      },
      select: {
        updatedAt: true,
      },
    }),
    getLatestAnalyticsBatchForUser(userId),
  ]);

  const analyticsAreStale =
    latestMatch?.updatedAt != null &&
    (latestAnalyticsBatch == null ||
      latestMatch.updatedAt > latestAnalyticsBatch.generatedAt);

  if (latestAnalyticsBatch && !analyticsAreStale) {
    logServerEvent({
      level: "info",
      event: "weekly_plan.analytics_batch_reused",
      message: "Reused the latest persisted analytics batch for weekly plan generation.",
      data: {
        actorUserId: userId,
        analyticsBatchId: latestAnalyticsBatch.id,
        insightCount: latestAnalyticsBatch.insightCount,
        generatedAt: latestAnalyticsBatch.generatedAt.toISOString(),
      },
    });

    return {
      id: latestAnalyticsBatch.id,
      generatedAt: latestAnalyticsBatch.generatedAt,
      insights: latestAnalyticsBatch.insights,
      createdBatch: false,
      insightCount: latestAnalyticsBatch.insightCount,
    };
  }

  try {
    const persistedBatch = await persistDeterministicInsightsForUser(userId);
    const refreshedBatch = await getLatestAnalyticsBatchForUser(userId);

    logServerEvent({
      level: "info",
      event: "weekly_plan.analytics_batch_created",
      message:
        "Created a fresh analytics batch before weekly plan composition.",
      data: {
        actorUserId: userId,
        analyticsBatchId: persistedBatch.analyticsBatchId,
        totalMatches: persistedBatch.totalMatches,
        matchesConsidered: persistedBatch.matchesConsidered,
        insightCount: persistedBatch.persistedCount,
        generatedAt: persistedBatch.generatedAt.toISOString(),
      },
    });

    return {
      id: persistedBatch.analyticsBatchId,
      generatedAt: persistedBatch.generatedAt,
      insights: refreshedBatch?.insights ?? [],
      createdBatch: true,
      insightCount: refreshedBatch?.insightCount ?? 0,
    };
  } catch (error: unknown) {
    throw createWeeklyPlanServiceError({
      userId,
      code: "ANALYTICS_REFRESH_FAILED",
      message:
        "We couldn't refresh the analytics batch needed for weekly plan generation.",
      logEvent: "weekly_plan.analytics_batch_failed",
      logMessage:
        "Analytics refresh failed before weekly plan composition could start.",
      data: {
        errorName: error instanceof Error ? error.name : "UnknownError",
      },
    });
  }
}

function getLatestPlanBatchGeneratedAt(
  plans: ReturnType<typeof parseStoredWeeklyPlan>[],
) {
  return (
    plans
      .map((plan) => plan.planSnapshot.analyticsBatchGeneratedAt)
      .filter((value): value is string => value != null)
      .map((value) => new Date(value))
      .filter((value) => !Number.isNaN(value.getTime()))
      .sort((left, right) => right.getTime() - left.getTime())[0] ?? null
  );
}

function parseStoredPlansWithLegacyFallback(
  plans: Array<StoredWeeklyPlanRecord | null>,
) {
  const realVersions = plans
    .map((plan) => plan?.version)
    .filter((value): value is number => value != null)
    .sort((left, right) => left - right);
  const usedVersions = new Set(realVersions);
  let nextLegacyVersion = 1;

  return plans
    .filter((plan): plan is NonNullable<typeof plan> => plan != null)
    .map((plan) => {
      let legacyVersionFallback: number | undefined;

      if (plan.version == null) {
        while (usedVersions.has(nextLegacyVersion)) {
          nextLegacyVersion += 1;
        }

        legacyVersionFallback = nextLegacyVersion;
        usedVersions.add(nextLegacyVersion);
        nextLegacyVersion += 1;
      }

      return parseStoredWeeklyPlan({
        ...plan,
        ...(legacyVersionFallback != null ? { legacyVersionFallback } : {}),
      });
    });
}

async function getNextWeeklyPlanVersion(userId: string) {
  const latestPlan = await prisma.weeklyPlan.findFirst({
    where: {
      userId,
      version: {
        not: null,
      },
    },
    orderBy: {
      version: "desc",
    },
    select: {
      version: true,
    },
  });

  return (latestPlan?.version ?? 0) + 1;
}

export async function saveWeeklyPlanFocusPreferences(
  userId: string,
  input: WeeklyPlanFocusInput,
) {
  return prisma.userProfile.update({
    where: {
      userId,
    },
    data: {
      improvementFocuses: input.selectedGoals,
      improvementFocusNote: input.customFocusNote ?? null,
    },
    select: {
      improvementFocuses: true,
      improvementFocusNote: true,
    },
  });
}

export function validateWeeklyPlanFocusForm(formData: FormData) {
  return parseWeeklyPlanFocusFormData(formData);
}

export function validateWeeklyPlanCheckInForm(formData: FormData) {
  return parseWeeklyPlanCheckInFormData(formData);
}

interface GenerateWeeklyPlanResult {
  plan: ReturnType<typeof parseStoredWeeklyPlan>;
  reused: boolean;
}

export async function generateWeeklyPlanForUser(userId: string): Promise<GenerateWeeklyPlanResult> {
  const matches = await getAnalyticsMatchesForUser(userId);

  logServerEvent({
    level: "info",
    event: "weekly_plan.matches_loaded",
    message: "Loaded imported matches for weekly plan generation.",
    data: {
      actorUserId: userId,
      loadedMatchCount: matches.length,
      newestMatchStartedAt: getNewestStartedAtIso(matches),
      oldestMatchStartedAt: getOldestStartedAtIso(matches),
    },
  });

  if (matches.length < WEEKLY_PLAN_LIMITS.minimumStarterMatches) {
    throw createWeeklyPlanServiceError({
      userId,
      code: "NOT_ENOUGH_MATCHES",
      message: "Import at least one recent match before generating a weekly plan.",
      logEvent: "weekly_plan.not_enough_matches",
      logMessage: "Weekly plan generation was blocked because no matches were available.",
      data: {
        loadedMatchCount: matches.length,
      },
    });
  }

  const [player, analyticsBatch, lastCheckIn, existingActivePlan, nextVersion] =
    await Promise.all([
      getWeeklyPlanPlayerContext(userId),
      ensureLatestAnalyticsBatch(userId),
      getLatestWeeklyPlanCheckInForUser(userId),
      prisma.weeklyPlan.findFirst({
        where: {
          userId,
          status: PlanStatus.ACTIVE,
        },
        orderBy: {
          createdAt: "desc",
        },
        include: {
          checkIn: true,
        },
      }),
      getNextWeeklyPlanVersion(userId),
    ]);

  let plan: ReturnType<typeof buildWeeklyPlan>;

  try {
    plan = buildWeeklyPlan({
      analyticsBatchGeneratedAt: analyticsBatch.generatedAt?.toISOString() ?? null,
      insights: analyticsBatch.insights,
      matches,
      player,
      lastCheckIn,
    });
  } catch (error: unknown) {
    throw createWeeklyPlanServiceError({
      userId,
      code: "PLAN_COMPOSITION_FAILED",
      message:
        "We couldn't compose a weekly plan from the latest analytics batch.",
      logEvent: "weekly_plan.composition_failed",
      logMessage: "Weekly plan composition failed after analytics were loaded.",
      data: {
        analyticsBatchId: analyticsBatch.id,
        analyticsBatchGeneratedAt: analyticsBatch.generatedAt?.toISOString() ?? null,
        insightCount: analyticsBatch.insightCount,
        errorName: error instanceof Error ? error.name : "UnknownError",
      },
    });
  }

  logServerEvent({
    level: "info",
    event: "weekly_plan.composed",
    message: "Composed a weekly plan from the latest analytics batch.",
    data: {
      actorUserId: userId,
      analyticsBatchId: analyticsBatch.id,
      generatedFromMatchCount: plan.generatedFromMatchCount,
      analyticsBatchGeneratedAt:
        plan.planSnapshot.analyticsBatchGeneratedAt,
      insightCount: analyticsBatch.insightCount,
      sourceInsightCount: plan.planSnapshot.sourceInsightIds.length,
      goalCount: plan.goalSnapshot.selectedGoals.length,
      mode: plan.planSnapshot.mode,
    },
  });

  if (existingActivePlan) {
    const [parsedExistingPlan] = parseStoredPlansWithLegacyFallback([existingActivePlan]);

    if (
      parsedExistingPlan &&
      hasMatchingPlanContext(
        parsedExistingPlan,
        analyticsBatch.id,
        plan.goalSnapshot,
        plan.generatedFromMatchCount,
      )
    ) {
      logServerEvent({
        level: "info",
        event: "weekly_plan.reused",
        message: "Reused the current weekly plan because the analytics and goals matched.",
        data: {
          actorUserId: userId,
          planId: parsedExistingPlan.id,
          analyticsBatchId: analyticsBatch.id,
        },
      });

      return {
        plan: parsedExistingPlan,
        reused: true,
      };
    }
  }

  try {
    const createdPlan = await prisma.$transaction(async (transaction) => {
      await transaction.weeklyPlan.updateMany({
        where: {
          userId,
          status: PlanStatus.ACTIVE,
        },
        data: {
          status: PlanStatus.ARCHIVED,
        },
      });

      return transaction.weeklyPlan.create({
        data: {
          userId,
          sourceAnalyticsBatchId: analyticsBatch.id,
          version: nextVersion,
          status: PlanStatus.ACTIVE,
          generatedFromMatchCount: plan.generatedFromMatchCount,
          headline: plan.headline,
          objective: plan.objective,
          summary: plan.summary,
          goalSnapshot: plan.goalSnapshot as unknown as Prisma.InputJsonValue,
          planSnapshot: plan.planSnapshot as unknown as Prisma.InputJsonValue,
        },
        include: {
          checkIn: true,
        },
      });
    });

    const parsedCreatedPlan = parseStoredWeeklyPlan(createdPlan);

    logServerEvent({
      level: "info",
      event: "weekly_plan.persisted",
      message: "Persisted a new weekly plan successfully.",
      data: {
        actorUserId: userId,
        planId: parsedCreatedPlan.id,
        version: parsedCreatedPlan.version,
        analyticsBatchId: analyticsBatch.id,
        sourceInsightCount: parsedCreatedPlan.planSnapshot.sourceInsightIds.length,
        generatedFromMatchCount: parsedCreatedPlan.generatedFromMatchCount,
      },
    });

    return {
      plan: parsedCreatedPlan,
      reused: false,
    };
  } catch (error: unknown) {
    throw createWeeklyPlanServiceError({
      userId,
      code: "PLAN_PERSISTENCE_FAILED",
      message:
        "We composed a weekly plan but couldn't store it. Please try again.",
      logEvent: "weekly_plan.persistence_failed",
      logMessage: "Weekly plan persistence failed after composition.",
      data: {
        analyticsBatchId: analyticsBatch.id,
        sourceInsightCount: plan.planSnapshot.sourceInsightIds.length,
        generatedFromMatchCount: plan.generatedFromMatchCount,
        errorName: error instanceof Error ? error.name : "UnknownError",
      },
    });
  }
}

export async function submitWeeklyPlanCheckIn(
  userId: string,
  input: WeeklyPlanCheckInInput,
) {
  const weeklyPlan = await prisma.weeklyPlan.findFirst({
    where: {
      id: input.weeklyPlanId,
      userId,
    },
    select: {
      id: true,
      userId: true,
    },
  });

  if (!weeklyPlan) {
    throw createWeeklyPlanServiceError({
      userId,
      code: "INVALID_PLAN_CHECKIN",
      message: "That weekly plan could not be found for check-in.",
      logEvent: "weekly_plan.checkin.invalid_plan",
      logMessage: "Weekly plan check-in targeted a missing or unauthorized plan.",
      data: {
        weeklyPlanId: input.weeklyPlanId,
      },
    });
  }

  return prisma.weeklyPlanCheckIn.upsert({
    where: {
      weeklyPlanId: input.weeklyPlanId,
    },
    update: {
      followThrough: input.followThrough,
      targetMetricStatus: input.targetMetricStatus,
      lingeringWeaknesses: input.lingeringWeaknesses,
      reflectionNotes: input.reflectionNotes ?? null,
    },
    create: {
      weeklyPlanId: input.weeklyPlanId,
      userId,
      followThrough: input.followThrough,
      targetMetricStatus: input.targetMetricStatus,
      lingeringWeaknesses: input.lingeringWeaknesses,
      reflectionNotes: input.reflectionNotes ?? null,
    },
  });
}

export async function getWeeklyPlanWorkspaceData(userId: string) {
  const [storedPlans, totalMatches, latestAnalyticsBatch, profile] = await Promise.all([
    prisma.weeklyPlan.findMany({
      where: {
        userId,
        status: {
          in: [PlanStatus.ACTIVE, PlanStatus.ARCHIVED],
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: WEEKLY_PLAN_LIMITS.recentPlans + 1,
      include: {
        checkIn: true,
      },
    }),
    prisma.match.count({
      where: {
        userId,
      },
    }),
    getLatestAnalyticsBatchForUser(userId),
    getWeeklyPlanPlayerContext(userId),
  ]);

  const parsedPlans = parseStoredPlansWithLegacyFallback(storedPlans);
  const currentPlan =
    parsedPlans.find((plan) => plan.status === PlanStatus.ACTIVE) ?? null;
  const recentPlans = parsedPlans
    .filter((plan) => plan.id !== currentPlan?.id)
    .slice(0, WEEKLY_PLAN_LIMITS.recentPlans);
  const latestPlanBatchGeneratedAt = getLatestPlanBatchGeneratedAt(parsedPlans);
  const latestBatchGeneratedAt =
    latestAnalyticsBatch?.generatedAt ?? latestPlanBatchGeneratedAt;

  return {
    currentPlan,
    recentPlans,
    focus: {
      selectedGoals: profile.improvementFocuses,
      customFocusNote: profile.improvementFocusNote,
      sourceKind:
        profile.improvementFocuses.length > 0
          ? ("explicit" as const)
          : ("profile_defaults" as const),
    },
    analytics: {
      minimumMatches: ANALYTICS_SAMPLE_THRESHOLDS.minimumMatchesForAnalytics,
      latestInsightCount: latestAnalyticsBatch?.insightCount ?? 0,
      latestBatchGeneratedAt,
      latestBatchId: latestAnalyticsBatch?.id ?? null,
      canGenerate: totalMatches >= WEEKLY_PLAN_LIMITS.minimumStarterMatches,
      blockingMessage:
        totalMatches < WEEKLY_PLAN_LIMITS.minimumStarterMatches
          ? "Import at least one recent match before generating a weekly plan."
          : null,
    },
    counts: {
      totalMatches,
      totalPlans: parsedPlans.length,
      currentPlanSourceInsightCount: currentPlan
        ? getWeeklyPlanSourceInsightCount(currentPlan)
        : 0,
    },
  };
}
