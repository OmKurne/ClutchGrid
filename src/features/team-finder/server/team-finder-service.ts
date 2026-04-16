import {
  ConnectionRequestStatus,
  Prisma,
  TeamFinderReportStatus,
  VisibilitySetting,
} from "@prisma/client";

import {
  calculateCompatibilityScore,
  type CompatibilityResult,
  type TeamFinderCompatibilityProfile,
} from "@/features/team-finder/domain/compatibility";
import {
  availabilityDayOptions,
  commsStyleOptions,
  formatAvailabilityLabel,
  sessionBlockOptions,
  teamFinderVisibilityOptions,
} from "@/features/team-finder/domain/team-finder-options";
import {
  createEmptyAvailability,
  parseTeamFinderAvailability,
  parseTeamFinderSearchParams,
  type TeamConnectionRequestActionInput,
  type TeamConnectionRequestInput,
  type TeamFinderAvailability,
  type TeamFinderProfileInput,
  type TeamFinderSearchParams,
} from "@/features/team-finder/domain/team-finder.schemas";
import {
  agentOptions,
  formatRankBandLabel,
  formatRegionLabel,
  formatRoleLabel,
  languageOptions,
  rankBandOptions,
  regionOptions,
  roleOptions,
} from "@/features/profile/domain/profile-options";
import { prisma } from "@/server/db/client";

export class TeamFinderServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TeamFinderServiceError";
  }
}

interface TeamFinderWorkspaceViewer {
  userId: string;
  displayName: string;
  region: (typeof regionOptions)[number]["value"];
  rankBand: (typeof rankBandOptions)[number]["value"];
  mainRole: (typeof roleOptions)[number]["value"];
  preferredRoles: (typeof roleOptions)[number]["value"][];
  preferredAgents: string[];
  languages: string[];
  scheduleSummary?: string | null | undefined;
  availability: TeamFinderAvailability;
  visibility: VisibilitySetting;
  commsStyle?: string | null | undefined;
  bio?: string | null | undefined;
}

interface CandidateRelationship {
  state: "none" | "incoming_pending" | "outgoing_pending" | "connected";
  requestId?: string | undefined;
  message?: string | undefined;
}

interface CandidateProfileSummary {
  userId: string;
  profileId: string;
  displayName: string;
  region: (typeof regionOptions)[number]["value"];
  rankBand: (typeof rankBandOptions)[number]["value"];
  mainRole: (typeof roleOptions)[number]["value"];
  preferredRoles: (typeof roleOptions)[number]["value"][];
  preferredAgents: string[];
  languages: string[];
  scheduleSummary?: string | null | undefined;
  availability: TeamFinderAvailability;
  commsStyle?: string | null | undefined;
  bio?: string | null | undefined;
  visibility: VisibilitySetting;
}

export interface TeamFinderRequestWorkspaceItem {
  id: string;
  direction: "incoming" | "outgoing" | "accepted";
  status: ConnectionRequestStatus;
  message?: string | null;
  createdAt: Date;
  updatedAt: Date;
  otherPlayer: CandidateProfileSummary;
  compatibility: CompatibilityResult;
}

export interface TeamFinderCandidateCardData extends CandidateProfileSummary {
  compatibility: CompatibilityResult;
  relationship: CandidateRelationship;
}

export interface TeamFinderProfileFormValues {
  displayName: string;
  region: (typeof regionOptions)[number]["value"];
  rankBand: (typeof rankBandOptions)[number]["value"];
  mainRole: (typeof roleOptions)[number]["value"];
  preferredRoles: (typeof roleOptions)[number]["value"][];
  preferredAgents: string[];
  languages: string[];
  scheduleSummary: string;
  availabilityDays: TeamFinderAvailability["days"];
  availabilitySessionBlocks: TeamFinderAvailability["sessionBlocks"];
  commsStyle: (typeof commsStyleOptions)[number];
  visibility: VisibilitySetting;
  bio: string;
}

