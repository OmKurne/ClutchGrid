import {
  RankBand,
  Region,
  TournamentMatchStatus,
  TournamentModerationStatus,
  TournamentStatus,
  UserRole,
  type Prisma,
  type TournamentEntryType,
} from "@prisma/client";

import {
  formatRankBandLabel,
  formatRegionLabel,
} from "@/features/profile/domain/profile-options";
import {
  buildSingleEliminationBracket,
  reconcileSingleEliminationBracket,
  type PersistedTournamentBracketMatch,
} from "@/features/tournaments/domain/bracket";
import {
  formatTournamentEntryKindLabel,
  formatTournamentModerationStatusLabel,
  formatTournamentSizeLabel,
  formatTournamentRoundLabel,
  getTournamentRankEligibilityHelper,
  getTournamentRankEligibilityLabel,
  isTournamentRankEligible,
  TOURNAMENT_LIMITS,
  type TournamentEntryKind,
  type TournamentModerationStatusValue,
} from "@/features/tournaments/domain/constants";
import type {
  CreateTournamentInput,
  RegisterTournamentEntryInput,
  TournamentMatchPartyCodeInput,
  TournamentMatchOutcomeInput,
  TournamentParticipantModerationInput,
} from "@/features/tournaments/domain/tournament.schemas";
import { prisma } from "@/server/db/client";

export class TournamentServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TournamentServiceError";
  }
}

interface TournamentCardRecord {
  id: string;
  title: string;
  description: string | null;
  region: Region;
  scheduledAt: Date;
  size: number;
  minimumEligibleRank: RankBand | null;
  maximumEligibleRank: RankBand | null;
  status: TournamentStatus;
  ownerId: string;
  owner: {
    profile: {
      displayName: string;
    } | null;
  };
  teams: Array<{
    id: string;
    name: string;
  }>;
  _count: {
    teams: number;
    matches: number;
  };
}

interface TournamentTeamRecord {
  id: string;
  name: string;
  entryType: TournamentEntryType;
  seed: number | null;
  captainUserId: string | null;
  registrationInGameName: string | null;
  registrationCurrentRank: RankBand | null;
  registrationPeakRank: RankBand | null;
  moderationStatus: TournamentModerationStatus | null;
  moderationReason: string | null;
  members: Array<{
    id: string;
    displayName: string;
    userId: string | null;
  }>;
}

interface TournamentMatchRecord {
  id: string;
  roundNumber: number;
  matchNumber: number;
  bestOf: number;
  scheduledAt: Date | null;
  status: TournamentMatchStatus;
  teamAId: string | null;
  teamBId: string | null;
  winnerTeamId: string | null;
  teamAScore: number | null;
  teamBScore: number | null;
  partyCode: string | null;
  reportNote: string | null;
  reportedAt: Date | null;
  reportedByUserId: string | null;
  teamA: {
    id: string;
    name: string;
  } | null;
  teamB: {
    id: string;
    name: string;
  } | null;
  winnerTeam: {
    id: string;
    name: string;
  } | null;
  reportedByUser: {
    email: string;
    profile: {
      displayName: string;
    } | null;
  } | null;
}

export interface TournamentSummaryCard {
  id: string;
  title: string;
  description: string | null;
  status: TournamentStatus;
  statusLabel: string;
  regionLabel: string;
  scheduledAtLabel: string;
  sizeLabel: string;
  rankEligibilityLabel: string;
  entrantCount: number;
  openSlots: number;
  bracketGenerated: boolean;
  ownerDisplayName: string;
  viewerState: "organizer" | "participant" | "discover";
  entrantPreview: string[];
}

export interface TournamentWorkspaceData {
  viewerSummary: {
    displayName: string;
    regionLabel: string;
    isAdmin: boolean;
  };
  stats: {
    organizingCount: number;
    participatingCount: number;
    discoverableCount: number;
  };
  createForm: {
    initialValues: {
      title: string;
      description: string;
      region: Region;
      scheduledAt: string;
      size: "4" | "8" | "16";
      minimumEligibleRank: string;
      maximumEligibleRank: string;
    };
  } | null;
  organizerTournaments: TournamentSummaryCard[];
  participantTournaments: TournamentSummaryCard[];
  openTournaments: TournamentSummaryCard[];
}

export interface TournamentDetailEntrant {
  id: string;
  name: string;
  entryType: TournamentEntryKind;
  entryTypeLabel: string;
  seedLabel: string;
  isViewerEntrant: boolean;
  subjectUserId: string | null;
  registrationDetails: {
    inGameName: string | null;
    currentRankLabel: string | null;
    peakRankLabel: string | null;
  };
  moderation: {
    status: TournamentModerationStatusValue | null;
    statusLabel: string | null;
    reason: string | null;
    canModerate: boolean;
  };
  members: Array<{
    id: string;
    displayName: string;
    isLinkedUser: boolean;
    isViewer: boolean;
  }>;
}

export interface TournamentRoundMatchView {
  id: string;
  roundNumber: number;
  matchNumber: number;
  title: string;
  status: TournamentMatchStatus;
  statusLabel: string;
  teamA: {
    id: string;
    name: string;
  } | null;
  teamB: {
    id: string;
    name: string;
  } | null;
  winnerTeamId: string | null;
  winnerName: string | null;
  bestOfLabel: string;
  scheduledAtLabel: string | null;
  scorelineLabel: string | null;
  reportNote: string | null;
  reportedAtLabel: string | null;
  reportedByLabel: string | null;
  participantsReady: boolean;
  canReport: boolean;
  canReview: boolean;
  partyCodeState: {
    canEdit: boolean;
    canView: boolean;
    value: string;
    helper: string;
  };
  winnerOptions: Array<{
    value: string;
    label: string;
  }>;
  initialValues: {
    winnerTeamId: string;
    teamAScore: string;
    teamBScore: string;
    reportNote: string;
  };
}

export interface TournamentRoundView {
  roundNumber: number;
  label: string;
  matches: TournamentRoundMatchView[];
}

