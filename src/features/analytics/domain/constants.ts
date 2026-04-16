export const ANALYTICS_WINDOWS = {
  rollingBaselineMatches: 20,
  recentFormCurrentMatches: 5,
  recentFormPreviousMatches: 10,
  consistencyCurrentMatches: 8,
  consistencyPreviousMatches: 12,
} as const;

export const ANALYTICS_SAMPLE_THRESHOLDS = {
  minimumMatchesForAnalytics: 10,
  badMapMatches: 5,
  weakAgentMatches: 4,
  recentFormCurrentMatches: ANALYTICS_WINDOWS.recentFormCurrentMatches,
  recentFormPreviousMatches: 5,
  consistencyCurrentMatches: ANALYTICS_WINDOWS.consistencyCurrentMatches,
  consistencyPreviousMatches: 8,
} as const;

export const ANALYTICS_REGRESSION_THRESHOLDS = {
  badMap: {
    winRateDrop: 0.18,
    kdDrop: 0.18,
    minimumRegressionScore: 2,
  },
  weakAgent: {
    winRateDrop: 0.12,
    kdDrop: 0.15,
    minimumRegressionScore: 1.85,
  },
  recentForm: {
    winRateDrop: 0.25,
    kdDrop: 0.18,
    averageCombatScoreDrop: 18,
    minimumRegressionScore: 1.85,
  },
  consistency: {
    kdStandardDeviationIncrease: 0.18,
    lowKdFloor: 0.85,
    highKdFloor: 1.15,
    minimumLowKdMatches: 3,
    minimumHighKdMatches: 2,
  },
} as const;

export const ANALYTICS_CONFIDENCE = {
  baseScore: 0.45,
  sampleWeight: 0.2,
  severityWeight: 0.25,
  maximumScore: 0.9,
  mediumScore: 0.65,
  highScore: 0.8,
} as const;
