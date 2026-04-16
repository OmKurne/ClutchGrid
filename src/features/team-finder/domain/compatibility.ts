import type {
  RankBandValue,
  RegionValue,
  RoleValue,
} from "@/features/profile/domain/profile-options";

import {
  type AvailabilityDayValue,
  type SessionBlockValue,
} from "./team-finder-options";

export interface TeamFinderCompatibilityProfile {
  userId: string;
  region: RegionValue;
  rankBand: RankBandValue;
  mainRole: RoleValue;
  preferredRoles: RoleValue[];
  languages: string[];
  availability: {
    days: AvailabilityDayValue[];
    sessionBlocks: SessionBlockValue[];
  };
}

export interface CompatibilityBreakdownItem {
  key: "role" | "rank" | "schedule" | "language";
  label: string;
  points: number;
  maxPoints: number;
  summary: string;
}

export interface CompatibilityResult {
  score: number;
  label: "High fit" | "Solid fit" | "Stretch fit";
  summary: string;
  breakdown: CompatibilityBreakdownItem[];
}

const COMPATIBILITY_WEIGHTS = {
  role: 40,
  rank: 25,
  schedule: 25,
  language: 10,
} as const;

const rankOrder: Record<RankBandValue, number> = {
  IRON: 0,
  BRONZE: 1,
  SILVER: 2,
  GOLD: 3,
  PLATINUM: 4,
  DIAMOND: 5,
  ASCENDANT: 6,
  IMMORTAL: 7,
  RADIANT: 8,
  UNRANKED: 1,
};

const complementaryRoles: Record<RoleValue, RoleValue[]> = {
  DUELIST: ["INITIATOR", "CONTROLLER", "SENTINEL", "FLEX"],
  INITIATOR: ["DUELIST", "CONTROLLER", "SENTINEL", "FLEX"],
  CONTROLLER: ["DUELIST", "INITIATOR", "SENTINEL", "FLEX"],
  SENTINEL: ["DUELIST", "INITIATOR", "CONTROLLER", "FLEX"],
  FLEX: ["DUELIST", "INITIATOR", "CONTROLLER", "SENTINEL", "FLEX"],
};

function uniqueStrings(values: string[]) {
  return [...new Set(values)];
}

function getSharedValues<TValue extends string>(
  left: TValue[],
  right: TValue[],
) {
  const rightSet = new Set(right);

  return left.filter((value) => rightSet.has(value));
}

function formatRoleScoreSummary(viewer: TeamFinderCompatibilityProfile, candidate: TeamFinderCompatibilityProfile) {
  return `${viewer.mainRole} pairs with ${candidate.mainRole} for cleaner role coverage.`;
}

function calculateRoleScore(
  viewer: TeamFinderCompatibilityProfile,
  candidate: TeamFinderCompatibilityProfile,
): CompatibilityBreakdownItem {
  const candidateRoles = uniqueStrings([
    candidate.mainRole,
    ...candidate.preferredRoles,
  ]) as RoleValue[];
  const idealComplements = complementaryRoles[viewer.mainRole];

  if (viewer.mainRole === "FLEX" || candidateRoles.includes("FLEX")) {
    return {
      key: "role",
      label: "Role coverage",
      points: 34,
      maxPoints: COMPATIBILITY_WEIGHTS.role,
      summary:
        "At least one of you brings flex coverage, which keeps the duo or trio role shape adaptable.",
    };
  }

  if (candidateRoles.some((role) => idealComplements.includes(role))) {
    return {
      key: "role",
      label: "Role coverage",
      points: COMPATIBILITY_WEIGHTS.role,
      maxPoints: COMPATIBILITY_WEIGHTS.role,
      summary: formatRoleScoreSummary(viewer, candidate),
    };
  }

  if (candidate.mainRole === viewer.mainRole) {
    return {
      key: "role",
      label: "Role coverage",
      points: 14,
      maxPoints: COMPATIBILITY_WEIGHTS.role,
      summary:
        "You both anchor the same primary role, so the pair is playable but less complementary.",
    };
  }

  return {
    key: "role",
    label: "Role coverage",
    points: 24,
    maxPoints: COMPATIBILITY_WEIGHTS.role,
    summary:
      "The roles are different enough to work, but not as naturally complementary as the strongest pairings.",
  };
}