export interface TournamentDetailData {
  summary: {
    id: string;
    title: string;
    description: string | null;
    status: TournamentStatus;
    statusLabel: string;
    regionLabel: string;
    scheduledAtLabel: string;
    sizeLabel: string;
    rankEligibilityLabel: string;
    rankEligibilityHelper: string;
    ownerDisplayName: string;
    entrantCount: number;
    openSlots: number;
    confirmedMatches: number;
    reportedMatches: number;
    totalMatches: number;
    remainingMatches: number;
    registrationState: {
      canRegister: boolean;
      title: string | null;
      description: string;
    };
    canGenerateBracket: boolean;
    isOrganizer: boolean;
    isAdmin: boolean;
    canManageTournament: boolean;
    isParticipant: boolean;
    bracketReady: boolean;
  };
  viewer: {
    entrantName: string | null;
    displayName: string;
  };
  restriction: {
    statusLabel: string | null;
    reason: string | null;
  };
  registrationForm: {
    initialValues: {
      tournamentId: string;
      entryKind: TournamentEntryKind;
      inGameName: string;
      currentRank: RankBand;
      peakRank: RankBand;
      teamName: string;
      rosterInput: string;
    };
  };
  entrants: TournamentDetailEntrant[];
  rounds: TournamentRoundView[];
}

const tournamentCardSelect = {
  id: true,
  title: true,
  description: true,
  region: true,
  scheduledAt: true,
  size: true,
  minimumEligibleRank: true,
  maximumEligibleRank: true,
  status: true,
  ownerId: true,
  owner: {
    select: {
      profile: {
        select: {
          displayName: true,
        },
      },
    },
  },
  teams: {
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: 3,
    select: {
      id: true,
      name: true,
    },
  },
  _count: {
    select: {
      teams: true,
      matches: true,
    },
  },
} satisfies Prisma.TournamentSelect;

const tournamentDetailSelect = {
  id: true,
  title: true,
  description: true,
  region: true,
  scheduledAt: true,
  size: true,
  minimumEligibleRank: true,
  maximumEligibleRank: true,
  status: true,
  ownerId: true,
  owner: {
    select: {
      email: true,
      profile: {
        select: {
          displayName: true,
        },
      },
    },
  },
  teams: {
    orderBy: [{ seed: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      entryType: true,
      seed: true,
      captainUserId: true,
      registrationInGameName: true,
      registrationCurrentRank: true,
      registrationPeakRank: true,
      moderationStatus: true,
      moderationReason: true,
      members: {
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: {
          id: true,
          displayName: true,
          userId: true,
        },
      },
    },
  },
  matches: {
    orderBy: [{ roundNumber: "asc" }, { matchNumber: "asc" }],
    select: {
      id: true,
      roundNumber: true,
      matchNumber: true,
      bestOf: true,
      scheduledAt: true,
      status: true,
      teamAId: true,
      teamBId: true,
      winnerTeamId: true,
      teamAScore: true,
      teamBScore: true,
      partyCode: true,
      reportNote: true,
      reportedAt: true,
      reportedByUserId: true,
      teamA: {
        select: {
          id: true,
          name: true,
        },
      },
      teamB: {
        select: {
          id: true,
          name: true,
        },
      },
      winnerTeam: {
        select: {
          id: true,
          name: true,
        },
      },
      reportedByUser: {
        select: {
          email: true,
          profile: {
            select: {
              displayName: true,
            },
          },
        },
      },
    },
  },
} satisfies Prisma.TournamentSelect;

function formatDateTimeLabel(value: Date) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(value);
}

