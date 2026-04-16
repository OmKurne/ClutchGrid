import { TournamentMatchStatus } from "@prisma/client";

import { TOURNAMENT_LIMITS } from "./constants";

export interface TournamentBracketEntrant {
  id: string;
  name: string;
  seed: number;
}

export interface GeneratedTournamentBracketMatch {
  roundNumber: number;
  matchNumber: number;
  teamAId: string | null;
  teamBId: string | null;
  status: TournamentMatchStatus;
  winnerTeamId: string | null;
  teamAScore: number | null;
  teamBScore: number | null;
  reportedByUserId: string | null;
  reportNote: string | null;
  reportedAt: Date | null;
}

export interface PersistedTournamentBracketMatch
  extends GeneratedTournamentBracketMatch {
  id: string;
}

export interface SingleEliminationBracket {
  bracketSize: number;
  totalRounds: number;
  matches: GeneratedTournamentBracketMatch[];
}

function isPowerOfTwo(value: number) {
  return value > 0 && (value & (value - 1)) === 0;
}

function getNextPowerOfTwo(value: number) {
  return 2 ** Math.ceil(Math.log2(value));
}

function buildSeedOrder(size: number): number[] {
  if (size === 1) {
    return [1];
  }

  const previousRound = buildSeedOrder(size / 2);

  return previousRound.flatMap((seed) => [seed, size + 1 - seed]);
}

function createEmptyScheduledMatch(input: {
  roundNumber: number;
  matchNumber: number;
  teamAId: string | null;
  teamBId: string | null;
}): GeneratedTournamentBracketMatch {
  return {
    roundNumber: input.roundNumber,
    matchNumber: input.matchNumber,
    teamAId: input.teamAId,
    teamBId: input.teamBId,
    status: TournamentMatchStatus.SCHEDULED,
    winnerTeamId: null,
    teamAScore: null,
    teamBScore: null,
    reportedByUserId: null,
    reportNote: null,
    reportedAt: null,
  };
}

function createAutoAdvancedMatch(input: {
  roundNumber: number;
  matchNumber: number;
  teamAId: string | null;
  teamBId: string | null;
  winnerTeamId: string;
}): GeneratedTournamentBracketMatch {
  return {
    roundNumber: input.roundNumber,
    matchNumber: input.matchNumber,
    teamAId: input.teamAId,
    teamBId: input.teamBId,
    status: TournamentMatchStatus.CONFIRMED,
    winnerTeamId: input.winnerTeamId,
    teamAScore: null,
    teamBScore: null,
    reportedByUserId: null,
    reportNote: "Auto-advanced due to bye.",
    reportedAt: null,
  };
}

function buildMatchKey(roundNumber: number, matchNumber: number) {
  return `${roundNumber}:${matchNumber}`;
}

function clearMatchProgress(
  match: PersistedTournamentBracketMatch,
  teamAId: string | null,
  teamBId: string | null,
): PersistedTournamentBracketMatch {
  return {
    ...match,
    teamAId,
    teamBId,
    status: TournamentMatchStatus.SCHEDULED,
    winnerTeamId: null,
    teamAScore: null,
    teamBScore: null,
    reportedByUserId: null,
    reportNote: null,
    reportedAt: null,
  };
}

export function getEffectiveBracketSize(
  entrantCount: number,
  configuredSize: number,
) {
  if (entrantCount < TOURNAMENT_LIMITS.minEntrantsToGenerateBracket) {
    throw new Error("At least two entrants are required to generate a bracket.");
  }

  if (!isPowerOfTwo(configuredSize)) {
    throw new Error("Tournament size must be a power of two.");
  }

  if (entrantCount > configuredSize) {
    throw new Error("Entrant count exceeds the configured tournament size.");
  }

  return getNextPowerOfTwo(entrantCount);
}

