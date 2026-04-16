import { InsightType } from "@prisma/client";

import {
  createPersistedAnalyticsInsightPayload,
  parsePersistedAnalyticsInsightSummary,
} from "@/features/analytics/domain/persisted-insights";
import {
  generateDeterministicInsights,
  type AnalyticsInsight,
  type AnalyticsInsightKind,
} from "@/features/analytics/domain/rules";
import { ANALYTICS_WINDOWS } from "@/features/analytics/domain/constants";
import { prisma } from "@/server/db/client";

const insightTypeByKind: Record<AnalyticsInsightKind, InsightType> = {
  bad_map: InsightType.MAP_PERFORMANCE,
  weak_agent: InsightType.AGENT_PERFORMANCE,
  inconsistent_kd: InsightType.CONSISTENCY,
  poor_recent_form: InsightType.RECENT_FORM,
};

function mapInsightKindToType(kind: AnalyticsInsightKind) {
  return insightTypeByKind[kind];
}

export async function getAnalyticsMatchesForUser(userId: string) {
  const matches = await prisma.match.findMany({
    where: {
      userId,
    },
    orderBy: [
      {
        startedAt: "desc",
      },
      {
        createdAt: "desc",
      },
    ],
    take: ANALYTICS_WINDOWS.rollingBaselineMatches,
    select: {
      id: true,
      startedAt: true,
      map: true,
      agent: true,
      result: true,
      kills: true,
      deaths: true,
      assists: true,
      averageCombatScore: true,
    },
  });

  return matches;
}

export async function runDeterministicAnalyticsForUser(userId: string) {
  const matches = await getAnalyticsMatchesForUser(userId);

  return generateDeterministicInsights(matches);
}

export async function persistDeterministicInsightsForUser(userId: string) {
  const result = await runDeterministicAnalyticsForUser(userId);
  const generatedAt = new Date();
  const storedInsights = await prisma.$transaction(async (transaction) => {
    const analyticsBatch = await transaction.analyticsBatch.create({
      data: {
        userId,
        matchCount: result.totalMatches,
        matchesConsidered: result.matchesConsidered,
        baselineWindowSize: result.baselineWindowSize,
        insightCount: result.insights.length,
        generatedAt,
      },
    });

    if (result.insights.length === 0) {
      return {
        analyticsBatchId: analyticsBatch.id,
        persistedSummaries: [],
      };
    }

    const persistedSummaries = await Promise.all(
      result.insights.map((insight) =>
        transaction.performanceSummary.create({
          data: {
            userId,
            analyticsBatchId: analyticsBatch.id,
            type: mapInsightKindToType(insight.kind),
            windowSize: insight.windowSize,
            title: insight.title,
            evidence: insight.evidence,
            confidence: insight.confidence.score,
            recommendation: insight.recommendation,
            payload: createPersistedAnalyticsInsightPayload(insight),
            generatedAt,
          },
        }),
      ),
    );

    return {
      analyticsBatchId: analyticsBatch.id,
      persistedSummaries,
    };
  });

  return {
    ...result,
    analyticsBatchId: storedInsights.analyticsBatchId,
    generatedAt,
    persistedCount: storedInsights.persistedSummaries.length,
  };
}

export async function getLatestAnalyticsBatchForUser(userId: string) {
  const latestBatch = await prisma.analyticsBatch.findFirst({
    where: {
      userId,
    },
    orderBy: {
      generatedAt: "desc",
    },
    include: {
      performanceSummaries: {
        where: {
          type: {
            in: [
              InsightType.MAP_PERFORMANCE,
              InsightType.AGENT_PERFORMANCE,
              InsightType.CONSISTENCY,
              InsightType.RECENT_FORM,
            ],
          },
        },
        orderBy: {
          generatedAt: "desc",
        },
      },
    },
  });

  if (!latestBatch) {
    return null;
  }

  return {
    id: latestBatch.id,
    generatedAt: latestBatch.generatedAt,
    matchCount: latestBatch.matchCount,
    matchesConsidered: latestBatch.matchesConsidered,
    baselineWindowSize: latestBatch.baselineWindowSize,
    insightCount: latestBatch.insightCount,
    insights: latestBatch.performanceSummaries
      .map((insight) => parsePersistedAnalyticsInsightSummary(insight))
      .sort(
        (left, right) => right.generatedAt.getTime() - left.generatedAt.getTime(),
      ),
  };
}

export async function listLatestPersistedInsightsForUser(userId: string) {
  const latestBatch = await getLatestAnalyticsBatchForUser(userId);

  return latestBatch?.insights ?? [];
}

export function mapAnalyticsInsightToSummaryPayload(insight: AnalyticsInsight) {
  return {
    kind: insight.kind,
    title: insight.title,
    evidence: insight.evidence,
    recommendation: insight.recommendation,
    confidence: insight.confidence,
    sampleSize: insight.sampleSize,
    windowSize: insight.windowSize,
    baselineWindowSize: insight.baselineWindowSize,
    payload: insight.payload,
  };
}
