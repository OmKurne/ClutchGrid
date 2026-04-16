import { InsightType } from "@prisma/client";
import { z } from "zod";

import type {
  AnalyticsInsight,
  AnalyticsInsightKind,
  ConfidenceLevel,
} from "@/features/analytics/domain/rules";

const persistedInsightKindValues = [
  "bad_map",
  "weak_agent",
  "inconsistent_kd",
  "poor_recent_form",
] as const satisfies AnalyticsInsightKind[];

const persistedConfidenceLevelValues = [
  "low",
  "medium",
  "high",
] as const satisfies ConfidenceLevel[];

const persistedInsightPayloadSchema = z
  .object({
    kind: z.enum(persistedInsightKindValues),
    confidenceLabel: z.enum(persistedConfidenceLevelValues),
    sampleSize: z.number().int().nonnegative(),
    baselineWindowSize: z.number().int().nonnegative(),
  })
  .passthrough();

const allowedInsightKindsByType: Record<InsightType, AnalyticsInsightKind[]> = {
  [InsightType.MAP_PERFORMANCE]: ["bad_map"],
  [InsightType.AGENT_PERFORMANCE]: ["weak_agent"],
  [InsightType.CONSISTENCY]: ["inconsistent_kd"],
  [InsightType.RECENT_FORM]: ["poor_recent_form"],
};

export interface PersistedAnalyticsInsightSummary {
  id: string;
  type: InsightType;
  title: string;
  evidence: string;
  recommendation: string;
  confidenceScore: number;
  confidenceLabel: ConfidenceLevel;
  windowSize: number;
  sampleSize: number;
  baselineWindowSize: number;
  generatedAt: Date;
  payload: Record<string, unknown>;
}

export function createPersistedAnalyticsInsightPayload(
  insight: AnalyticsInsight,
) {
  return {
    kind: insight.kind,
    confidenceLabel: insight.confidence.label,
    sampleSize: insight.sampleSize,
    baselineWindowSize: insight.baselineWindowSize,
    ...insight.payload,
  };
}

export function parsePersistedAnalyticsInsightSummary(input: {
  id: string;
  type: InsightType;
  title: string;
  evidence: string;
  recommendation: string;
  confidence: { toString(): string } | number;
  windowSize: number;
  payload: unknown;
  generatedAt: Date;
}) {
  const payload = persistedInsightPayloadSchema.parse(input.payload);
  const allowedKinds = allowedInsightKindsByType[input.type];

  if (!allowedKinds.includes(payload.kind)) {
    throw new Error("Persisted analytics insight kind does not match summary type.");
  }

  return {
    id: input.id,
    type: input.type,
    title: input.title,
    evidence: input.evidence,
    recommendation: input.recommendation,
    confidenceScore: Number(input.confidence),
    confidenceLabel: payload.confidenceLabel,
    windowSize: input.windowSize,
    sampleSize: payload.sampleSize,
    baselineWindowSize: payload.baselineWindowSize,
    generatedAt: input.generatedAt,
    payload,
  } satisfies PersistedAnalyticsInsightSummary;
}