function calculateRankScore(
  viewer: TeamFinderCompatibilityProfile,
  candidate: TeamFinderCompatibilityProfile,
): CompatibilityBreakdownItem {
  const rankDistance = Math.abs(
    rankOrder[viewer.rankBand] - rankOrder[candidate.rankBand],
  );

  if (rankDistance === 0) {
    return {
      key: "rank",
      label: "Rank proximity",
      points: COMPATIBILITY_WEIGHTS.rank,
      maxPoints: COMPATIBILITY_WEIGHTS.rank,
      summary: "You are in the same rank band, so the queue difficulty should feel aligned.",
    };
  }

  if (rankDistance === 1) {
    return {
      key: "rank",
      label: "Rank proximity",
      points: 21,
      maxPoints: COMPATIBILITY_WEIGHTS.rank,
      summary:
        "You are one rank band apart, which is still a stable fit for ranked improvement sessions.",
    };
  }

  if (rankDistance === 2) {
    return {
      key: "rank",
      label: "Rank proximity",
      points: 14,
      maxPoints: COMPATIBILITY_WEIGHTS.rank,
      summary:
        "You are two rank bands apart, so the fit is workable but less even for shared improvement goals.",
    };
  }

  return {
    key: "rank",
    label: "Rank proximity",
    points: 6,
    maxPoints: COMPATIBILITY_WEIGHTS.rank,
    summary:
      "There is a large rank gap, so the fit may be better for casual or review sessions than strict ranked climbing.",
  };
}

function calculateScheduleScore(
  viewer: TeamFinderCompatibilityProfile,
  candidate: TeamFinderCompatibilityProfile,
): CompatibilityBreakdownItem {
  const sharedDays = getSharedValues(
    viewer.availability.days,
    candidate.availability.days,
  );
  const sharedBlocks = getSharedValues(
    viewer.availability.sessionBlocks,
    candidate.availability.sessionBlocks,
  );
  const dayPoints = Math.min(sharedDays.length * 6, 15);
  const blockPoints = Math.min(sharedBlocks.length * 5, 10);
  const points = dayPoints + blockPoints;

  if (points === 0) {
    return {
      key: "schedule",
      label: "Schedule overlap",
      points,
      maxPoints: COMPATIBILITY_WEIGHTS.schedule,
      summary:
        "No overlapping schedule blocks are recorded yet, so this pairing would need manual coordination.",
    };
  }

  return {
    key: "schedule",
    label: "Schedule overlap",
    points,
    maxPoints: COMPATIBILITY_WEIGHTS.schedule,
    summary: `Shared schedule windows: ${sharedDays.length} day(s) and ${sharedBlocks.length} session block(s).`,
  };
}

function calculateLanguageScore(
  viewer: TeamFinderCompatibilityProfile,
  candidate: TeamFinderCompatibilityProfile,
): CompatibilityBreakdownItem {
  const sharedLanguages = getSharedValues(viewer.languages, candidate.languages);

  if (sharedLanguages.length === 0) {
    return {
      key: "language",
      label: "Language fit",
      points: 0,
      maxPoints: COMPATIBILITY_WEIGHTS.language,
      summary:
        "No shared language is recorded, so comms quality would need to be confirmed before queueing.",
    };
  }

  return {
    key: "language",
    label: "Language fit",
    points: COMPATIBILITY_WEIGHTS.language,
    maxPoints: COMPATIBILITY_WEIGHTS.language,
    summary: `Shared language coverage: ${sharedLanguages.join(", ")}.`,
  };
}

function buildCompatibilityLabel(score: number): CompatibilityResult["label"] {
  if (score >= 75) {
    return "High fit";
  }

  if (score >= 50) {
    return "Solid fit";
  }

  return "Stretch fit";
}

export function calculateCompatibilityScore(
  viewer: TeamFinderCompatibilityProfile,
  candidate: TeamFinderCompatibilityProfile,
): CompatibilityResult {
  const breakdown = [
    calculateRoleScore(viewer, candidate),
    calculateRankScore(viewer, candidate),
    calculateScheduleScore(viewer, candidate),
    calculateLanguageScore(viewer, candidate),
  ];
  const score = breakdown.reduce((total, item) => total + item.points, 0);
  const label = buildCompatibilityLabel(score);
  const strongestFactors = breakdown
    .filter((item) => item.points > 0)
    .sort((left, right) => right.points - left.points)
    .slice(0, 2)
    .map((item) => item.label.toLowerCase());

  return {
    score,
    label,
    summary:
      strongestFactors.length > 0
        ? `Best fit comes from ${strongestFactors.join(" and ")}.`
        : "No strong compatibility factors are recorded yet.",
    breakdown,
  };
}
