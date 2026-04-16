export const WEEKLY_PLAN_LIMITS = {
  recentPlans: 4,
  topPatterns: 3,
  steps: 5,
  focusGoals: 3,
  reviewChecklistItems: 4,
  nextThreeGames: 3,
  lingeringWeaknesses: 3,
  fallbackEntityMatches: 2,
  minimumStarterMatches: 1,
} as const;

export const WEEKLY_PLAN_VERSION = 2;

export const WEEKLY_PLAN_STEP_TITLES = [
  "Step 1 · What to stop doing",
  "Step 2 · What to focus on in matches",
  "Step 3 · What to review after matches",
  "Step 4 · What to practice this week",
  "Step 5 · How to measure improvement",
] as const;

export const WEEKLY_PLAN_CONFIDENCE_ORDER = {
  high: 3,
  medium: 2,
  exploratory: 1,
} as const;

