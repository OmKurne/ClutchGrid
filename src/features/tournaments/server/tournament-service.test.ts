import {
  RankBand,
  Region,
  TournamentMatchStatus,
  TournamentModerationStatus,
  TournamentStatus,
  UserRole,
} from "@prisma/client";

const {
  userFindUniqueMock,
  tournamentFindUniqueMock,
  tournamentCreateMock,
  tournamentUpdateMock,
  tournamentTeamCreateMock,
  tournamentTeamFindUniqueMock,
  tournamentTeamUpdateMock,
  tournamentMatchCreateManyMock,
  tournamentMatchFindUniqueMock,
  tournamentMatchUpdateMock,
  tournamentParticipationRestrictionFindUniqueMock,
  tournamentParticipationRestrictionUpsertMock,
  transactionMock,
} = vi.hoisted(() => ({
  userFindUniqueMock: vi.fn(),
  tournamentFindUniqueMock: vi.fn(),
  tournamentCreateMock: vi.fn(),
  tournamentUpdateMock: vi.fn(),
  tournamentTeamCreateMock: vi.fn(),
  tournamentTeamFindUniqueMock: vi.fn(),
  tournamentTeamUpdateMock: vi.fn(),
  tournamentMatchCreateManyMock: vi.fn(),
  tournamentMatchFindUniqueMock: vi.fn(),
  tournamentMatchUpdateMock: vi.fn(),
  tournamentParticipationRestrictionFindUniqueMock: vi.fn(),
  tournamentParticipationRestrictionUpsertMock: vi.fn(),
  transactionMock: vi.fn(),
}));

vi.mock("@/server/db/client", () => ({
  prisma: {
    user: {
      findUnique: userFindUniqueMock,
    },
    tournament: {
      findUnique: tournamentFindUniqueMock,
      create: tournamentCreateMock,
      update: tournamentUpdateMock,
    },
    tournamentTeam: {
      create: tournamentTeamCreateMock,
      findUnique: tournamentTeamFindUniqueMock,
      update: tournamentTeamUpdateMock,
    },
    tournamentMatch: {
      createMany: tournamentMatchCreateManyMock,
      findUnique: tournamentMatchFindUniqueMock,
      update: tournamentMatchUpdateMock,
    },
    tournamentParticipationRestriction: {
      findUnique: tournamentParticipationRestrictionFindUniqueMock,
      upsert: tournamentParticipationRestrictionUpsertMock,
    },
    $transaction: transactionMock,
  },
}));

import {
  createTournamentForUser,
  generateTournamentBracketForOwner,
  getTournamentDetailData,
  registerTournamentEntrant,
  reviewTournamentMatchOutcome,
  TournamentServiceError,
  updateTournamentMatchPartyCode,
  updateTournamentParticipantModerationStatus,
} from "@/features/tournaments/server/tournament-service";

function createTransactionClient() {
  return {
    tournament: {
      findUnique: tournamentFindUniqueMock,
      update: tournamentUpdateMock,
    },
    tournamentTeam: {
      create: tournamentTeamCreateMock,
      findUnique: tournamentTeamFindUniqueMock,
      update: tournamentTeamUpdateMock,
    },
    tournamentMatch: {
      createMany: tournamentMatchCreateManyMock,
      findUnique: tournamentMatchFindUniqueMock,
      update: tournamentMatchUpdateMock,
    },
    tournamentParticipationRestriction: {
      findUnique: tournamentParticipationRestrictionFindUniqueMock,
      upsert: tournamentParticipationRestrictionUpsertMock,
    },
  };
}