export interface TeamFinderWorkspaceData {
  viewer: TeamFinderWorkspaceViewer;
  profileForm: {
    initialValues: TeamFinderProfileFormValues;
    availabilityPreview: string;
  };
  filters: ReturnType<typeof parseTeamFinderSearchParams>;
  filterOptions: {
    regionOptions: typeof regionOptions;
    rankBandOptions: typeof rankBandOptions;
    roleOptions: typeof roleOptions;
    languageOptions: typeof languageOptions;
    agentOptions: typeof agentOptions;
    commsStyleOptions: typeof commsStyleOptions;
    availabilityDayOptions: typeof availabilityDayOptions;
    sessionBlockOptions: typeof sessionBlockOptions;
    teamFinderVisibilityOptions: typeof teamFinderVisibilityOptions;
  };
  candidates: TeamFinderCandidateCardData[];
  incomingRequests: TeamFinderRequestWorkspaceItem[];
  outgoingRequests: TeamFinderRequestWorkspaceItem[];
  activeConnections: TeamFinderRequestWorkspaceItem[];
  counts: {
    candidatePool: number;
    visibleCandidates: number;
    incomingPending: number;
    outgoingPending: number;
    activeConnections: number;
  };
  viewerSummary: {
    regionLabel: string;
    rankBandLabel: string;
    mainRoleLabel: string;
    availabilityLabel: string;
  };
}

function buildCompatibilityProfile(
  profile: CandidateProfileSummary | TeamFinderWorkspaceViewer,
): TeamFinderCompatibilityProfile {
  return {
    userId: profile.userId,
    region: profile.region,
    rankBand: profile.rankBand,
    mainRole: profile.mainRole,
    preferredRoles: profile.preferredRoles,
    languages: profile.languages,
    availability: profile.availability,
  };
}

function mapCandidateProfileSummary(input: {
  profileId: string;
  userId: string;
  visibility: VisibilitySetting;
  preferredRoles: (typeof roleOptions)[number]["value"][];
  preferredAgents: string[];
  languages: string[];
  commsStyle?: string | null;
  bio?: string | null;
  availability: unknown;
  userProfile: {
    displayName: string;
    region: (typeof regionOptions)[number]["value"];
    rankBand: (typeof rankBandOptions)[number]["value"];
    mainRole: (typeof roleOptions)[number]["value"];
    scheduleSummary?: string | null;
  };
}): CandidateProfileSummary {
  return {
    userId: input.userId,
    profileId: input.profileId,
    displayName: input.userProfile.displayName,
    region: input.userProfile.region,
    rankBand: input.userProfile.rankBand,
    mainRole: input.userProfile.mainRole,
    preferredRoles: input.preferredRoles,
    preferredAgents: input.preferredAgents,
    languages: input.languages,
    scheduleSummary: input.userProfile.scheduleSummary,
    availability: parseTeamFinderAvailability(input.availability),
    commsStyle: input.commsStyle ?? null,
    bio: input.bio ?? null,
    visibility: input.visibility,
  };
}

function mapViewerWorkspaceData(input: {
  userId: string;
  profile: {
    displayName: string;
    region: (typeof regionOptions)[number]["value"];
    rankBand: (typeof rankBandOptions)[number]["value"];
    mainRole: (typeof roleOptions)[number]["value"];
    preferredAgents: string[];
    languages: string[];
    scheduleSummary?: string | null;
  };
  teamFinderProfile?: {
    visibility: VisibilitySetting;
    preferredRoles: (typeof roleOptions)[number]["value"][];
    preferredAgents: string[];
    languages: string[];
    commsStyle?: string | null;
    bio?: string | null;
    availability: unknown;
  } | null;
}): TeamFinderWorkspaceViewer {
  const availability = input.teamFinderProfile?.availability
    ? parseTeamFinderAvailability(input.teamFinderProfile.availability)
    : createEmptyAvailability();

  return {
    userId: input.userId,
    displayName: input.profile.displayName,
    region: input.profile.region,
    rankBand: input.profile.rankBand,
    mainRole: input.profile.mainRole,
    preferredRoles:
      input.teamFinderProfile?.preferredRoles.length
        ? input.teamFinderProfile.preferredRoles
        : [input.profile.mainRole],
    preferredAgents:
      input.teamFinderProfile?.preferredAgents.length
        ? input.teamFinderProfile.preferredAgents
        : input.profile.preferredAgents,
    languages:
      input.teamFinderProfile?.languages.length
        ? input.teamFinderProfile.languages
        : input.profile.languages,
    scheduleSummary: input.profile.scheduleSummary,
    availability,
    visibility: input.teamFinderProfile?.visibility ?? VisibilitySetting.PRIVATE,
    commsStyle: input.teamFinderProfile?.commsStyle ?? null,
    bio: input.teamFinderProfile?.bio ?? null,
  };
}

