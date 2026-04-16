import { TournamentMatchStatus } from "@prisma/client";

import {
  buildSingleEliminationBracket,
  reconcileSingleEliminationBracket,
} from "@/features/tournaments/domain/bracket";

describe("single-elimination bracket logic", () => {
  it("builds a seeded bracket and auto-advances byes for a partial field", () => {
    const bracket = buildSingleEliminationBracket({
      configuredSize: 8,
      entrants: [
        { id: "team-1", name: "Seed 1", seed: 1 },
        { id: "team-2", name: "Seed 2", seed: 2 },
        { id: "team-3", name: "Seed 3", seed: 3 },
        { id: "team-4", name: "Seed 4", seed: 4 },
        { id: "team-5", name: "Seed 5", seed: 5 },
      ],
    });

    expect(bracket.bracketSize).toBe(8);
    expect(bracket.totalRounds).toBe(3);
    expect(bracket.matches[0]).toEqual(
      expect.objectContaining({
        roundNumber: 1,
        matchNumber: 1,
        teamAId: "team-1",
        teamBId: null,
        status: TournamentMatchStatus.CONFIRMED,
        winnerTeamId: "team-1",
      }),
    );
    expect(bracket.matches[2]).toEqual(
      expect.objectContaining({
        roundNumber: 1,
        matchNumber: 3,
        teamAId: "team-2",
        teamBId: null,
        status: TournamentMatchStatus.CONFIRMED,
        winnerTeamId: "team-2",
      }),
    );
    expect(bracket.matches[4]).toEqual(
      expect.objectContaining({
        roundNumber: 2,
        matchNumber: 1,
        teamAId: "team-1",
        teamBId: null,
        status: TournamentMatchStatus.SCHEDULED,
      }),
    );
  });

  it("clears downstream results when an earlier confirmed winner changes", () => {
    const reconciledMatches = reconcileSingleEliminationBracket([
      {
        id: "semi-1",
        roundNumber: 1,
        matchNumber: 1,
        teamAId: "team-1",
        teamBId: "team-4",
        status: TournamentMatchStatus.CONFIRMED,
        winnerTeamId: "team-4",
        teamAScore: 8,
        teamBScore: 13,
        reportedByUserId: "user-1",
        reportNote: "Corrected result",
        reportedAt: new Date("2026-04-01T10:00:00.000Z"),
      },
      {
        id: "semi-2",
        roundNumber: 1,
        matchNumber: 2,
        teamAId: "team-2",
        teamBId: "team-3",
        status: TournamentMatchStatus.CONFIRMED,
        winnerTeamId: "team-2",
        teamAScore: 13,
        teamBScore: 7,
        reportedByUserId: "user-2",
        reportNote: null,
        reportedAt: new Date("2026-04-01T10:05:00.000Z"),
      },
      {
        id: "final",
        roundNumber: 2,
        matchNumber: 1,
        teamAId: "team-1",
        teamBId: "team-2",
        status: TournamentMatchStatus.CONFIRMED,
        winnerTeamId: "team-2",
        teamAScore: 9,
        teamBScore: 13,
        reportedByUserId: "owner-user",
        reportNote: "Final confirmed",
        reportedAt: new Date("2026-04-01T11:00:00.000Z"),
      },
    ]);

    expect(reconciledMatches[2]).toEqual(
      expect.objectContaining({
        id: "final",
        teamAId: "team-4",
        teamBId: "team-2",
        status: TournamentMatchStatus.SCHEDULED,
        winnerTeamId: null,
        teamAScore: null,
        teamBScore: null,
        reportedByUserId: null,
        reportNote: null,
      }),
    );
  });
});
