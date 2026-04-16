import {
  ConnectionRequestStatus,
  VisibilitySetting,
} from "@prisma/client";

const {
  userFindUniqueMock,
  teamConnectionRequestFindManyMock,
  teamConnectionRequestUpdateMock,
  teamFinderProfileFindManyMock,
} = vi.hoisted(() => ({
  userFindUniqueMock: vi.fn(),
  teamConnectionRequestFindManyMock: vi.fn(),
  teamConnectionRequestUpdateMock: vi.fn(),
  teamFinderProfileFindManyMock: vi.fn(),
}));

vi.mock("@/server/db/client", () => ({
  prisma: {
    user: {
      findUnique: userFindUniqueMock,
    },
    teamConnectionRequest: {
      findMany: teamConnectionRequestFindManyMock,
      update: teamConnectionRequestUpdateMock,
      create: vi.fn(),
      findUnique: vi.fn(),
    },
    teamFinderProfile: {
      findMany: teamFinderProfileFindManyMock,
      findUnique: vi.fn(),
    },
    teamFinderReport: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

import {
  getTeamFinderWorkspaceData,
  sendTeamConnectionRequest,
} from "@/features/team-finder/server/team-finder-service";

function createViewer() {
  return {
    id: "viewer-user",
    profile: {
      displayName: "Demo Controller",
      region: "AP" as const,
      rankBand: "GOLD" as const,
      mainRole: "CONTROLLER" as const,
      preferredAgents: ["Omen", "Viper"],
      languages: ["English", "Hindi"],
      scheduleSummary: "Tue/Thu evenings",
    },
    teamFinderProfile: {
      visibility: VisibilitySetting.PUBLIC,
      preferredRoles: ["CONTROLLER", "FLEX"] as const,
      preferredAgents: ["Omen", "Viper"],
      languages: ["English", "Hindi"],
      commsStyle: "Calm and concise",
      bio: "Looking for focused ranked duo sessions.",
      availability: {
        days: ["TUE", "THU", "SAT"],
        sessionBlocks: ["EVENING"],
      },
    },
  };
}

describe("team finder service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("builds a filtered workspace with candidates, request buckets, and explainable compatibility", async () => {
    userFindUniqueMock.mockResolvedValue(createViewer());
    teamConnectionRequestFindManyMock.mockResolvedValue([
      {
        id: "request-accepted",
        requesterId: "igl-user",
        recipientId: "viewer-user",
        status: ConnectionRequestStatus.ACCEPTED,
        message: "Happy to review VODs after ranked sets.",
        createdAt: new Date("2026-03-30T10:00:00.000Z"),
        updatedAt: new Date("2026-03-30T11:00:00.000Z"),
        requester: {
          id: "igl-user",
          profile: {
            displayName: "Mid-Round IGL",
            region: "AP" as const,
            rankBand: "GOLD" as const,
            mainRole: "INITIATOR" as const,
            scheduleSummary: "Tue/Thu evenings and Sunday review blocks.",
          },
          teamFinderProfile: {
            id: "profile-igl",
            visibility: VisibilitySetting.CONNECTIONS_ONLY,
            preferredRoles: ["INITIATOR", "FLEX"] as const,
            preferredAgents: ["Sova", "Skye"],
            languages: ["English", "Hindi"],
            commsStyle: "Review-first sessions",
            bio: "Small-group player who likes VOD review.",
            availability: {
              days: ["TUE", "THU", "SUN"],
              sessionBlocks: ["EVENING"],
            },
          },
        },
        recipient: {
          id: "viewer-user",
          profile: {
            displayName: "Demo Controller",
            region: "AP" as const,
            rankBand: "GOLD" as const,
            mainRole: "CONTROLLER" as const,
            scheduleSummary: "Tue/Thu evenings",
          },
          teamFinderProfile: {
            id: "profile-viewer",
            visibility: VisibilitySetting.PUBLIC,
            preferredRoles: ["CONTROLLER", "FLEX"] as const,
            preferredAgents: ["Omen", "Viper"],
            languages: ["English", "Hindi"],
            commsStyle: "Calm and concise",
            bio: "Looking for focused ranked duo sessions.",
            availability: {
              days: ["TUE", "THU", "SAT"],
              sessionBlocks: ["EVENING"],
            },
          },
        },
      },
      {
        id: "request-incoming",
        requesterId: "entry-user",
        recipientId: "viewer-user",
        status: ConnectionRequestStatus.PENDING,
        message: "Up for Thu and Sat ranked blocks.",
        createdAt: new Date("2026-03-31T10:00:00.000Z"),
        updatedAt: new Date("2026-03-31T11:00:00.000Z"),
        requester: {
          id: "entry-user",
          profile: {
            displayName: "Entry Pair",
            region: "AP" as const,
            rankBand: "GOLD" as const,
            mainRole: "DUELIST" as const,
            scheduleSummary: "Thu/Sat evenings",
          },
          teamFinderProfile: {
            id: "profile-entry",
            visibility: VisibilitySetting.PUBLIC,
            preferredRoles: ["DUELIST"] as const,
            preferredAgents: ["Raze", "Jett"],
            languages: ["English"],
            commsStyle: "High-energy comms",
            bio: "Fast-entry player looking for calm utility support.",
            availability: {
              days: ["THU", "SAT"],
              sessionBlocks: ["EVENING", "LATE_NIGHT"],
            },
          },
        },
        recipient: {
          id: "viewer-user",
          profile: {
            displayName: "Demo Controller",
            region: "AP" as const,
            rankBand: "GOLD" as const,
            mainRole: "CONTROLLER" as const,
            scheduleSummary: "Tue/Thu evenings",
          },
          teamFinderProfile: {
            id: "profile-viewer",
            visibility: VisibilitySetting.PUBLIC,
            preferredRoles: ["CONTROLLER", "FLEX"] as const,
            preferredAgents: ["Omen", "Viper"],
            languages: ["English", "Hindi"],
            commsStyle: "Calm and concise",
            bio: "Looking for focused ranked duo sessions.",
            availability: {
              days: ["TUE", "THU", "SAT"],
              sessionBlocks: ["EVENING"],
            },
          },
        },
      },
      {
        id: "request-noisy-pending",
        requesterId: "viewer-user",
        recipientId: "igl-user",
        status: ConnectionRequestStatus.PENDING,
        message: "Legacy pending row that should not override the accepted state.",
        createdAt: new Date("2026-03-31T12:00:00.000Z"),
        updatedAt: new Date("2026-03-31T13:00:00.000Z"),
        requester: {
          id: "viewer-user",
          profile: {
            displayName: "Demo Controller",
            region: "AP" as const,
            rankBand: "GOLD" as const,
            mainRole: "CONTROLLER" as const,
            scheduleSummary: "Tue/Thu evenings",
          },
          teamFinderProfile: {
            id: "profile-viewer",
            visibility: VisibilitySetting.PUBLIC,
            preferredRoles: ["CONTROLLER", "FLEX"] as const,
            preferredAgents: ["Omen", "Viper"],
            languages: ["English", "Hindi"],
            commsStyle: "Calm and concise",
            bio: "Looking for focused ranked duo sessions.",
            availability: {
              days: ["TUE", "THU", "SAT"],
              sessionBlocks: ["EVENING"],
            },
          },
        },
        recipient: {
          id: "igl-user",
          profile: {
            displayName: "Mid-Round IGL",
            region: "AP" as const,
            rankBand: "GOLD" as const,
            mainRole: "INITIATOR" as const,
            scheduleSummary: "Tue/Thu evenings and Sunday review blocks.",
          },
          teamFinderProfile: {
            id: "profile-igl",
            visibility: VisibilitySetting.CONNECTIONS_ONLY,
            preferredRoles: ["INITIATOR", "FLEX"] as const,
            preferredAgents: ["Sova", "Skye"],
            languages: ["English", "Hindi"],
            commsStyle: "Review-first sessions",
            bio: "Small-group player who likes VOD review.",
            availability: {
              days: ["TUE", "THU", "SUN"],
              sessionBlocks: ["EVENING"],
            },
          },
        },
      },
    ]);
    teamFinderProfileFindManyMock.mockResolvedValue([
      {
        id: "profile-anchor",
        userId: "anchor-user",
        visibility: VisibilitySetting.PUBLIC,
        preferredRoles: ["SENTINEL", "FLEX"] as const,
        preferredAgents: ["Cypher", "Killjoy"],
        languages: ["English", "Hindi"],
        commsStyle: "Structured IGL-friendly",
        bio: "Patient sentinel looking for controller or initiator partners.",
        availability: {
          days: ["THU", "FRI", "SAT"],
          sessionBlocks: ["EVENING"],
        },
        user: {
          profile: {
            displayName: "Anchor Sentinel",
            region: "AP" as const,
            rankBand: "PLATINUM" as const,
            mainRole: "SENTINEL" as const,
            scheduleSummary: "Thu/Fri/Sat evenings",
          },
        },
      },
      {
        id: "profile-igl",
        userId: "igl-user",
        visibility: VisibilitySetting.CONNECTIONS_ONLY,
        preferredRoles: ["INITIATOR", "FLEX"] as const,
        preferredAgents: ["Sova", "Skye"],
        languages: ["English", "Hindi"],
        commsStyle: "Review-first sessions",
        bio: "Small-group player who likes VOD review.",
        availability: {
          days: ["TUE", "THU", "SUN"],
          sessionBlocks: ["EVENING"],
        },
        user: {
          profile: {
            displayName: "Mid-Round IGL",
            region: "AP" as const,
            rankBand: "GOLD" as const,
            mainRole: "INITIATOR" as const,
            scheduleSummary: "Tue/Thu evenings and Sunday review blocks.",
          },
        },
      },
    ]);

    const workspace = await getTeamFinderWorkspaceData("viewer-user", {
      language: "Hindi",
      sessionBlock: "EVENING",
    });

    expect(workspace.filters.values.sessionBlock).toBe("EVENING");
    expect(workspace.counts.candidatePool).toBe(2);
    expect(workspace.counts.visibleCandidates).toBe(2);
    expect(workspace.incomingRequests).toHaveLength(1);
    expect(workspace.outgoingRequests).toHaveLength(0);
    expect(workspace.activeConnections).toHaveLength(1);
    expect(workspace.candidates[0]?.compatibility.label).toBe("High fit");
    expect(
      workspace.candidates.find((candidate) => candidate.userId === "igl-user")
        ?.relationship.state,
    ).toBe("connected");
    expect(teamFinderProfileFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: expect.arrayContaining([
            expect.objectContaining({
              visibility: VisibilitySetting.PUBLIC,
            }),
            expect.objectContaining({
              visibility: VisibilitySetting.CONNECTIONS_ONLY,
              userId: {
                in: ["igl-user"],
              },
            }),
          ]),
        }),
      }),
    );
  });

  it("reuses a withdrawn request instead of creating a duplicate row", async () => {
    userFindUniqueMock.mockResolvedValue({
      id: "target-user",
      teamFinderProfile: {
        visibility: VisibilitySetting.PUBLIC,
      },
    });
    teamConnectionRequestFindManyMock.mockResolvedValue([
      {
        id: "request-1",
        requesterId: "viewer-user",
        recipientId: "target-user",
        status: ConnectionRequestStatus.WITHDRAWN,
      },
    ]);
    teamConnectionRequestUpdateMock.mockImplementation(({ data }) => ({
      id: "request-1",
      ...data,
    }));

    await sendTeamConnectionRequest("viewer-user", {
      recipientUserId: "target-user",
      message: "Back for Thu/Sat blocks if you are still looking.",
    });

    expect(teamConnectionRequestUpdateMock).toHaveBeenCalledWith({
      where: {
        id: "request-1",
      },
      data: {
        status: ConnectionRequestStatus.PENDING,
        message: "Back for Thu/Sat blocks if you are still looking.",
      },
    });
  });
});
