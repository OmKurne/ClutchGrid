import {
  ConnectionRequestStatus,
  VodReviewSourceType,
  VodReviewTag,
  type Prisma,
} from "@prisma/client";

import { prisma } from "@/server/db/client";

import {
  formatVodReviewSourceTypeLabel,
  formatVodReviewTagLabel,
  formatVodTimestampLabel,
  vodReviewTagOptions,
} from "../domain/constants";
import type {
  CreateVodReviewInput,
  SaveVodAnnotationInput,
  ShareVodReviewInput,
  VodReviewDetailSearchParams,
} from "../domain/review.schemas";
import { parseVodReviewDetailSearchParams } from "../domain/review.schemas";

export class VodReviewServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "VodReviewServiceError";
  }
}

interface ReviewCardRecord {
  id: string;
  title: string;
  map: string | null;
  sourceType: VodReviewSourceType;
  sourceUrl: string | null;
  durationSeconds: number | null;
  updatedAt: Date;
  ownerId: string;
  owner: {
    email: string;
    profile: {
      displayName: string;
    } | null;
  };
  match: {
    id: string;
    map: string;
    agent: string;
    startedAt: Date;
  } | null;
  _count: {
    collaborators: number;
    annotations: number;
  };
}

export interface VodReviewCardData {
  id: string;
  title: string;
  mapLabel: string;
  sourceTypeLabel: string;
  sourceUrl: string | null;
  durationLabel: string | null;
  updatedAtLabel: string;
  ownerDisplayName: string;
  matchLabel: string | null;
  collaboratorCount: number;
  annotationCount: number;
  accessMode: "owner" | "collaborator";
}

export interface VodReviewWorkspaceData {
  viewerSummary: {
    displayName: string;
  };
  createForm: {
    initialValues: {
      title: string;
      matchId: string;
      map: string;
      sourceType: VodReviewSourceType;
      sourceUrl: string;
      durationSeconds: string;
    };
    recentMatches: Array<{
      id: string;
      label: string;
      helper: string;
    }>;
  };
  ownedReviews: VodReviewCardData[];
  sharedReviews: VodReviewCardData[];
}

export interface VodReviewDetailData {
  summary: {
    id: string;
    title: string;
    mapLabel: string;
    sourceTypeLabel: string;
    sourceUrl: string | null;
    durationLabel: string | null;
    ownerDisplayName: string;
    accessMode: "owner" | "collaborator";
    matchLabel: string | null;
    annotationCount: number;
    collaboratorCount: number;
    updatedAtLabel: string;
  };
  filters: {
    selectedTag?: VodReviewTag | undefined;
    errors: string[];
    tagOptions: typeof vodReviewTagOptions;
  };
  collaborators: {
    current: Array<{
      id: string;
      userId: string;
      displayName: string;
    }>;
    shareable: Array<{
      userId: string;
      displayName: string;
    }>;
    canManage: boolean;
  };
  annotations: Array<{
    id: string;
    authorId: string;
    authorDisplayName: string;
    timestampSeconds: number;
    timestampLabel: string;
    tag: VodReviewTag;
    tagLabel: string;
    note: string;
    updatedAtLabel: string;
    canEdit: boolean;
  }>;
  annotationForm: {
    initialValues: {
      reviewId: string;
      annotationId: string;
      timestamp: string;
      tag: VodReviewTag;
      note: string;
    };
  };
}

const reviewCardSelect = {
  id: true,
  title: true,
  map: true,
  sourceType: true,
  sourceUrl: true,
  durationSeconds: true,
  updatedAt: true,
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
  match: {
    select: {
      id: true,
      map: true,
      agent: true,
      startedAt: true,
    },
  },
  _count: {
    select: {
      collaborators: true,
      annotations: true,
    },
  },
} satisfies Prisma.VodReviewSelect;

function formatDateTimeLabel(value: Date) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(value);
}

function getUserDisplayName(input: {
  email: string;
  profile: {
    displayName: string;
  } | null;
}) {
  return input.profile?.displayName ?? input.email;
}

function buildMatchLabel(match: ReviewCardRecord["match"]) {
  if (!match) {
    return null;
  }

  return `${match.map} • ${match.agent} • ${formatDateTimeLabel(match.startedAt)}`;
}