function formatDateTimeInputValue(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  const hours = String(value.getHours()).padStart(2, "0");
  const minutes = String(value.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function createDefaultTournamentDateInput() {
  const value = new Date();
  value.setDate(value.getDate() + 3);
  value.setHours(19, 0, 0, 0);

  return formatDateTimeInputValue(value);
}

function formatTournamentStatusLabel(status: TournamentStatus) {
  switch (status) {
    case TournamentStatus.DRAFT:
      return "Draft";
    case TournamentStatus.REGISTRATION_OPEN:
      return "Registration Open";
    case TournamentStatus.IN_PROGRESS:
      return "In Progress";
    case TournamentStatus.COMPLETED:
      return "Completed";
    case TournamentStatus.CANCELLED:
      return "Cancelled";
    default:
      return status;
  }
}

function formatMatchStatusLabel(status: TournamentMatchStatus) {
  switch (status) {
    case TournamentMatchStatus.SCHEDULED:
      return "Scheduled";
    case TournamentMatchStatus.REPORTED:
      return "Reported";
    case TournamentMatchStatus.CONFIRMED:
      return "Confirmed";
    default:
      return status;
  }
}

function getOwnerDisplayName(input: {
  email: string;
  profile: {
    displayName: string;
  } | null;
}) {
  return input.profile?.displayName ?? input.email;
}

function isViewerOnTournamentTeam(
  viewerId: string,
  team:
    | {
        captainUserId: string | null;
        members: Array<{
          userId: string | null;
        }>;
      }
    | null
    | undefined,
) {
  if (!team) {
    return false;
  }

  if (team.captainUserId === viewerId) {
    return true;
  }

  return team.members.some((member) => member.userId === viewerId);
}

function buildSoloEntrantName(
  displayName: string,
  existingNames: Set<string>,
) {
  if (!existingNames.has(displayName.toLowerCase())) {
    return displayName;
  }

  let suffix = 2;

  while (existingNames.has(`${displayName} ${suffix}`.toLowerCase())) {
    suffix += 1;
  }

  return `${displayName} ${suffix}`;
}

function getNormalizedExistingTeamNames(teams: Array<{ name: string }>) {
  return new Set(teams.map((team) => team.name.trim().toLowerCase()));
}

function getAdditionalRosterMembers(
  viewerDisplayName: string,
  rosterNames: string[],
) {
  const normalizedViewerName = viewerDisplayName.trim().toLowerCase();
  const seenNames = new Set<string>();
  const additionalMembers: string[] = [];

  for (const name of rosterNames) {
    const normalizedName = name.trim().toLowerCase();

    if (!normalizedName || normalizedName === normalizedViewerName) {
      continue;
    }

    if (seenNames.has(normalizedName)) {
      continue;
    }

    seenNames.add(normalizedName);
    additionalMembers.push(name.trim());
  }

  return additionalMembers;
}

function validateReportedScores(input: {
  winnerTeamId: string;
  teamAId: string;
  teamBId: string;
  teamAScore: number | undefined;
  teamBScore: number | undefined;
}) {
  if (input.winnerTeamId !== input.teamAId && input.winnerTeamId !== input.teamBId) {
    throw new TournamentServiceError("The selected winner is not part of this match.");
  }

  if (input.teamAScore === undefined || input.teamBScore === undefined) {
    return;
  }

  if (
    input.winnerTeamId === input.teamAId &&
    input.teamAScore <= input.teamBScore
  ) {
    throw new TournamentServiceError(
      "Team A must have the higher score when it is selected as the winner.",
    );
  }

  if (
    input.winnerTeamId === input.teamBId &&
    input.teamBScore <= input.teamAScore
  ) {
    throw new TournamentServiceError(
      "Team B must have the higher score when it is selected as the winner.",
    );
  }
}

function buildTournamentCard(
  tournament: TournamentCardRecord,
  viewerState: TournamentSummaryCard["viewerState"],
): TournamentSummaryCard {
  return {
    id: tournament.id,
    title: tournament.title,
    description: tournament.description,
    status: tournament.status,
    statusLabel: formatTournamentStatusLabel(tournament.status),
    regionLabel: formatRegionLabel(tournament.region),
    scheduledAtLabel: formatDateTimeLabel(tournament.scheduledAt),
    sizeLabel: formatTournamentSizeLabel(tournament.size),
    rankEligibilityLabel: getTournamentRankEligibilityLabel({
      minimumEligibleRank: tournament.minimumEligibleRank,
      maximumEligibleRank: tournament.maximumEligibleRank,
    }),
    entrantCount: tournament._count.teams,
    openSlots: Math.max(tournament.size - tournament._count.teams, 0),
    bracketGenerated: tournament._count.matches > 0,
    ownerDisplayName:
      tournament.owner.profile?.displayName ?? "Tournament organizer",
    viewerState,
    entrantPreview: tournament.teams.slice(0, 3).map((team) => team.name),
  };
}

function getViewerEntrant(
  teams: TournamentTeamRecord[],
  viewerId: string,
) {
  return teams.find((team) => isViewerOnTournamentTeam(viewerId, team)) ?? null;
}

function getScoreLabel(match: TournamentMatchRecord) {
  if (match.teamAScore == null || match.teamBScore == null) {
    return null;
  }

  return `${match.teamAScore}-${match.teamBScore}`;
}

function buildReporterLabel(match: TournamentMatchRecord) {
  if (!match.reportedByUser) {
    return null;
  }

  return match.reportedByUser.profile?.displayName ?? match.reportedByUser.email;
}

function getTournamentMatchScheduledAt(baseDate: Date, roundNumber: number) {
  return new Date(
    baseDate.getTime() +
      (roundNumber - 1) * TOURNAMENT_LIMITS.defaultMatchSpacingMinutes * 60 * 1000,
  );
}

function buildPartyCodeState(input: {
  partyCode: string | null;
  scheduledAt: Date | null;
  participantsReady: boolean;
  isTournamentParticipant: boolean;
  canManageTournament: boolean;
  now: Date;
}) {
  if (!input.participantsReady) {
    return {
      canEdit: false,
      canView: false,
      value: "",
      helper: "Party codes unlock after both entrants are locked into the match.",
    };
  }

  if (!input.scheduledAt) {
    return {
      canEdit: false,
      canView: false,
      value: "",
      helper: "This match has not been given a start time yet.",
    };
  }

  const hasStarted = input.scheduledAt <= input.now;

  if (!hasStarted) {
    return {
      canEdit: false,
      canView: false,
      value: "",
      helper: input.canManageTournament
        ? "Party code entry unlocks when the scheduled start time is reached."
        : "Party code stays hidden until match start for registered participants.",
    };
  }

  if (input.canManageTournament) {
    return {
      canEdit: true,
      canView: true,
      value: input.partyCode ?? "",
      helper: input.partyCode
        ? "Update the party code if the lobby changes."
        : "Add the party code when the lobby is ready.",
    };
  }

  if (!input.isTournamentParticipant) {
    return {
      canEdit: false,
      canView: false,
      value: "",
      helper: "Party codes are visible only to registered tournament participants.",
    };
  }

  if (!input.partyCode) {
    return {
      canEdit: false,
      canView: false,
      value: "",
      helper: "The organizer has not posted the party code yet.",
    };
  }

  return {
    canEdit: false,
    canView: true,
    value: input.partyCode,
    helper: "Party code is live for registered participants.",
  };
}

function buildRoundViews(input: {
  matches: TournamentMatchRecord[];
  teams: TournamentTeamRecord[];
  viewerId: string;
  isTournamentParticipant: boolean;
  canManageTournament: boolean;
  now: Date;
}) {
  if (input.matches.length === 0) {
    return [];
  }

  const totalRounds = Math.max(...input.matches.map((match) => match.roundNumber));
  const viewerTeamIds = new Set(
    input.teams
      .filter((team) => isViewerOnTournamentTeam(input.viewerId, team))
      .map((team) => team.id),
  );

  return Array.from({ length: totalRounds }, (_, roundIndex) => {
    const roundNumber = roundIndex + 1;
    const matches = input.matches
      .filter((match) => match.roundNumber === roundNumber)
      .map((match) => {
        const participantsReady = Boolean(match.teamA && match.teamB);
        const viewerCanReport =
          participantsReady &&
          !input.canManageTournament &&
          (viewerTeamIds.has(match.teamAId ?? "") ||
            viewerTeamIds.has(match.teamBId ?? "")) &&
          match.status !== TournamentMatchStatus.CONFIRMED;
        const viewerCanReview = participantsReady && input.canManageTournament;
        const partyCodeState = buildPartyCodeState({
          partyCode: match.partyCode,
          scheduledAt: match.scheduledAt,
          participantsReady,
          isTournamentParticipant: input.isTournamentParticipant,
          canManageTournament: input.canManageTournament,
          now: input.now,
        });

        return {
          id: match.id,
          roundNumber: match.roundNumber,
          matchNumber: match.matchNumber,
          title: `Match ${match.matchNumber}`,
          status: match.status,
          statusLabel: formatMatchStatusLabel(match.status),
          teamA: match.teamA,
          teamB: match.teamB,
          winnerTeamId: match.winnerTeamId,
          winnerName: match.winnerTeam?.name ?? null,
          bestOfLabel: `Best of ${match.bestOf}`,
          scheduledAtLabel: match.scheduledAt
            ? formatDateTimeLabel(match.scheduledAt)
            : null,
          scorelineLabel: getScoreLabel(match),
          reportNote: match.reportNote,
          reportedAtLabel: match.reportedAt
            ? formatDateTimeLabel(match.reportedAt)
            : null,
          reportedByLabel: buildReporterLabel(match),
          participantsReady,
          canReport: viewerCanReport,
          canReview: viewerCanReview,
          partyCodeState,
          winnerOptions: [match.teamA, match.teamB]
            .filter((team): team is NonNullable<typeof team> => Boolean(team))
            .map((team) => ({
              value: team.id,
              label: team.name,
            })),
          initialValues: {
            winnerTeamId: match.winnerTeamId ?? "",
            teamAScore: match.teamAScore != null ? String(match.teamAScore) : "",
            teamBScore: match.teamBScore != null ? String(match.teamBScore) : "",
            reportNote: match.reportNote ?? "",
          },
        };
      });

    return {
      roundNumber,
      label: formatTournamentRoundLabel(roundNumber, totalRounds),
      matches,
    };
  });
}

function buildEntrantViews(
  teams: TournamentTeamRecord[],
  viewerId: string,
  canManageTournament: boolean,
): TournamentDetailEntrant[] {
  return teams.map((team) => ({
    id: team.id,
    name: team.name,
    entryType: team.entryType,
    entryTypeLabel: formatTournamentEntryKindLabel(team.entryType),
    seedLabel: team.seed != null ? `Seed ${team.seed}` : "Unseeded",
    isViewerEntrant: isViewerOnTournamentTeam(viewerId, team),
    subjectUserId: team.captainUserId,
    registrationDetails: {
      inGameName: team.registrationInGameName,
      currentRankLabel: team.registrationCurrentRank
        ? formatRankBandLabel(team.registrationCurrentRank)
        : null,
      peakRankLabel: team.registrationPeakRank
        ? formatRankBandLabel(team.registrationPeakRank)
        : null,
    },
    moderation: {
      status: team.moderationStatus,
      statusLabel: team.moderationStatus
        ? formatTournamentModerationStatusLabel(team.moderationStatus)
        : null,
      reason: team.moderationReason,
      canModerate: canManageTournament && Boolean(team.captainUserId),
    },
    members: team.members.map((member) => ({
      id: member.id,
      displayName: member.displayName,
      isLinkedUser: Boolean(member.userId),
      isViewer: member.userId === viewerId,
    })),
  }));
}

function buildUpdatedMatchRecord(
  currentMatch: TournamentMatchRecord,
  input: TournamentMatchOutcomeInput,
  reportingUserId: string,
  nextStatus: TournamentMatchStatus,
): PersistedTournamentBracketMatch {
  return {
    id: currentMatch.id,
    roundNumber: currentMatch.roundNumber,
    matchNumber: currentMatch.matchNumber,
    status: nextStatus,
    teamAId: currentMatch.teamAId,
    teamBId: currentMatch.teamBId,
    winnerTeamId: input.winnerTeamId,
    teamAScore: input.teamAScore ?? null,
    teamBScore: input.teamBScore ?? null,
    reportedByUserId: currentMatch.reportedByUserId ?? reportingUserId,
    reportNote: input.reportNote ?? null,
    reportedAt: new Date(),
  };
}

function buildPersistedBracketMatches(matches: TournamentMatchRecord[]) {
  return matches.map(
    (match): PersistedTournamentBracketMatch => ({
      id: match.id,
      roundNumber: match.roundNumber,
      matchNumber: match.matchNumber,
      status: match.status,
      teamAId: match.teamAId,
      teamBId: match.teamBId,
      winnerTeamId: match.winnerTeamId,
      teamAScore: match.teamAScore,
      teamBScore: match.teamBScore,
      reportedByUserId: match.reportedByUserId,
      reportNote: match.reportNote,
      reportedAt: match.reportedAt,
    }),
  );
}

function getFinalMatchStatus(matches: PersistedTournamentBracketMatch[]) {
  const finalMatch = [...matches].sort((left, right) => {
    if (left.roundNumber !== right.roundNumber) {
      return right.roundNumber - left.roundNumber;
    }

    return right.matchNumber - left.matchNumber;
  })[0];

  return finalMatch?.status ?? TournamentMatchStatus.SCHEDULED;
}

async function getViewerProfileForTournament(userId: string) {
  const viewer = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      email: true,
      role: true,
      profile: {
        select: {
          displayName: true,
          region: true,
          rankBand: true,
        },
      },
    },
  });

  if (!viewer?.profile) {
    throw new TournamentServiceError(
      "Complete onboarding before using the tournament tool.",
    );
  }

  return {
    id: viewer.id,
    displayName: viewer.profile.displayName,
    region: viewer.profile.region,
    rankBand: viewer.profile.rankBand,
    email: viewer.email,
    role: viewer.role,
    isAdmin: viewer.role === UserRole.ADMIN,
  };
}