export function buildSingleEliminationBracket(input: {
  entrants: TournamentBracketEntrant[];
  configuredSize: number;
}) : SingleEliminationBracket {
  const entrants = [...input.entrants].sort((left, right) => left.seed - right.seed);
  const bracketSize = getEffectiveBracketSize(
    entrants.length,
    input.configuredSize,
  );
  const totalRounds = Math.log2(bracketSize);
  const seedOrder = buildSeedOrder(bracketSize);
  const entrantBySeed = new Map(
    entrants.map((entrant) => [entrant.seed, entrant] as const),
  );
  const seededSlots = seedOrder.map((seed) => entrantBySeed.get(seed) ?? null);
  const matches: GeneratedTournamentBracketMatch[] = [];
  let currentRoundWinnerIds: Array<string | null> = [];

  for (let slotIndex = 0; slotIndex < seededSlots.length; slotIndex += 2) {
    const teamA = seededSlots[slotIndex];
    const teamB = seededSlots[slotIndex + 1];
    const roundNumber = 1;
    const matchNumber = slotIndex / 2 + 1;

    if (teamA && !teamB) {
      matches.push(
        createAutoAdvancedMatch({
          roundNumber,
          matchNumber,
          teamAId: teamA.id,
          teamBId: null,
          winnerTeamId: teamA.id,
        }),
      );
      currentRoundWinnerIds.push(teamA.id);
      continue;
    }

    if (!teamA && teamB) {
      matches.push(
        createAutoAdvancedMatch({
          roundNumber,
          matchNumber,
          teamAId: null,
          teamBId: teamB.id,
          winnerTeamId: teamB.id,
        }),
      );
      currentRoundWinnerIds.push(teamB.id);
      continue;
    }

    matches.push(
      createEmptyScheduledMatch({
        roundNumber,
        matchNumber,
        teamAId: teamA?.id ?? null,
        teamBId: teamB?.id ?? null,
      }),
    );
    currentRoundWinnerIds.push(null);
  }

  for (let roundNumber = 2; roundNumber <= totalRounds; roundNumber += 1) {
    const nextRoundWinnerIds: Array<string | null> = [];

    for (
      let winnerIndex = 0;
      winnerIndex < currentRoundWinnerIds.length;
      winnerIndex += 2
    ) {
      const teamAId = currentRoundWinnerIds[winnerIndex] ?? null;
      const teamBId = currentRoundWinnerIds[winnerIndex + 1] ?? null;
      const matchNumber = winnerIndex / 2 + 1;

      matches.push(
        createEmptyScheduledMatch({
          roundNumber,
          matchNumber,
          teamAId,
          teamBId,
        }),
      );
      nextRoundWinnerIds.push(null);
    }

    currentRoundWinnerIds = nextRoundWinnerIds;
  }

  return {
    bracketSize,
    totalRounds,
    matches,
  };
}

export function reconcileSingleEliminationBracket(
  matches: PersistedTournamentBracketMatch[],
) {
  const sortedMatches = [...matches].sort((left, right) => {
    if (left.roundNumber !== right.roundNumber) {
      return left.roundNumber - right.roundNumber;
    }

    return left.matchNumber - right.matchNumber;
  });
  const matchMap = new Map(
    sortedMatches.map((match) => [
      buildMatchKey(match.roundNumber, match.matchNumber),
      { ...match },
    ]),
  );
  const totalRounds =
    sortedMatches.reduce(
      (highestRound, match) => Math.max(highestRound, match.roundNumber),
      1,
    ) ?? 1;

  for (let roundNumber = 2; roundNumber <= totalRounds; roundNumber += 1) {
    const matchesThisRound = sortedMatches.filter(
      (match) => match.roundNumber === roundNumber,
    );

    for (const match of matchesThisRound) {
      const previousMatchA = matchMap.get(
        buildMatchKey(roundNumber - 1, match.matchNumber * 2 - 1),
      );
      const previousMatchB = matchMap.get(
        buildMatchKey(roundNumber - 1, match.matchNumber * 2),
      );

      const expectedTeamAId =
        previousMatchA?.status === TournamentMatchStatus.CONFIRMED
          ? previousMatchA.winnerTeamId
          : null;
      const expectedTeamBId =
        previousMatchB?.status === TournamentMatchStatus.CONFIRMED
          ? previousMatchB.winnerTeamId
          : null;
      const currentMatch = matchMap.get(buildMatchKey(roundNumber, match.matchNumber));

      if (!currentMatch) {
        continue;
      }

      const participantsChanged =
        currentMatch.teamAId !== expectedTeamAId ||
        currentMatch.teamBId !== expectedTeamBId;
      const winnerIsInvalid =
        currentMatch.winnerTeamId != null &&
        currentMatch.winnerTeamId !== expectedTeamAId &&
        currentMatch.winnerTeamId !== expectedTeamBId;

      if (participantsChanged || winnerIsInvalid) {
        matchMap.set(
          buildMatchKey(roundNumber, match.matchNumber),
          clearMatchProgress(currentMatch, expectedTeamAId, expectedTeamBId),
        );
      }
    }
  }

  return sortedMatches.map((match) =>
    matchMap.get(buildMatchKey(match.roundNumber, match.matchNumber)) ?? match,
  );
}