function buildUniqueConnectionOptions(
  options: Array<{
    userId: string;
    displayName: string;
  }>,
) {
  const uniqueOptionsByUserId = new Map<
    string,
    {
      userId: string;
      displayName: string;
    }
  >();

  for (const option of options) {
    if (!uniqueOptionsByUserId.has(option.userId)) {
      uniqueOptionsByUserId.set(option.userId, option);
    }
  }

  return Array.from(uniqueOptionsByUserId.values()).sort((left, right) =>
    left.displayName.localeCompare(right.displayName, "en", {
      sensitivity: "base",
    }),
  );
}

function buildReviewCard(
  review: ReviewCardRecord,
  accessMode: "owner" | "collaborator",
): VodReviewCardData {
  return {
    id: review.id,
    title: review.title,
    mapLabel: review.map ?? review.match?.map ?? "Map not set",
    sourceTypeLabel: formatVodReviewSourceTypeLabel(review.sourceType),
    sourceUrl: review.sourceUrl,
    durationLabel:
      review.durationSeconds != null
        ? formatVodTimestampLabel(review.durationSeconds)
        : null,
    updatedAtLabel: formatDateTimeLabel(review.updatedAt),
    ownerDisplayName: getUserDisplayName(review.owner),
    matchLabel: buildMatchLabel(review.match),
    collaboratorCount: review._count.collaborators,
    annotationCount: review._count.annotations,
    accessMode,
  };
}

async function getVodReviewViewer(userId: string) {
  const viewer = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      email: true,
      profile: {
        select: {
          displayName: true,
        },
      },
    },
  });

  if (!viewer?.profile) {
    throw new VodReviewServiceError("Complete onboarding before using VOD reviews.");
  }

  return {
    email: viewer.email,
    displayName: viewer.profile.displayName,
  };
}