describe("tournament service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks tournament creation for non-admin users", async () => {
    userFindUniqueMock.mockResolvedValue({
      id: "viewer-user",
      email: "viewer@valo.local",
      role: UserRole.USER,
      profile: {
        displayName: "Viewer",
        region: Region.AP,
        rankBand: RankBand.GOLD,
      },
    });

    await expect(
      createTournamentForUser("viewer-user", {
        title: "AP Open Night",
        region: Region.AP,
        scheduledAt: new Date("2026-04-10T13:00:00.000Z"),
        size: 8,
      }),
    ).rejects.toThrowError(
      new TournamentServiceError("Only admins can create and publish tournaments."),
    );
    expect(tournamentCreateMock).not.toHaveBeenCalled();
  });

  it("stores registration details and normalizes team roster input", async () => {
    userFindUniqueMock.mockResolvedValue({
      id: "viewer-user",
      email: "demo@valo.local",
      role: UserRole.USER,
      profile: {
        displayName: "Demo Controller",
        region: Region.AP,
        rankBand: RankBand.GOLD,
      },
    });
    tournamentFindUniqueMock.mockResolvedValue({
      id: "tournament-2",
      status: TournamentStatus.REGISTRATION_OPEN,
      size: 8,
      minimumEligibleRank: RankBand.SILVER,
      maximumEligibleRank: RankBand.PLATINUM,
      teams: [],
    });
    tournamentParticipationRestrictionFindUniqueMock.mockResolvedValue(null);
    tournamentTeamCreateMock.mockImplementation(({ data }) => ({
      id: "team-new",
      name: data.name,
      entryType: data.entryType,
    }));
    transactionMock.mockImplementation(async (callback) =>
      callback(createTransactionClient()),
    );

    await registerTournamentEntrant("viewer-user", {
      tournamentId: "tournament-2",
      entryKind: "TEAM",
      inGameName: "Demo#CTRL",
      currentRank: RankBand.GOLD,
      peakRank: RankBand.PLATINUM,
      teamName: "Utility School",
      rosterInput: "Flash Caller, flash caller, Anchor Lock",
      rosterNames: ["Flash Caller", "flash caller", "Anchor Lock"],
    });

    expect(tournamentTeamCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: "Utility School",
          registrationInGameName: "Demo#CTRL",
          registrationCurrentRank: RankBand.GOLD,
          registrationPeakRank: RankBand.PLATINUM,
          members: {
            create: [
              {
                userId: "viewer-user",
                displayName: "Demo#CTRL",
              },
              {
                displayName: "Flash Caller",
              },
              {
                displayName: "Anchor Lock",
              },
            ],
          },
        }),
      }),
    );
  });

  it("blocks registration when submitted current rank is outside the tournament window", async () => {
    userFindUniqueMock.mockResolvedValue({
      id: "viewer-user",
      email: "demo@valo.local",
      role: UserRole.USER,
      profile: {
        displayName: "Demo Controller",
        region: Region.AP,
        rankBand: RankBand.GOLD,
      },
    });
    tournamentFindUniqueMock.mockResolvedValue({
      id: "tournament-3",
      status: TournamentStatus.REGISTRATION_OPEN,
      size: 8,
      minimumEligibleRank: RankBand.PLATINUM,
      maximumEligibleRank: RankBand.DIAMOND,
      teams: [],
    });
    tournamentParticipationRestrictionFindUniqueMock.mockResolvedValue(null);
    transactionMock.mockImplementation(async (callback) =>
      callback(createTransactionClient()),
    );

    await expect(
      registerTournamentEntrant("viewer-user", {
        tournamentId: "tournament-3",
        entryKind: "SOLO",
        inGameName: "Demo#CTRL",
        currentRank: RankBand.GOLD,
        peakRank: RankBand.PLATINUM,
        teamName: undefined,
        rosterInput: undefined,
        rosterNames: [],
      }),
    ).rejects.toThrowError(
      new TournamentServiceError(
        "Registration is limited by current rank. Eligible current rank: Platinum to Diamond.",
      ),
    );
  });

  it("blocks registration for a banned participant", async () => {
    userFindUniqueMock.mockResolvedValue({
      id: "viewer-user",
      email: "demo@valo.local",
      role: UserRole.USER,
      profile: {
        displayName: "Demo Controller",
        region: Region.AP,
        rankBand: RankBand.GOLD,
      },
    });
    tournamentFindUniqueMock.mockResolvedValue({
      id: "tournament-4",
      status: TournamentStatus.REGISTRATION_OPEN,
      size: 8,
      minimumEligibleRank: null,
      maximumEligibleRank: null,
      teams: [],
    });
    tournamentParticipationRestrictionFindUniqueMock.mockResolvedValue({
      status: TournamentModerationStatus.BANNED,
      reason: "Fraudulent rank claim in review.",
    });
    transactionMock.mockImplementation(async (callback) =>
      callback(createTransactionClient()),
    );

    await expect(
      registerTournamentEntrant("viewer-user", {
        tournamentId: "tournament-4",
        entryKind: "SOLO",
        inGameName: "Demo#CTRL",
        currentRank: RankBand.GOLD,
        peakRank: RankBand.PLATINUM,
        teamName: undefined,
        rosterInput: undefined,
        rosterNames: [],
      }),
    ).rejects.toThrowError(
      new TournamentServiceError(
        "Tournament registration is blocked. Ban reason: Fraudulent rank claim in review.",
      ),
    );
  });

  it("generates a seeded single-elimination bracket with scheduled match times", async () => {
    userFindUniqueMock.mockResolvedValue({
      id: "owner-user",
      email: "admin@valo.local",
      role: UserRole.ADMIN,
      profile: {
        displayName: "Admin",
        region: Region.AP,
        rankBand: RankBand.PLATINUM,
      },
    });
    tournamentFindUniqueMock.mockResolvedValue({
      id: "tournament-1",
      ownerId: "owner-user",
      scheduledAt: new Date("2026-04-07T13:00:00.000Z"),
      status: TournamentStatus.REGISTRATION_OPEN,
      size: 4,
      _count: {
        matches: 0,
      },
      teams: [
        { id: "team-1", name: "Anchor Sentinel" },
        { id: "team-2", name: "Demo Controller" },
        { id: "team-3", name: "Utility School" },
      ],
    });
    tournamentTeamUpdateMock.mockResolvedValue({});
    tournamentMatchCreateManyMock.mockResolvedValue({ count: 3 });
    tournamentUpdateMock.mockResolvedValue({});
    transactionMock.mockImplementation(async (callback) =>
      callback(createTransactionClient()),
    );

    const result = await generateTournamentBracketForOwner(
      "owner-user",
      "tournament-1",
    );

    expect(result).toEqual({
      bracketSize: 4,
      totalRounds: 2,
      createdMatchCount: 3,
    });
    expect(tournamentMatchCreateManyMock).toHaveBeenCalledWith({
      data: expect.arrayContaining([
        expect.objectContaining({
          tournamentId: "tournament-1",
          roundNumber: 1,
          matchNumber: 1,
          scheduledAt: new Date("2026-04-07T13:00:00.000Z"),
        }),
        expect.objectContaining({
          tournamentId: "tournament-1",
          roundNumber: 2,
          matchNumber: 1,
          scheduledAt: new Date("2026-04-07T14:00:00.000Z"),
        }),
      ]),
    });
  });

  it("shows party codes only to tournament participants after match start", async () => {
    const startedAt = new Date(Date.now() - 5 * 60 * 1000);

    userFindUniqueMock.mockResolvedValue({
      id: "viewer-user",
      email: "viewer@valo.local",
      role: UserRole.USER,
      profile: {
        displayName: "Viewer",
        region: Region.AP,
        rankBand: RankBand.GOLD,
      },
    });
    tournamentParticipationRestrictionFindUniqueMock.mockResolvedValue(null);
    tournamentFindUniqueMock.mockResolvedValue({
      id: "tournament-detail",
      title: "Weekend Cup",
      description: null,
      region: Region.AP,
      scheduledAt: startedAt,
      size: 4,
      minimumEligibleRank: RankBand.GOLD,
      maximumEligibleRank: RankBand.PLATINUM,
      status: TournamentStatus.IN_PROGRESS,
      ownerId: "owner-user",
      owner: {
        email: "owner@valo.local",
        profile: {
          displayName: "Organizer",
        },
      },
      teams: [
        {
          id: "team-1",
          name: "Viewer Slot",
          entryType: "SOLO",
          seed: 1,
          captainUserId: "viewer-user",
          registrationInGameName: "Viewer#AP",
          registrationCurrentRank: RankBand.GOLD,
          registrationPeakRank: RankBand.PLATINUM,
          moderationStatus: null,
          moderationReason: null,
          members: [
            {
              id: "member-1",
              displayName: "Viewer#AP",
              userId: "viewer-user",
            },
          ],
        },
        {
          id: "team-2",
          name: "Enemy Slot",
          entryType: "SOLO",
          seed: 2,
          captainUserId: "enemy-user",
          registrationInGameName: "Enemy#AP",
          registrationCurrentRank: RankBand.GOLD,
          registrationPeakRank: RankBand.PLATINUM,
          moderationStatus: null,
          moderationReason: null,
          members: [
            {
              id: "member-2",
              displayName: "Enemy#AP",
              userId: "enemy-user",
            },
          ],
        },
      ],
      matches: [
        {
          id: "match-1",
          roundNumber: 1,
          matchNumber: 1,
          bestOf: 1,
          scheduledAt: startedAt,
          status: TournamentMatchStatus.SCHEDULED,
          teamAId: "team-1",
          teamBId: "team-2",
          winnerTeamId: null,
          teamAScore: null,
          teamBScore: null,
          partyCode: "AP-12345",
          reportNote: null,
          reportedAt: null,
          reportedByUserId: null,
          teamA: { id: "team-1", name: "Viewer Slot" },
          teamB: { id: "team-2", name: "Enemy Slot" },
          winnerTeam: null,
          reportedByUser: null,
        },
      ],
    });

    const detail = await getTournamentDetailData("viewer-user", "tournament-detail");

    expect(detail.rounds[0]?.matches[0]?.partyCodeState).toEqual({
      canEdit: false,
      canView: true,
      value: "AP-12345",
      helper: "Party code is live for registered participants.",
    });
  });

  it("clears downstream finals and stale party codes when an admin corrects an earlier winner", async () => {
    userFindUniqueMock.mockResolvedValue({
      id: "owner-user",
      email: "anchor@valo.local",
      role: UserRole.ADMIN,
      profile: {
        displayName: "Anchor Sentinel",
        region: Region.AP,
        rankBand: RankBand.PLATINUM,
      },
    });
    tournamentFindUniqueMock.mockResolvedValue({
      id: "tournament-5",
      title: "Weekend Community Bracket",
      description: null,
      region: Region.AP,
      scheduledAt: new Date("2026-04-07T13:00:00.000Z"),
      size: 4,
      minimumEligibleRank: RankBand.GOLD,
      maximumEligibleRank: RankBand.PLATINUM,
      status: TournamentStatus.COMPLETED,
      ownerId: "owner-user",
      owner: {
        email: "anchor@valo.local",
        profile: {
          displayName: "Anchor Sentinel",
        },
      },
      teams: [
        {
          id: "team-1",
          name: "Anchor Sentinel",
          entryType: "SOLO",
          seed: 1,
          captainUserId: "owner-user",
          registrationInGameName: "Anchor#LOCK",
          registrationCurrentRank: RankBand.PLATINUM,
          registrationPeakRank: RankBand.DIAMOND,
          moderationStatus: null,
          moderationReason: null,
          members: [{ id: "member-1", displayName: "Anchor#LOCK", userId: "owner-user" }],
        },
        {
          id: "team-2",
          name: "Demo Controller",
          entryType: "SOLO",
          seed: 2,
          captainUserId: "demo-user",
          registrationInGameName: "Demo#CTRL",
          registrationCurrentRank: RankBand.GOLD,
          registrationPeakRank: RankBand.PLATINUM,
          moderationStatus: null,
          moderationReason: null,
          members: [{ id: "member-2", displayName: "Demo#CTRL", userId: "demo-user" }],
        },
        {
          id: "team-3",
          name: "Utility School",
          entryType: "TEAM",
          seed: 3,
          captainUserId: "igl-user",
          registrationInGameName: "IGL#MID",
          registrationCurrentRank: RankBand.GOLD,
          registrationPeakRank: RankBand.PLATINUM,
          moderationStatus: null,
          moderationReason: null,
          members: [{ id: "member-3", displayName: "IGL#MID", userId: "igl-user" }],
        },
        {
          id: "team-4",
          name: "Entry Pair",
          entryType: "TEAM",
          seed: 4,
          captainUserId: "entry-user",
          registrationInGameName: "Entry#FAST",
          registrationCurrentRank: RankBand.GOLD,
          registrationPeakRank: RankBand.PLATINUM,
          moderationStatus: null,
          moderationReason: null,
          members: [{ id: "member-4", displayName: "Entry#FAST", userId: "entry-user" }],
        },
      ],
      matches: [
        {
          id: "semi-1",
          roundNumber: 1,
          matchNumber: 1,
          bestOf: 1,
          scheduledAt: new Date("2026-04-07T13:00:00.000Z"),
          status: TournamentMatchStatus.CONFIRMED,
          teamAId: "team-1",
          teamBId: "team-4",
          winnerTeamId: "team-1",
          teamAScore: 13,
          teamBScore: 9,
          partyCode: "SEMIS-A",
          reportNote: "Original result",
          reportedAt: new Date("2026-04-07T13:40:00.000Z"),
          reportedByUserId: "owner-user",
          teamA: { id: "team-1", name: "Anchor Sentinel" },
          teamB: { id: "team-4", name: "Entry Pair" },
          winnerTeam: { id: "team-1", name: "Anchor Sentinel" },
          reportedByUser: {
            email: "anchor@valo.local",
            profile: {
              displayName: "Anchor Sentinel",
            },
          },
        },
        {
          id: "semi-2",
          roundNumber: 1,
          matchNumber: 2,
          bestOf: 1,
          scheduledAt: new Date("2026-04-07T13:00:00.000Z"),
          status: TournamentMatchStatus.CONFIRMED,
          teamAId: "team-2",
          teamBId: "team-3",
          winnerTeamId: "team-2",
          teamAScore: 13,
          teamBScore: 11,
          partyCode: "SEMIS-B",
          reportNote: "Original result",
          reportedAt: new Date("2026-04-07T14:05:00.000Z"),
          reportedByUserId: "demo-user",
          teamA: { id: "team-2", name: "Demo Controller" },
          teamB: { id: "team-3", name: "Utility School" },
          winnerTeam: { id: "team-2", name: "Demo Controller" },
          reportedByUser: {
            email: "demo@valo.local",
            profile: {
              displayName: "Demo Controller",
            },
          },
        },
        {
          id: "final",
          roundNumber: 2,
          matchNumber: 1,
          bestOf: 1,
          scheduledAt: new Date("2026-04-07T14:00:00.000Z"),
          status: TournamentMatchStatus.CONFIRMED,
          teamAId: "team-1",
          teamBId: "team-2",
          winnerTeamId: "team-2",
          teamAScore: 10,
          teamBScore: 13,
          partyCode: "FINAL-777",
          reportNote: "Final confirmed",
          reportedAt: new Date("2026-04-07T14:35:00.000Z"),
          reportedByUserId: "owner-user",
          teamA: { id: "team-1", name: "Anchor Sentinel" },
          teamB: { id: "team-2", name: "Demo Controller" },
          winnerTeam: { id: "team-2", name: "Demo Controller" },
          reportedByUser: {
            email: "anchor@valo.local",
            profile: {
              displayName: "Anchor Sentinel",
            },
          },
        },
      ],
    });
    tournamentMatchUpdateMock.mockResolvedValue({});
    tournamentUpdateMock.mockResolvedValue({});
    transactionMock.mockImplementation(async (callback) =>
      callback(createTransactionClient()),
    );

    await reviewTournamentMatchOutcome("owner-user", {
      tournamentId: "tournament-5",
      matchId: "semi-1",
      winnerTeamId: "team-4",
      teamAScore: 8,
      teamBScore: 13,
      reportNote: "Corrected after organizer review.",
    });

    expect(tournamentMatchUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "final",
        },
        data: expect.objectContaining({
          teamAId: "team-4",
          teamBId: "team-2",
          status: TournamentMatchStatus.SCHEDULED,
          winnerTeamId: null,
          teamAScore: null,
          teamBScore: null,
          partyCode: null,
          partyCodeUpdatedAt: null,
        }),
      }),
    );
  });

  it("allows admins to save a live party code after match start", async () => {
    userFindUniqueMock.mockResolvedValue({
      id: "admin-user",
      email: "admin@valo.local",
      role: UserRole.ADMIN,
      profile: {
        displayName: "Admin",
        region: Region.AP,
        rankBand: RankBand.PLATINUM,
      },
    });
    tournamentMatchFindUniqueMock.mockResolvedValue({
      id: "match-10",
      tournamentId: "tournament-10",
      scheduledAt: new Date(Date.now() - 60_000),
      teamAId: "team-1",
      teamBId: "team-2",
      tournament: {
        ownerId: "owner-user",
      },
    });
    tournamentMatchUpdateMock.mockResolvedValue({
      id: "match-10",
      partyCode: "AP-88888",
    });
    transactionMock.mockImplementation(async (callback) =>
      callback(createTransactionClient()),
    );

    await updateTournamentMatchPartyCode("admin-user", {
      tournamentId: "tournament-10",
      matchId: "match-10",
      partyCode: "AP-88888",
    });

    expect(tournamentMatchUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "match-10" },
        data: expect.objectContaining({
          partyCode: "AP-88888",
        }),
      }),
    );
  });

  it("records disqualification and blocks future tournament registration", async () => {
    userFindUniqueMock.mockResolvedValue({
      id: "admin-user",
      email: "admin@valo.local",
      role: UserRole.ADMIN,
      profile: {
        displayName: "Admin",
        region: Region.AP,
        rankBand: RankBand.PLATINUM,
      },
    });
    tournamentFindUniqueMock.mockResolvedValue({
      id: "tournament-11",
    });
    tournamentTeamFindUniqueMock.mockResolvedValue({
      id: "entrant-11",
      tournamentId: "tournament-11",
      captainUserId: "subject-user",
    });
    tournamentTeamUpdateMock.mockResolvedValue({});
    tournamentParticipationRestrictionUpsertMock.mockResolvedValue({});
    transactionMock.mockImplementation(async (callback) =>
      callback(createTransactionClient()),
    );

    await updateTournamentParticipantModerationStatus("admin-user", {
      tournamentId: "tournament-11",
      entrantId: "entrant-11",
      subjectUserId: "subject-user",
      status: "DISQUALIFIED",
      reason: "Fraudulent rank claim confirmed by admin review.",
    });

    expect(tournamentTeamUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "entrant-11" },
        data: expect.objectContaining({
          moderationStatus: "DISQUALIFIED",
          moderationReason: "Fraudulent rank claim confirmed by admin review.",
          moderatedByUserId: "admin-user",
        }),
      }),
    );
    expect(tournamentParticipationRestrictionUpsertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: "subject-user",
        },
        update: expect.objectContaining({
          status: "DISQUALIFIED",
          sourceTournamentId: "tournament-11",
        }),
      }),
    );
  });
});