function getRequestPriority(status: ConnectionRequestStatus) {
  if (status === ConnectionRequestStatus.ACCEPTED) {
    return 0;
  }

  if (status === ConnectionRequestStatus.PENDING) {
    return 1;
  }

  return 2;
}

function sortRequestsByRelationshipPriority<
  TRequest extends {
    status: ConnectionRequestStatus;
    updatedAt: Date;
  },
>(requests: TRequest[]) {
  return [...requests].sort((left, right) => {
    const priorityDifference =
      getRequestPriority(left.status) - getRequestPriority(right.status);

    if (priorityDifference !== 0) {
      return priorityDifference;
    }

    return right.updatedAt.getTime() - left.updatedAt.getTime();
  });
}

function getCurrentRelationshipMap(
  viewerUserId: string,
  requests: Array<{
    id: string;
    requesterId: string;
    recipientId: string;
    status: ConnectionRequestStatus;
    message?: string | null;
    updatedAt: Date;
  }>,
) {
  const sortedRequests = sortRequestsByRelationshipPriority(requests);
  const relationshipMap = new Map<string, CandidateRelationship>();

  for (const request of sortedRequests) {
    const otherUserId =
      request.requesterId === viewerUserId
        ? request.recipientId
        : request.requesterId;

    if (relationshipMap.has(otherUserId)) {
      continue;
    }

    if (request.status === ConnectionRequestStatus.ACCEPTED) {
      relationshipMap.set(otherUserId, {
        state: "connected",
        requestId: request.id,
        message: request.message ?? undefined,
      });
      continue;
    }

    if (request.status === ConnectionRequestStatus.PENDING) {
      relationshipMap.set(otherUserId, {
        state:
          request.requesterId === viewerUserId
            ? "outgoing_pending"
            : "incoming_pending",
        requestId: request.id,
        message: request.message ?? undefined,
      });
    }
  }

  return relationshipMap;
}

function dedupeRequestWorkspaceItems(
  items: TeamFinderRequestWorkspaceItem[],
) {
  const dedupedItems: TeamFinderRequestWorkspaceItem[] = [];
  const seenUserIds = new Set<string>();

  for (const item of items) {
    if (seenUserIds.has(item.otherPlayer.userId)) {
      continue;
    }

    seenUserIds.add(item.otherPlayer.userId);
    dedupedItems.push(item);
  }

  return dedupedItems;
}

function doesCandidateMatchFilters(
  candidate: CandidateProfileSummary,
  filters: ReturnType<typeof parseTeamFinderSearchParams>["values"],
) {
  const normalizedQuery = filters.query?.toLowerCase();

  if (
    normalizedQuery &&
    ![
      candidate.displayName,
      candidate.bio ?? "",
      candidate.mainRole,
      ...candidate.preferredAgents,
      ...candidate.languages,
    ]
      .join(" ")
      .toLowerCase()
      .includes(normalizedQuery)
  ) {
    return false;
  }

  if (filters.region && candidate.region !== filters.region) {
    return false;
  }

  if (filters.rankBand && candidate.rankBand !== filters.rankBand) {
    return false;
  }

  if (
    filters.role &&
    candidate.mainRole !== filters.role &&
    !candidate.preferredRoles.includes(filters.role)
  ) {
    return false;
  }

  if (filters.language && !candidate.languages.includes(filters.language)) {
    return false;
  }

  if (filters.agent && !candidate.preferredAgents.includes(filters.agent)) {
    return false;
  }

  if (filters.day && !candidate.availability.days.includes(filters.day)) {
    return false;
  }

  if (
    filters.sessionBlock &&
    !candidate.availability.sessionBlocks.includes(filters.sessionBlock)
  ) {
    return false;
  }

  if (filters.commsStyle && candidate.commsStyle !== filters.commsStyle) {
    return false;
  }

  return true;
}