async function getAcceptedConnectionOptions(userId: string) {
  const requests = await prisma.teamConnectionRequest.findMany({
    where: {
      status: ConnectionRequestStatus.ACCEPTED,
      OR: [{ requesterId: userId }, { recipientId: userId }],
    },
    select: {
      requesterId: true,
      recipientId: true,
      requester: {
        select: {
          email: true,
          profile: {
            select: {
              displayName: true,
            },
          },
        },
      },
      recipient: {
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
  });

  const connectionOptions = requests.map((request) => {
    if (request.requesterId === userId) {
      return {
        userId: request.recipientId,
        displayName: getUserDisplayName(request.recipient),
      };
    }

    return {
      userId: request.requesterId,
      displayName: getUserDisplayName(request.requester),
    };
  });

  return buildUniqueConnectionOptions(connectionOptions);
}

async function getAccessibleReview(userId: string, reviewId: string) {
  const review = await prisma.vodReview.findUnique({
    where: {
      id: reviewId,
    },
    select: {
      id: true,
      ownerId: true,
      collaborators: {
        select: {
          userId: true,
        },
      },
    },
  });

  if (!review) {
    throw new VodReviewServiceError("Review session not found.");
  }

  const isOwner = review.ownerId === userId;
  const isCollaborator = review.collaborators.some(
    (collaborator) => collaborator.userId === userId,
  );

  if (!isOwner && !isCollaborator) {
    throw new VodReviewServiceError(
      "You do not have access to this review session.",
    );
  }

  return {
    ...review,
    isOwner,
    isCollaborator,
  };
}

export async function getVodReviewWorkspaceData(
  userId: string,
): Promise<VodReviewWorkspaceData> {
  const viewer = await getVodReviewViewer(userId);

  const [recentMatches, ownedReviews, sharedReviews] = await Promise.all([
    prisma.match.findMany({
      where: {
        userId,
      },
      orderBy: {
        startedAt: "desc",
      },
      take: 12,
      select: {
        id: true,
        map: true,
        agent: true,
        startedAt: true,
        result: true,
      },
    }),
    prisma.vodReview.findMany({
      where: {
        ownerId: userId,
      },
      orderBy: {
        updatedAt: "desc",
      },
      take: 8,
      select: reviewCardSelect,
    }),
    prisma.vodReview.findMany({
      where: {
        collaborators: {
          some: {
            userId,
          },
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
      take: 8,
      select: reviewCardSelect,
    }),
  ]);

  return {
    viewerSummary: {
      displayName: viewer.displayName,
    },
    createForm: {
      initialValues: {
        title: "",
        matchId: "",
        map: "",
        sourceType: VodReviewSourceType.EXTERNAL_LINK,
        sourceUrl: "",
        durationSeconds: "",
      },
      recentMatches: recentMatches.map((match) => ({
        id: match.id,
        label: `${match.map} • ${match.agent}`,
        helper: `${formatDateTimeLabel(match.startedAt)} • ${match.result}`,
      })),
    },
    ownedReviews: ownedReviews.map((review) => buildReviewCard(review, "owner")),
    sharedReviews: sharedReviews.map((review) =>
      buildReviewCard(review, "collaborator"),
    ),
  };
}

export async function getVodReviewDetailData(
  userId: string,
  reviewId: string,
  searchParams: VodReviewDetailSearchParams,
): Promise<VodReviewDetailData> {
  const filters = parseVodReviewDetailSearchParams(searchParams);
  const access = await getAccessibleReview(userId, reviewId);
  const review = await prisma.vodReview.findUnique({
    where: {
      id: reviewId,
    },
    select: {
      id: true,
      title: true,
      map: true,
      sourceType: true,
      sourceUrl: true,
      durationSeconds: true,
      updatedAt: true,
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
      match: {
        select: {
          id: true,
          map: true,
          agent: true,
          startedAt: true,
        },
      },
      collaborators: {
        orderBy: {
          createdAt: "asc",
        },
        select: {
          id: true,
          userId: true,
          user: {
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
      annotations: {
        where: {
          ...(filters.selectedTag ? { tag: filters.selectedTag } : {}),
        },
        orderBy: [{ timestampSeconds: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          authorId: true,
          timestampSeconds: true,
          tag: true,
          note: true,
          createdAt: true,
          updatedAt: true,
          author: {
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
      _count: {
        select: {
          annotations: true,
          collaborators: true,
        },
      },
    },
  });

  if (!review) {
    throw new VodReviewServiceError("Review session not found.");
  }

  const acceptedConnections = access.isOwner
    ? await getAcceptedConnectionOptions(userId)
    : [];
  const existingCollaboratorIds = new Set(
    review.collaborators.map((collaborator) => collaborator.userId),
  );
  const shareableCollaborators = acceptedConnections.filter(
    (collaborator) =>
      collaborator.userId !== review.ownerId &&
      !existingCollaboratorIds.has(collaborator.userId),
  );

  return {
    summary: {
      id: review.id,
      title: review.title,
      mapLabel: review.map ?? review.match?.map ?? "Map not set",
      sourceTypeLabel: formatVodReviewSourceTypeLabel(review.sourceType),
      sourceUrl: review.sourceUrl,
      durationLabel:
        review.durationSeconds != null
          ? formatVodTimestampLabel(review.durationSeconds)
          : null,
      ownerDisplayName: getUserDisplayName(review.owner),
      accessMode: access.isOwner ? "owner" : "collaborator",
      matchLabel: buildMatchLabel(review.match),
      annotationCount: review._count.annotations,
      collaboratorCount: review._count.collaborators,
      updatedAtLabel: formatDateTimeLabel(review.updatedAt),
    },
    filters: {
      selectedTag: filters.selectedTag,
      errors: filters.errors,
      tagOptions: vodReviewTagOptions,
    },
    collaborators: {
      current: review.collaborators.map((collaborator) => ({
        id: collaborator.id,
        userId: collaborator.userId,
        displayName: getUserDisplayName(collaborator.user),
      })),
      shareable: shareableCollaborators,
      canManage: access.isOwner,
    },
    annotations: review.annotations.map((annotation) => ({
      id: annotation.id,
      authorId: annotation.authorId,
      authorDisplayName: getUserDisplayName(annotation.author),
      timestampSeconds: annotation.timestampSeconds,
      timestampLabel: formatVodTimestampLabel(annotation.timestampSeconds),
      tag: annotation.tag,
      tagLabel: formatVodReviewTagLabel(annotation.tag),
      note: annotation.note,
      updatedAtLabel: formatDateTimeLabel(annotation.updatedAt),
      canEdit: access.isOwner || annotation.authorId === userId,
    })),
    annotationForm: {
      initialValues: {
        reviewId: review.id,
        annotationId: "",
        timestamp: "",
        tag: VodReviewTag.POSITIONING,
        note: "",
      },
    },
  };
}

export async function createVodReviewForUser(
  userId: string,
  input: CreateVodReviewInput,
) {
  await getVodReviewViewer(userId);

  let linkedMatch:
    | {
        id: string;
        map: string;
      }
    | null = null;

  if (input.matchId) {
    linkedMatch = await prisma.match.findFirst({
      where: {
        id: input.matchId,
        userId,
      },
      select: {
        id: true,
        map: true,
      },
    });

    if (!linkedMatch) {
      throw new VodReviewServiceError(
        "The selected match could not be linked to this review session.",
      );
    }
  }

  return prisma.vodReview.create({
    data: {
      ownerId: userId,
      matchId: linkedMatch?.id ?? null,
      map: input.map ?? linkedMatch?.map ?? null,
      title: input.title,
      sourceType: input.sourceType,
      ...(input.sourceUrl !== undefined ? { sourceUrl: input.sourceUrl } : {}),
      ...(input.durationSeconds !== undefined
        ? { durationSeconds: input.durationSeconds }
        : {}),
      sourceMetadata: {
        createdFrom: input.matchId ? "match-linked-session" : "map-only-session",
        supportsFutureAssetPipeline: true,
      } satisfies Prisma.InputJsonValue,
    },
    select: {
      id: true,
      title: true,
    },
  });
}

export async function shareVodReviewWithCollaborator(
  userId: string,
  input: ShareVodReviewInput,
) {
  const access = await getAccessibleReview(userId, input.reviewId);

  if (!access.isOwner) {
    throw new VodReviewServiceError(
      "Only the review owner can add collaborators.",
    );
  }

  if (input.collaboratorUserId === userId) {
    throw new VodReviewServiceError(
      "You already own this review session. Share it with a teammate instead.",
    );
  }

  const acceptedConnection = await prisma.teamConnectionRequest.findFirst({
    where: {
      status: ConnectionRequestStatus.ACCEPTED,
      OR: [
        {
          requesterId: userId,
          recipientId: input.collaboratorUserId,
        },
        {
          requesterId: input.collaboratorUserId,
          recipientId: userId,
        },
      ],
    },
    select: {
      id: true,
    },
  });

  if (!acceptedConnection) {
    throw new VodReviewServiceError(
      "Share is limited to accepted teammate connections in this MVP.",
    );
  }

  return prisma.vodReviewCollaborator.upsert({
    where: {
      reviewId_userId: {
        reviewId: input.reviewId,
        userId: input.collaboratorUserId,
      },
    },
    update: {
      addedByUserId: userId,
    },
    create: {
      reviewId: input.reviewId,
      userId: input.collaboratorUserId,
      addedByUserId: userId,
    },
  });
}

export async function saveVodAnnotationForUser(
  userId: string,
  input: SaveVodAnnotationInput,
) {
  const access = await getAccessibleReview(userId, input.reviewId);

  if (input.annotationId) {
    const existingAnnotation = await prisma.vodAnnotation.findUnique({
      where: {
        id: input.annotationId,
      },
      select: {
        id: true,
        reviewId: true,
        authorId: true,
      },
    });

    if (!existingAnnotation || existingAnnotation.reviewId !== input.reviewId) {
      throw new VodReviewServiceError("The annotation you tried to edit was not found.");
    }

    if (!access.isOwner && existingAnnotation.authorId !== userId) {
      throw new VodReviewServiceError(
        "Collaborators can only edit their own notes.",
      );
    }

    return prisma.vodAnnotation.update({
      where: {
        id: existingAnnotation.id,
      },
      data: {
        timestampSeconds: input.timestampSeconds,
        tag: input.tag,
        note: input.note,
        metadata: {
          editedManually: true,
        } satisfies Prisma.InputJsonValue,
      },
      select: {
        id: true,
      },
    });
  }

  return prisma.vodAnnotation.create({
    data: {
      reviewId: input.reviewId,
      authorId: userId,
      timestampSeconds: input.timestampSeconds,
      tag: input.tag,
      note: input.note,
      metadata: {
        createdManually: true,
      } satisfies Prisma.InputJsonValue,
    },
    select: {
      id: true,
    },
  });
}
