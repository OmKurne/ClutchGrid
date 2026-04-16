import { logServerEvent } from "./logger";

type ProductAnalyticsCategory =
  | "auth"
  | "onboarding"
  | "imports"
  | "weekly_plan";

type ProductAnalyticsOutcome = "success" | "error" | "reused";

export interface ProductAnalyticsEvent {
  name: string;
  category: ProductAnalyticsCategory;
  outcome: ProductAnalyticsOutcome;
  actorUserId?: string | undefined;
  properties?: Record<string, unknown> | undefined;
}

export function trackServerAnalyticsEvent(
  event: ProductAnalyticsEvent,
) {
  return logServerEvent({
    level: "info",
    event: `product_analytics.${event.name}`,
    message: `Tracked product event: ${event.name}`,
    data: {
      category: event.category,
      outcome: event.outcome,
      ...(event.actorUserId ? { actorUserId: event.actorUserId } : {}),
      ...(event.properties ? { properties: event.properties } : {}),
    },
  });
}