async function getTeamFinderViewer(userId: string) {
  const viewer = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      profile: {
        select: {
          displayName: true,
          region: true,
          rankBand: true,
          mainRole: true,
          preferredAgents: true,
          languages: true,
          scheduleSummary: true,
        },
      },
      teamFinderProfile: {
        select: {
          visibility: true,
          preferredRoles: true,
          preferredAgents: true,
          languages: true,
          commsStyle: true,
          bio: true,
          availability: true,
        },
      },
    },
  });

  if (!viewer?.profile) {
    throw new TeamFinderServiceError(
      "Team finder requires an onboarded user profile.",
    );
  }

  return mapViewerWorkspaceData({
    userId: viewer.id,
    profile: viewer.profile,
    teamFinderProfile: viewer.teamFinderProfile,
  });
}

function buildProfileFormValues(
  viewer: TeamFinderWorkspaceViewer,
): TeamFinderProfileFormValues {
  const normalizedCommsStyle =
    commsStyleOptions.find((option) => option === viewer.commsStyle) ??
    commsStyleOptions[0];

  return {
    displayName: viewer.displayName,
    region: viewer.region,
    rankBand: viewer.rankBand,
    mainRole: viewer.mainRole,
    preferredRoles: viewer.preferredRoles,
    preferredAgents: viewer.preferredAgents,
    languages: viewer.languages,
    scheduleSummary: viewer.scheduleSummary ?? "",
    availabilityDays: viewer.availability.days,
    availabilitySessionBlocks: viewer.availability.sessionBlocks,
    commsStyle: normalizedCommsStyle,
    visibility: viewer.visibility,
    bio: viewer.bio ?? "",
  };
}

export async function upsertTeamFinderProfileForUser(
  userId: string,
  input: TeamFinderProfileInput,
) {
  const updatedProfile = await prisma.$transaction(async (transaction) => {
    await transaction.userProfile.update({
      where: {
        userId,
      },
      data: {
        displayName: input.displayName,
        region: input.region,
        rankBand: input.rankBand,
        mainRole: input.mainRole,
        preferredAgents: input.preferredAgents,
        languages: input.languages,
        scheduleSummary: input.scheduleSummary ?? null,
      },
    });

    return transaction.teamFinderProfile.upsert({
      where: {
        userId,
      },
      update: {
        visibility: input.visibility,
        preferredRoles: input.preferredRoles,
        preferredAgents: input.preferredAgents,
        languages: input.languages,
        commsStyle: input.commsStyle,
        bio: input.bio ?? null,
        availability: input.availability as unknown as Prisma.InputJsonValue,
      },
      create: {
        userId,
        visibility: input.visibility,
        preferredRoles: input.preferredRoles,
        preferredAgents: input.preferredAgents,
        languages: input.languages,
        commsStyle: input.commsStyle,
        bio: input.bio ?? null,
        availability: input.availability as unknown as Prisma.InputJsonValue,
      },
    });
  });

  return updatedProfile;
}