export async function getTournamentWorkspaceData(
  userId: string,
): Promise<TournamentWorkspaceData> {
  const viewer = await getViewerProfileForTournament(userId);

  const [organizerTournaments, participantTournaments, openTournaments] =
    await Promise.all([
      prisma.tournament.findMany({
        where: {
          ownerId: userId,
        },
        orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
        take: TOURNAMENT_LIMITS.recentTournamentCards,
        select: tournamentCardSelect,
      }),
      prisma.tournament.findMany({
        where: {
          ownerId: {
            not: userId,
          },
          OR: [
            {
              teams: {
                some: {
                  captainUserId: userId,
                },
              },
            },
            {
              teams: {
                some: {
                  members: {
                    some: {
                      userId,
                    },
                  },
                },
              },
            },
          ],
        },
        orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
        take: TOURNAMENT_LIMITS.recentTournamentCards,
        select: tournamentCardSelect,
      }),
      prisma.tournament.findMany({
        where: {
          status: TournamentStatus.REGISTRATION_OPEN,
          ownerId: {
            not: userId,
          },
          NOT: {
            OR: [
              {
                teams: {
                  some: {
                    captainUserId: userId,
                  },
                },
              },
              {
                teams: {
                  some: {
                    members: {
                      some: {
                        userId,
                      },
                    },
                  },
                },
              },
            ],
          },
        },
        orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
        take: TOURNAMENT_LIMITS.recentTournamentCards,
        select: tournamentCardSelect,
      }),
    ]);

  return {
    viewerSummary: {
      displayName: viewer.displayName,
      regionLabel: formatRegionLabel(viewer.region),
      isAdmin: viewer.isAdmin,
    },
    stats: {
      organizingCount: organizerTournaments.length,
      participatingCount: participantTournaments.length,
      discoverableCount: openTournaments.length,
    },
    createForm: viewer.isAdmin
      ? {
          initialValues: {
            title: "",
            description: "",
            region: viewer.region,
            scheduledAt: createDefaultTournamentDateInput(),
            size: "8",
            minimumEligibleRank: "",
            maximumEligibleRank: "",
          },
        }
      : null,
    organizerTournaments: organizerTournaments.map((tournament) =>
      buildTournamentCard(tournament, "organizer"),
    ),
    participantTournaments: participantTournaments.map((tournament) =>
      buildTournamentCard(tournament, "participant"),
    ),
    openTournaments: openTournaments.map((tournament) =>
      buildTournamentCard(tournament, "discover"),
    ),
  };
}

