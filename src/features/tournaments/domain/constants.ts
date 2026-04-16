import {
  formatRankBandLabel,
  rankBandOptions,
  type RankBandValue,
} from "@/features/profile/domain/profile-options";

export const TOURNAMENT_LIMITS = {
  supportedSizes: [4, 8, 16] as const,
  minEntrantsToGenerateBracket: 2,
  minInGameNameLength: 3,
  maxInGameNameLength: 24,
  maxTeamNameLength: 40,
  minTeamNameLength: 2,
  maxTournamentTitleLength: 64,
  minTournamentTitleLength: 3,
  maxTournamentDescriptionLength: 280,
  maxReportNoteLength: 180,
  maxPartyCodeLength: 48,
  maxRosterSize: 5,
  minAdditionalRosterMembersForTeamEntry: 1,
  minModerationReasonLength: 10,
  maxModerationReasonLength: 220,
  defaultMatchSpacingMinutes: 60,
  recentTournamentCards: 6,
} as const;

export const TOURNAMENT_ENTRY_KIND_OPTIONS = [
  { value: "SOLO", label: "Solo player" },
  { value: "TEAM", label: "Team" },
] as const;

export const TOURNAMENT_SIZE_OPTIONS = TOURNAMENT_LIMITS.supportedSizes.map(
  (value) => ({
    value: String(value),
    label: `${value} entrants`,
  }),
) as ReadonlyArray<{
  value: `${(typeof TOURNAMENT_LIMITS.supportedSizes)[number]}`;
  label: string;
}>;

export const TOURNAMENT_MODERATION_STATUS_OPTIONS = [
  {
    value: "DISQUALIFIED",
    label: "Disqualify",
    helper: "Mark the participant as disqualified and block future tournament registration.",
  },
  {
    value: "BANNED",
    label: "Ban",
    helper: "Ban the participant from future tournament registration across the tournament workspace.",
  },
] as const;

const rankedOrder: readonly Exclude<RankBandValue, "UNRANKED">[] = [
  "IRON",
  "BRONZE",
  "SILVER",
  "GOLD",
  "PLATINUM",
  "DIAMOND",
  "ASCENDANT",
  "IMMORTAL",
  "RADIANT",
] as const;

export type TournamentEntryKind =
  (typeof TOURNAMENT_ENTRY_KIND_OPTIONS)[number]["value"];
export type TournamentSizeOptionValue =
  (typeof TOURNAMENT_SIZE_OPTIONS)[number]["value"];
export type TournamentModerationStatusValue =
  (typeof TOURNAMENT_MODERATION_STATUS_OPTIONS)[number]["value"];

export function formatTournamentSizeLabel(value: number) {
  return `${value} entrants`;
}

export function formatTournamentRoundLabel(
  roundNumber: number,
  totalRounds: number,
) {
  if (totalRounds === 1) {
    return "Final";
  }

  if (roundNumber === totalRounds) {
    return "Final";
  }

  if (roundNumber === totalRounds - 1) {
    return "Semifinals";
  }

  if (roundNumber === totalRounds - 2) {
    return "Quarterfinals";
  }

  return `Round ${roundNumber}`;
}

export function formatTournamentEntryKindLabel(value: TournamentEntryKind) {
  return (
    TOURNAMENT_ENTRY_KIND_OPTIONS.find((option) => option.value === value)?.label ??
    value
  );
}

export function formatTournamentModerationStatusLabel(
  value: TournamentModerationStatusValue,
) {
  return (
    TOURNAMENT_MODERATION_STATUS_OPTIONS.find((option) => option.value === value)
      ?.label ?? value
  );
}

export function getTournamentRankEligibilityLabel(input: {
  minimumEligibleRank?: RankBandValue | null;
  maximumEligibleRank?: RankBandValue | null;
}) {
  if (!input.minimumEligibleRank && !input.maximumEligibleRank) {
    return "Open to all ranks";
  }

  if (
    input.minimumEligibleRank &&
    input.maximumEligibleRank &&
    input.minimumEligibleRank === input.maximumEligibleRank
  ) {
    return `${formatRankBandLabel(input.minimumEligibleRank)} only`;
  }

  if (!input.minimumEligibleRank && input.maximumEligibleRank) {
    return `${formatRankBandLabel(input.maximumEligibleRank)} and below`;
  }

  if (input.minimumEligibleRank && !input.maximumEligibleRank) {
    return `${formatRankBandLabel(input.minimumEligibleRank)} and above`;
  }

  return `${formatRankBandLabel(input.minimumEligibleRank!)} to ${formatRankBandLabel(input.maximumEligibleRank!)}`;
}

export function getTournamentRankEligibilityHelper(input: {
  minimumEligibleRank?: RankBandValue | null;
  maximumEligibleRank?: RankBandValue | null;
}) {
  if (!input.minimumEligibleRank && !input.maximumEligibleRank) {
    return "Registration is open to any current rank band.";
  }

  return `Eligible current rank: ${getTournamentRankEligibilityLabel(input)}.`;
}

function getRankBandOrderValue(value: Exclude<RankBandValue, "UNRANKED">) {
  return rankedOrder.indexOf(value);
}

export function isTournamentRankRangeValid(input: {
  minimumEligibleRank?: RankBandValue | null;
  maximumEligibleRank?: RankBandValue | null;
}) {
  if (!input.minimumEligibleRank || !input.maximumEligibleRank) {
    return true;
  }

  if (
    input.minimumEligibleRank === "UNRANKED" ||
    input.maximumEligibleRank === "UNRANKED"
  ) {
    return input.minimumEligibleRank === input.maximumEligibleRank;
  }

  return (
    getRankBandOrderValue(input.minimumEligibleRank) <=
    getRankBandOrderValue(input.maximumEligibleRank)
  );
}

export function isTournamentRankEligible(input: {
  currentRank: RankBandValue;
  minimumEligibleRank?: RankBandValue | null;
  maximumEligibleRank?: RankBandValue | null;
}) {
  if (!input.minimumEligibleRank && !input.maximumEligibleRank) {
    return true;
  }

  if (input.currentRank === "UNRANKED") {
    return (
      input.minimumEligibleRank === "UNRANKED" ||
      input.maximumEligibleRank === "UNRANKED"
    );
  }

  const currentValue = getRankBandOrderValue(input.currentRank);

  if (
    input.minimumEligibleRank &&
    input.minimumEligibleRank !== "UNRANKED" &&
    currentValue < getRankBandOrderValue(input.minimumEligibleRank)
  ) {
    return false;
  }

  if (
    input.maximumEligibleRank &&
    input.maximumEligibleRank !== "UNRANKED" &&
    currentValue > getRankBandOrderValue(input.maximumEligibleRank)
  ) {
    return false;
  }

  return true;
}

export const tournamentRankOptions = rankBandOptions;

export function isPeakRankAtLeastCurrentRank(
  currentRank: RankBandValue,
  peakRank: RankBandValue,
) {
  if (currentRank === "UNRANKED") {
    return true;
  }

  if (peakRank === "UNRANKED") {
    return false;
  }

  return getRankBandOrderValue(peakRank) >= getRankBandOrderValue(currentRank);
}