export async function sendTeamConnectionRequest(
  requesterUserId: string,
  input: TeamConnectionRequestInput,
) {
  if (requesterUserId === input.recipientUserId) {
    throw new TeamFinderServiceError("You cannot send a connection request to yourself.");
  }

  const recipient = await prisma.user.findUnique({
    where: {
      id: input.recipientUserId,
    },
    select: {
      id: true,
      teamFinderProfile: {
        select: {
          visibility: true,
        },
      },
    },
  });

  if (!recipient?.teamFinderProfile) {
    throw new TeamFinderServiceError("That player does not have a discoverable team-finder profile.");
  }

  if (recipient.teamFinderProfile.visibility === VisibilitySetting.PRIVATE) {
    throw new TeamFinderServiceError("That player is not accepting team-finder discovery right now.");
  }

  if (
    recipient.teamFinderProfile.visibility === VisibilitySetting.CONNECTIONS_ONLY
  ) {
    throw new TeamFinderServiceError(
      "That player only shares their team-finder profile with accepted connections.",
    );
  }

  const existingRequests = await prisma.teamConnectionRequest.findMany({
    where: {
      OR: [
        {
          requesterId: requesterUserId,
          recipientId: input.recipientUserId,
        },
        {
          requesterId: input.recipientUserId,
          recipientId: requesterUserId,
        },
      ],
    },
    orderBy: {
      updatedAt: "desc",
    },
  });

  if (existingRequests.some((request) => request.status === ConnectionRequestStatus.ACCEPTED)) {
    throw new TeamFinderServiceError("You are already connected with that player.");
  }

  const reversePendingRequest = existingRequests.find(
    (request) =>
      request.requesterId === input.recipientUserId &&
      request.recipientId === requesterUserId &&
      request.status === ConnectionRequestStatus.PENDING,
  );

  if (reversePendingRequest) {
    throw new TeamFinderServiceError(
      "That player already sent you a request. Accept it from your inbox instead of sending a duplicate.",
    );
  }

  const sameDirectionRequest = existingRequests.find(
    (request) =>
      request.requesterId === requesterUserId &&
      request.recipientId === input.recipientUserId,
  );

  if (sameDirectionRequest?.status === ConnectionRequestStatus.PENDING) {
    throw new TeamFinderServiceError("You already have a pending request with that player.");
  }

  if (sameDirectionRequest) {
    return prisma.teamConnectionRequest.update({
      where: {
        id: sameDirectionRequest.id,
      },
      data: {
        status: ConnectionRequestStatus.PENDING,
        message: input.message ?? null,
      },
    });
  }

  return prisma.teamConnectionRequest.create({
    data: {
      requesterId: requesterUserId,
      recipientId: input.recipientUserId,
      message: input.message ?? null,
    },
  });
}

export async function updateTeamConnectionRequestStatus(
  userId: string,
  input: TeamConnectionRequestActionInput,
) {
  const request = await prisma.teamConnectionRequest.findUnique({
    where: {
      id: input.requestId,
    },
  });

  if (!request) {
    throw new TeamFinderServiceError("That request could not be found.");
  }

  if (request.status !== ConnectionRequestStatus.PENDING) {
    throw new TeamFinderServiceError("Only pending requests can be updated.");
  }

  if (input.intent === "withdraw") {
    if (request.requesterId !== userId) {
      throw new TeamFinderServiceError("Only the requester can withdraw this request.");
    }

    return prisma.teamConnectionRequest.update({
      where: {
        id: request.id,
      },
      data: {
        status: ConnectionRequestStatus.WITHDRAWN,
      },
    });
  }

  if (request.recipientId !== userId) {
    throw new TeamFinderServiceError("Only the recipient can respond to this request.");
  }

  return prisma.teamConnectionRequest.update({
    where: {
      id: request.id,
    },
    data: {
      status:
        input.intent === "accept"
          ? ConnectionRequestStatus.ACCEPTED
          : ConnectionRequestStatus.DECLINED,
    },
  });
}

export async function reportTeamFinderProfile(
  reporterUserId: string,
  input: {
    reportedUserId: string;
    reason: Prisma.TeamFinderReportCreateInput["reason"];
    details?: string | undefined;
  },
) {
  if (reporterUserId === input.reportedUserId) {
    throw new TeamFinderServiceError("You cannot report your own profile.");
  }

  const targetProfile = await prisma.teamFinderProfile.findUnique({
    where: {
      userId: input.reportedUserId,
    },
    select: {
      id: true,
      userId: true,
    },
  });

  if (!targetProfile) {
    throw new TeamFinderServiceError("That player does not have a reportable team-finder profile.");
  }

  const existingOpenReport = await prisma.teamFinderReport.findFirst({
    where: {
      reporterId: reporterUserId,
      reportedUserId: input.reportedUserId,
      status: TeamFinderReportStatus.OPEN,
    },
  });

  if (existingOpenReport) {
    throw new TeamFinderServiceError("You already have an open report for that profile.");
  }

  return prisma.teamFinderReport.create({
    data: {
      reporterId: reporterUserId,
      reportedUserId: input.reportedUserId,
      teamFinderProfileId: targetProfile.id,
      reason: input.reason,
      details: input.details ?? null,
    },
  });
}