export async function getTournamentDetailData(
  userId: string,
  tournamentId: string,
): Promise<TournamentDetailData> {
  const [viewer, tournament, viewerRestriction] = await Promise.all([
    getViewerProfileForTournament(userId),
    prisma.tournament.findUnique({
      where: {
        id: tournamentId,
      },
      select: tournamentDetailSelect,
    }),
    prisma.tournamentParticipationRestriction.findUnique({
      where: {
        userId,
      },
      select: {
        status: true,
        reason: true,
      },
    }),
  ]);

  if (!tournament) {
    throw new TournamentServiceError("Tournament not found.");
  }

  const isOrganizer = tournament.ownerId === userId;
  const canManageTournament = isOrganizer || viewer.isAdmin;
  const viewerEntrant = getViewerEntrant(tournament.teams, userId);
  const isParticipant = Boolean(viewerEntrant);
  const entrantCount = tournament.teams.length;
  const totalMatches = tournament.matches.length;
  const confirmedMatches = tournament.matches.filter(
    (match) => match.status === TournamentMatchStatus.CONFIRMED,
  ).length;
  const reportedMatches = tournament.matches.filter(
    (match) => match.status === TournamentMatchStatus.REPORTED,
  ).length;
  const registrationState =
    viewerRestriction != null
      ? {
          canRegister: false,
          title:
            viewerRestriction.status === TournamentModerationStatus.BANNED
              ? "Tournament registration blocked"
              : "Tournament participation restricted",
          description:
            viewerRestriction.status === TournamentModerationStatus.BANNED
              ? `You are currently banned from future tournament participation. Reason: ${viewerRestriction.reason}`
              : `You were disqualified from future tournament participation. Reason: ${viewerRestriction.reason}`,
        }
      : tournament.status !== TournamentStatus.REGISTRATION_OPEN
        ? {
            canRegister: false,
            title: "Registration closed",
            description: "This tournament is not accepting new registrations right now.",
          }
        : entrantCount >= tournament.size
          ? {
              canRegister: false,
              title: "Bracket full",
              description: "All tournament slots are taken for this event.",
            }
          : viewerEntrant
            ? {
                canRegister: false,
                title: "Already registered",
                description: `You already hold the entrant slot ${viewerEntrant.name} in this tournament.`,
              }
            : {
                canRegister: true,
                title: null,
                description: getTournamentRankEligibilityHelper({
                  minimumEligibleRank: tournament.minimumEligibleRank,
                  maximumEligibleRank: tournament.maximumEligibleRank,
                }),
              };

  return {
    summary: {
      id: tournament.id,
      title: tournament.title,
      description: tournament.description,
      status: tournament.status,
      statusLabel: formatTournamentStatusLabel(tournament.status),
      regionLabel: formatRegionLabel(tournament.region),
      scheduledAtLabel: formatDateTimeLabel(tournament.scheduledAt),
      sizeLabel: formatTournamentSizeLabel(tournament.size),
      rankEligibilityLabel: getTournamentRankEligibilityLabel({
        minimumEligibleRank: tournament.minimumEligibleRank,
        maximumEligibleRank: tournament.maximumEligibleRank,
      }),
      rankEligibilityHelper: getTournamentRankEligibilityHelper({
        minimumEligibleRank: tournament.minimumEligibleRank,
        maximumEligibleRank: tournament.maximumEligibleRank,
      }),
      ownerDisplayName: getOwnerDisplayName(tournament.owner),
      entrantCount,
      openSlots: Math.max(tournament.size - entrantCount, 0),
      confirmedMatches,
      reportedMatches,
      totalMatches,
      remainingMatches: Math.max(totalMatches - confirmedMatches, 0),
      registrationState,
      canGenerateBracket:
        canManageTournament &&
        tournament.status === TournamentStatus.REGISTRATION_OPEN &&
        entrantCount >= TOURNAMENT_LIMITS.minEntrantsToGenerateBracket &&
        totalMatches === 0,
      isOrganizer,
      isAdmin: viewer.isAdmin,
      canManageTournament,
      isParticipant,
      bracketReady: totalMatches > 0,
    },
    viewer: {
      entrantName: viewerEntrant?.name ?? null,
      displayName: viewer.displayName,
    },
    restriction: {
      statusLabel: viewerRestriction
        ? formatTournamentModerationStatusLabel(viewerRestriction.status)
        : null,
      reason: viewerRestriction?.reason ?? null,
    },
    registrationForm: {
      initialValues: {
        tournamentId: tournament.id,
        entryKind: "SOLO",
        inGameName: viewer.displayName,
        currentRank: viewer.rankBand,
        peakRank: viewer.rankBand,
        teamName: "",
        rosterInput: "",
      },
    },
    entrants: buildEntrantViews(tournament.teams, userId, canManageTournament),
    rounds: buildRoundViews({
      matches: tournament.matches,
      teams: tournament.teams,
      viewerId: userId,
      isTournamentParticipant: isParticipant,
      canManageTournament,
      now: new Date(),
    }),
  };
}