export async function getTeamFinderWorkspaceData(
  userId: string,
  searchParams: TeamFinderSearchParams,
): Promise<TeamFinderWorkspaceData> {
  const viewer = await getTeamFinderViewer(userId);
  const filters = parseTeamFinderSearchParams(searchParams);
  const requests = await prisma.teamConnectionRequest.findMany({
    where: {
      OR: [{ requesterId: userId }, { recipientId: userId }],
    },
    orderBy: {
      updatedAt: "desc",
    },
    select: {
      id: true,
      requesterId: true,
      recipientId: true,
      status: true,
      message: true,
      createdAt: true,
      updatedAt: true,
      requester: {
        select: {
          id: true,
          profile: {
            select: {
              displayName: true,
              region: true,
              rankBand: true,
              mainRole: true,
              scheduleSummary: true,
            },
          },
          teamFinderProfile: {
            select: {
              id: true,
              visibility: true,
              preferredRoles: true,
              preferredAgents: true,
              languages: true,
              commsStyle: true,
              bio: true,
              availability: true,
            },
          },
        },
      },
      recipient: {
        select: {
          id: true,
          profile: {
            select: {
              displayName: true,
              region: true,
              rankBand: true,
              mainRole: true,
              scheduleSummary: true,
            },
          },
          teamFinderProfile: {
            select: {
              id: true,
              visibility: true,
              preferredRoles: true,
              preferredAgents: true,
              languages: true,
              commsStyle: true,
              bio: true,
              availability: true,
            },
          },
        },
      },
    },
  });

  const acceptedConnectionUserIds = requests
    .filter((request) => request.status === ConnectionRequestStatus.ACCEPTED)
    .map((request) =>
      request.requesterId === userId ? request.recipientId : request.requesterId,
    );

  const visibleProfiles = await prisma.teamFinderProfile.findMany({
    where: {
      userId: {
        not: userId,
      },
      OR: [
        {
          visibility: VisibilitySetting.PUBLIC,
        },
        ...(acceptedConnectionUserIds.length > 0
          ? [
              {
                visibility: VisibilitySetting.CONNECTIONS_ONLY,
                userId: {
                  in: acceptedConnectionUserIds,
                },
              },
            ]
          : []),
      ],
    },
    select: {
      id: true,
      userId: true,
      visibility: true,
      preferredRoles: true,
      preferredAgents: true,
      languages: true,
      commsStyle: true,
      bio: true,
      availability: true,
      user: {
        select: {
          profile: {
            select: {
              displayName: true,
              region: true,
              rankBand: true,
              mainRole: true,
              scheduleSummary: true,
            },
          },
        },
      },
    },
  });

  const relationshipMap = getCurrentRelationshipMap(
    userId,
    requests.map((request) => ({
      id: request.id,
      requesterId: request.requesterId,
      recipientId: request.recipientId,
      status: request.status,
      message: request.message,
      updatedAt: request.updatedAt,
    })),
  );

  const viewerCompatibilityProfile = buildCompatibilityProfile(viewer);
  const candidates = visibleProfiles
    .filter((profile) => profile.user.profile != null)
    .map((profile) =>
      mapCandidateProfileSummary({
        profileId: profile.id,
        userId: profile.userId,
        visibility: profile.visibility,
        preferredRoles: profile.preferredRoles,
        preferredAgents: profile.preferredAgents,
        languages: profile.languages,
        commsStyle: profile.commsStyle,
        bio: profile.bio,
        availability: profile.availability,
        userProfile: profile.user.profile!,
      }),
    )
    .filter((candidate) => doesCandidateMatchFilters(candidate, filters.values))
    .map<TeamFinderCandidateCardData>((candidate) => ({
      ...candidate,
      compatibility: calculateCompatibilityScore(
        viewerCompatibilityProfile,
        buildCompatibilityProfile(candidate),
      ),
      relationship:
        relationshipMap.get(candidate.userId) ??
        ({
          state: "none",
        } satisfies CandidateRelationship),
    }))
    .sort((left, right) => {
      if (right.compatibility.score !== left.compatibility.score) {
        return right.compatibility.score - left.compatibility.score;
      }

      return left.displayName.localeCompare(right.displayName);
    });

  const requestWorkspaceItems = dedupeRequestWorkspaceItems(
    sortRequestsByRelationshipPriority(
      requests.filter(
        (request) =>
          request.requester.profile &&
          request.requester.teamFinderProfile &&
          request.recipient.profile &&
          request.recipient.teamFinderProfile,
      ),
    )
    .map<TeamFinderRequestWorkspaceItem>((request) => {
      const otherUser =
        request.requesterId === userId ? request.recipient : request.requester;
      const otherTeamFinderProfile = otherUser.teamFinderProfile!;
      const otherSummary = mapCandidateProfileSummary({
        profileId: otherTeamFinderProfile.id,
        userId: otherUser.id,
        visibility: otherTeamFinderProfile.visibility,
        preferredRoles: otherTeamFinderProfile.preferredRoles,
        preferredAgents: otherTeamFinderProfile.preferredAgents,
        languages: otherTeamFinderProfile.languages,
        commsStyle: otherTeamFinderProfile.commsStyle,
        bio: otherTeamFinderProfile.bio,
        availability: otherTeamFinderProfile.availability,
        userProfile: otherUser.profile!,
      });

      return {
        id: request.id,
        direction:
          request.status === ConnectionRequestStatus.ACCEPTED
            ? "accepted"
            : request.requesterId === userId
              ? "outgoing"
              : "incoming",
        status: request.status,
        message: request.message,
        createdAt: request.createdAt,
        updatedAt: request.updatedAt,
        otherPlayer: otherSummary,
        compatibility: calculateCompatibilityScore(
          viewerCompatibilityProfile,
          buildCompatibilityProfile(otherSummary),
        ),
      };
    }),
  );

  return {
    viewer,
    profileForm: {
      initialValues: buildProfileFormValues(viewer),
      availabilityPreview: formatAvailabilityLabel(viewer.availability),
    },
    filters,
    filterOptions: {
      regionOptions,
      rankBandOptions,
      roleOptions,
      languageOptions,
      agentOptions,
      commsStyleOptions,
      availabilityDayOptions,
      sessionBlockOptions,
      teamFinderVisibilityOptions,
    },
    candidates,
    incomingRequests: requestWorkspaceItems.filter(
      (item) => item.direction === "incoming" && item.status === ConnectionRequestStatus.PENDING,
    ),
    outgoingRequests: requestWorkspaceItems.filter(
      (item) => item.direction === "outgoing" && item.status === ConnectionRequestStatus.PENDING,
    ),
    activeConnections: requestWorkspaceItems.filter(
      (item) => item.direction === "accepted",
    ),
    counts: {
      candidatePool: visibleProfiles.length,
      visibleCandidates: candidates.length,
      incomingPending: requestWorkspaceItems.filter(
        (item) =>
          item.direction === "incoming" &&
          item.status === ConnectionRequestStatus.PENDING,
      ).length,
      outgoingPending: requestWorkspaceItems.filter(
        (item) =>
          item.direction === "outgoing" &&
          item.status === ConnectionRequestStatus.PENDING,
      ).length,
      activeConnections: requestWorkspaceItems.filter(
        (item) => item.direction === "accepted",
      ).length,
    },
    viewerSummary: {
      regionLabel: formatRegionLabel(viewer.region),
      rankBandLabel: formatRankBandLabel(viewer.rankBand),
      mainRoleLabel: formatRoleLabel(viewer.mainRole),
      availabilityLabel: formatAvailabilityLabel(viewer.availability),
    },
  };
}