export async function createTournamentForUser(
  userId: string,
  input: CreateTournamentInput,
) {
  const viewer = await getViewerProfileForTournament(userId);

  if (!viewer.isAdmin) {
    throw new TournamentServiceError(
      "Only admins can create and publish tournaments.",
    );
  }

  return prisma.tournament.create({
    data: {
      ownerId: userId,
      title: input.title,
      region: input.region,
      scheduledAt: input.scheduledAt,
      size: input.size,
      minimumEligibleRank: input.minimumEligibleRank ?? null,
      maximumEligibleRank: input.maximumEligibleRank ?? null,
      status: TournamentStatus.REGISTRATION_OPEN,
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
    },
    select: {
      id: true,
      title: true,
    },
  });
}

export async function registerTournamentEntrant(
  userId: string,
  input: RegisterTournamentEntryInput,
) {
  await getViewerProfileForTournament(userId);

  return prisma.$transaction(async (transaction) => {
    const [tournament, activeRestriction] = await Promise.all([
      transaction.tournament.findUnique({
        where: {
          id: input.tournamentId,
        },
        select: {
          id: true,
          status: true,
          size: true,
          minimumEligibleRank: true,
          maximumEligibleRank: true,
          teams: {
            select: {
              id: true,
              name: true,
              captainUserId: true,
              members: {
                select: {
                  userId: true,
                },
              },
            },
          },
        },
      }),
      transaction.tournamentParticipationRestriction.findUnique({
        where: {
          userId,
        },
        select: {
          status: true,
          reason: true,
        },
      }),
    ]);

    if (!tournament) {
      throw new TournamentServiceError("Tournament not found.");
    }

    if (activeRestriction) {
      throw new TournamentServiceError(
        activeRestriction.status === TournamentModerationStatus.BANNED
          ? `Tournament registration is blocked. Ban reason: ${activeRestriction.reason}`
          : `Tournament registration is blocked after a disqualification. Reason: ${activeRestriction.reason}`,
      );
    }

    if (tournament.status !== TournamentStatus.REGISTRATION_OPEN) {
      throw new TournamentServiceError(
        "Registration is closed for this tournament.",
      );
    }

    if (tournament.teams.length >= tournament.size) {
      throw new TournamentServiceError("This tournament is already full.");
    }

    if (tournament.teams.some((team) => isViewerOnTournamentTeam(userId, team))) {
      throw new TournamentServiceError(
        "You already have an active registration in this tournament.",
      );
    }

    if (
      !isTournamentRankEligible({
        currentRank: input.currentRank,
        minimumEligibleRank: tournament.minimumEligibleRank,
        maximumEligibleRank: tournament.maximumEligibleRank,
      })
    ) {
      throw new TournamentServiceError(
        `Registration is limited by current rank. ${getTournamentRankEligibilityHelper({
          minimumEligibleRank: tournament.minimumEligibleRank,
          maximumEligibleRank: tournament.maximumEligibleRank,
        })}`,
      );
    }

    const existingNames = getNormalizedExistingTeamNames(tournament.teams);
    const additionalRosterMembers = getAdditionalRosterMembers(
      input.inGameName,
      input.rosterNames,
    );
    let entryName = "";

    if (input.entryKind === "TEAM") {
      const normalizedTeamName = input.teamName?.trim().toLowerCase();

      if (!normalizedTeamName) {
        throw new TournamentServiceError("Team registration requires a team name.");
      }

      if (existingNames.has(normalizedTeamName)) {
        throw new TournamentServiceError(
          "Another entrant already uses this team name.",
        );
      }

      if (
        additionalRosterMembers.length <
        TOURNAMENT_LIMITS.minAdditionalRosterMembersForTeamEntry
      ) {
        throw new TournamentServiceError(
          "Add at least one teammate name for a team registration.",
        );
      }

      entryName = input.teamName!.trim();
    } else {
      entryName = buildSoloEntrantName(input.inGameName, existingNames);
    }

    return transaction.tournamentTeam.create({
      data: {
        tournamentId: tournament.id,
        name: entryName,
        entryType: input.entryKind,
        captainUserId: userId,
        registrationInGameName: input.inGameName,
        registrationCurrentRank: input.currentRank,
        registrationPeakRank: input.peakRank,
        members: {
          create: [
            {
              userId,
              displayName: input.inGameName,
            },
            ...additionalRosterMembers.map((displayName) => ({
              displayName,
            })),
          ],
        },
      },
      select: {
        id: true,
        name: true,
        entryType: true,
      },
    });
  });
}

export async function generateTournamentBracketForOwner(
  userId: string,
  tournamentId: string,
) {
  const viewer = await getViewerProfileForTournament(userId);

  return prisma.$transaction(async (transaction) => {
    const tournament = await transaction.tournament.findUnique({
      where: {
        id: tournamentId,
      },
      select: {
        id: true,
        ownerId: true,
        scheduledAt: true,
        status: true,
        size: true,
        _count: {
          select: {
            matches: true,
          },
        },
        teams: {
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!tournament) {
      throw new TournamentServiceError("Tournament not found.");
    }

    if (tournament.ownerId !== userId && !viewer.isAdmin) {
      throw new TournamentServiceError(
        "Only admins assigned to the tournament can generate the bracket.",
      );
    }

    if (tournament.status !== TournamentStatus.REGISTRATION_OPEN) {
      throw new TournamentServiceError(
        "This tournament is no longer in registration mode.",
      );
    }

    if (tournament._count.matches > 0) {
      throw new TournamentServiceError("The bracket has already been generated.");
    }

    if (
      tournament.teams.length <
      TOURNAMENT_LIMITS.minEntrantsToGenerateBracket
    ) {
      throw new TournamentServiceError(
        "At least two entrants are required before generating a bracket.",
      );
    }

    const seededEntrants = tournament.teams.map((team, index) => ({
      ...team,
      seed: index + 1,
    }));
    const bracket = buildSingleEliminationBracket({
      configuredSize: tournament.size,
      entrants: seededEntrants,
    });

    await Promise.all(
      seededEntrants.map((entrant) =>
        transaction.tournamentTeam.update({
          where: {
            id: entrant.id,
          },
          data: {
            seed: entrant.seed,
          },
        }),
      ),
    );

    await transaction.tournamentMatch.createMany({
      data: bracket.matches.map((match) => ({
        tournamentId: tournament.id,
        roundNumber: match.roundNumber,
        matchNumber: match.matchNumber,
        bestOf: 1,
        scheduledAt: getTournamentMatchScheduledAt(
          tournament.scheduledAt,
          match.roundNumber,
        ),
        status: match.status,
        teamAId: match.teamAId,
        teamBId: match.teamBId,
        winnerTeamId: match.winnerTeamId,
        teamAScore: match.teamAScore,
        teamBScore: match.teamBScore,
        reportedByUserId: match.reportedByUserId,
        reportNote: match.reportNote,
        reportedAt: match.reportedAt,
      })),
    });

    await transaction.tournament.update({
      where: {
        id: tournament.id,
      },
      data: {
        status: TournamentStatus.IN_PROGRESS,
      },
    });

    return {
      bracketSize: bracket.bracketSize,
      totalRounds: bracket.totalRounds,
      createdMatchCount: bracket.matches.length,
    };
  });
}

export async function reportTournamentMatchOutcome(
  userId: string,
  input: TournamentMatchOutcomeInput,
) {
  return prisma.$transaction(async (transaction) => {
    const match = await transaction.tournamentMatch.findUnique({
      where: {
        id: input.matchId,
      },
      select: {
        id: true,
        tournamentId: true,
        status: true,
        teamAId: true,
        teamBId: true,
        reportedByUserId: true,
        tournament: {
          select: {
            ownerId: true,
            status: true,
          },
        },
        teamA: {
          select: {
            captainUserId: true,
            members: {
              select: {
                userId: true,
              },
            },
          },
        },
        teamB: {
          select: {
            captainUserId: true,
            members: {
              select: {
                userId: true,
              },
            },
          },
        },
      },
    });

    if (!match || match.tournamentId !== input.tournamentId) {
      throw new TournamentServiceError("Match not found.");
    }

    if (match.tournament.status === TournamentStatus.CANCELLED) {
      throw new TournamentServiceError(
        "Cancelled tournaments do not accept match reports.",
      );
    }

    if (!match.teamAId || !match.teamBId) {
      throw new TournamentServiceError(
        "This match does not have two assigned entrants yet.",
      );
    }

    if (match.status === TournamentMatchStatus.CONFIRMED) {
      throw new TournamentServiceError(
        "This result is already confirmed. Use the organizer correction flow instead.",
      );
    }

    const viewerCanReport =
      match.tournament.ownerId === userId ||
      isViewerOnTournamentTeam(userId, match.teamA) ||
      isViewerOnTournamentTeam(userId, match.teamB);

    if (!viewerCanReport) {
      throw new TournamentServiceError(
        "Only the organizer or an assigned entrant can report this match.",
      );
    }

    validateReportedScores({
      winnerTeamId: input.winnerTeamId,
      teamAId: match.teamAId,
      teamBId: match.teamBId,
      teamAScore: input.teamAScore,
      teamBScore: input.teamBScore,
    });

    return transaction.tournamentMatch.update({
      where: {
        id: match.id,
      },
      data: {
        status: TournamentMatchStatus.REPORTED,
        winnerTeamId: input.winnerTeamId,
        teamAScore: input.teamAScore ?? null,
        teamBScore: input.teamBScore ?? null,
        reportedByUserId: match.reportedByUserId ?? userId,
        reportNote: input.reportNote ?? null,
        reportedAt: new Date(),
      },
      select: {
        id: true,
        status: true,
      },
    });
  });
}

export async function reviewTournamentMatchOutcome(
  userId: string,
  input: TournamentMatchOutcomeInput,
) {
  const viewer = await getViewerProfileForTournament(userId);

  return prisma.$transaction(async (transaction) => {
    const tournament = await transaction.tournament.findUnique({
      where: {
        id: input.tournamentId,
      },
      select: tournamentDetailSelect,
    });

    if (!tournament) {
      throw new TournamentServiceError("Tournament not found.");
    }

    if (tournament.ownerId !== userId && !viewer.isAdmin) {
      throw new TournamentServiceError(
        "Only admins assigned to the tournament can confirm or correct results.",
      );
    }

    if (tournament.status === TournamentStatus.CANCELLED) {
      throw new TournamentServiceError(
        "Cancelled tournaments cannot be updated.",
      );
    }

    const targetMatch = tournament.matches.find((match) => match.id === input.matchId);

    if (!targetMatch) {
      throw new TournamentServiceError("Match not found.");
    }

    if (!targetMatch.teamAId || !targetMatch.teamBId) {
      throw new TournamentServiceError(
        "This match does not have two assigned entrants yet.",
      );
    }

    validateReportedScores({
      winnerTeamId: input.winnerTeamId,
      teamAId: targetMatch.teamAId,
      teamBId: targetMatch.teamBId,
      teamAScore: input.teamAScore,
      teamBScore: input.teamBScore,
    });

    const nextMatches = buildPersistedBracketMatches(tournament.matches).map((match) =>
      match.id === targetMatch.id
        ? buildUpdatedMatchRecord(
            targetMatch,
            input,
            userId,
            TournamentMatchStatus.CONFIRMED,
          )
        : match,
    );
    const reconciledMatches = reconcileSingleEliminationBracket(nextMatches);
    const existingMatchesById = new Map(
      tournament.matches.map((match) => [match.id, match]),
    );

    await Promise.all(
      reconciledMatches.map((match) =>
        {
          const currentMatch = existingMatchesById.get(match.id);
          const participantsChanged =
            currentMatch?.teamAId !== match.teamAId ||
            currentMatch?.teamBId !== match.teamBId;

          return transaction.tournamentMatch.update({
            where: {
              id: match.id,
            },
            data: {
              teamAId: match.teamAId,
              teamBId: match.teamBId,
              status: match.status,
              winnerTeamId: match.winnerTeamId,
              teamAScore: match.teamAScore,
              teamBScore: match.teamBScore,
              reportedByUserId: match.reportedByUserId,
              reportNote: match.reportNote,
              reportedAt: match.reportedAt,
              ...(participantsChanged
                ? {
                    partyCode: null,
                    partyCodeUpdatedAt: null,
                  }
                : {}),
            },
          });
        },
      ),
    );

    const nextTournamentStatus =
      getFinalMatchStatus(reconciledMatches) === TournamentMatchStatus.CONFIRMED
        ? TournamentStatus.COMPLETED
        : TournamentStatus.IN_PROGRESS;

    await transaction.tournament.update({
      where: {
        id: tournament.id,
      },
      data: {
        status: nextTournamentStatus,
      },
    });

    return {
      tournamentStatus: nextTournamentStatus,
      confirmedMatches: reconciledMatches.filter(
        (match) => match.status === TournamentMatchStatus.CONFIRMED,
      ).length,
    };
  });
}

export async function updateTournamentMatchPartyCode(
  userId: string,
  input: TournamentMatchPartyCodeInput,
) {
  const viewer = await getViewerProfileForTournament(userId);

  return prisma.$transaction(async (transaction) => {
    const match = await transaction.tournamentMatch.findUnique({
      where: {
        id: input.matchId,
      },
      select: {
        id: true,
        tournamentId: true,
        scheduledAt: true,
        teamAId: true,
        teamBId: true,
        tournament: {
          select: {
            ownerId: true,
          },
        },
      },
    });

    if (!match || match.tournamentId !== input.tournamentId) {
      throw new TournamentServiceError("Match not found.");
    }

    if (match.tournament.ownerId !== userId && !viewer.isAdmin) {
      throw new TournamentServiceError(
        "Only admins assigned to the tournament can manage party codes.",
      );
    }

    if (!match.teamAId || !match.teamBId) {
      throw new TournamentServiceError(
        "Party codes unlock only after both entrants are assigned to the match.",
      );
    }

    if (!match.scheduledAt || match.scheduledAt > new Date()) {
      throw new TournamentServiceError(
        "Party codes can only be posted once the match reaches its scheduled start time.",
      );
    }

    return transaction.tournamentMatch.update({
      where: {
        id: match.id,
      },
      data: {
        partyCode: input.partyCode ?? null,
        partyCodeUpdatedAt: new Date(),
      },
      select: {
        id: true,
        partyCode: true,
      },
    });
  });
}

export async function updateTournamentParticipantModerationStatus(
  userId: string,
  input: TournamentParticipantModerationInput,
) {
  const viewer = await getViewerProfileForTournament(userId);

  if (!viewer.isAdmin) {
    throw new TournamentServiceError(
      "Only admins can disqualify or ban tournament participants.",
    );
  }

  return prisma.$transaction(async (transaction) => {
    const tournament = await transaction.tournament.findUnique({
      where: {
        id: input.tournamentId,
      },
      select: {
        id: true,
      },
    });

    if (!tournament) {
      throw new TournamentServiceError("Tournament not found.");
    }

    const entrant = await transaction.tournamentTeam.findUnique({
      where: {
        id: input.entrantId,
      },
      select: {
        id: true,
        tournamentId: true,
        captainUserId: true,
      },
    });

    if (!entrant || entrant.tournamentId !== input.tournamentId) {
      throw new TournamentServiceError("Entrant not found.");
    }

    if (!entrant.captainUserId || entrant.captainUserId !== input.subjectUserId) {
      throw new TournamentServiceError(
        "Only registered users with linked entrant ownership can be moderated in this MVP flow.",
      );
    }

    await transaction.tournamentTeam.update({
      where: {
        id: entrant.id,
      },
      data: {
        moderationStatus: input.status,
        moderationReason: input.reason,
        moderatedByUserId: userId,
        moderatedAt: new Date(),
      },
    });

    await transaction.tournamentParticipationRestriction.upsert({
      where: {
        userId: input.subjectUserId,
      },
      update: {
        status: input.status,
        reason: input.reason,
        sourceTournamentId: input.tournamentId,
        createdByUserId: userId,
      },
      create: {
        userId: input.subjectUserId,
        status: input.status,
        reason: input.reason,
        sourceTournamentId: input.tournamentId,
        createdByUserId: userId,
      },
    });

    return {
      entrantId: entrant.id,
      status: input.status,
    };
  });
}
