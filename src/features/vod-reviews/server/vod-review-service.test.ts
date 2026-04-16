import { ConnectionRequestStatus, VodReviewSourceType, VodReviewTag } from "@prisma/client";

const {
  userFindUniqueMock,
  matchFindFirstMock,
  vodReviewFindUniqueMock,
  vodReviewCreateMock,
  teamConnectionRequestFindFirstMock,
  teamConnectionRequestFindManyMock,
  vodReviewCollaboratorUpsertMock,
  vodAnnotationFindUniqueMock,
  vodAnnotationCreateMock,
  vodAnnotationUpdateMock,
} = vi.hoisted(() => ({
  userFindUniqueMock: vi.fn(),
  matchFindFirstMock: vi.fn(),
  vodReviewFindUniqueMock: vi.fn(),
  vodReviewCreateMock: vi.fn(),
  teamConnectionRequestFindFirstMock: vi.fn(),
  teamConnectionRequestFindManyMock: vi.fn(),
  vodReviewCollaboratorUpsertMock: vi.fn(),
  vodAnnotationFindUniqueMock: vi.fn(),
  vodAnnotationCreateMock: vi.fn(),
  vodAnnotationUpdateMock: vi.fn(),
}));

vi.mock("@/server/db/client", () => ({
  prisma: {
    user: {
      findUnique: userFindUniqueMock,
    },
    match: {
      findFirst: matchFindFirstMock,
      findMany: vi.fn(),
    },
    vodReview: {
      findUnique: vodReviewFindUniqueMock,
      findMany: vi.fn(),
      create: vodReviewCreateMock,
    },
    teamConnectionRequest: {
      findFirst: teamConnectionRequestFindFirstMock,
      findMany: teamConnectionRequestFindManyMock,
    },
    vodReviewCollaborator: {
      upsert: vodReviewCollaboratorUpsertMock,
      deleteMany: vi.fn(),
    },
    vodAnnotation: {
      findUnique: vodAnnotationFindUniqueMock,
      create: vodAnnotationCreateMock,
      update: vodAnnotationUpdateMock,
    },
  },
}));

import {
  createVodReviewForUser,
  getVodReviewDetailData,
  saveVodAnnotationForUser,
  shareVodReviewWithCollaborator,
  VodReviewServiceError,
} from "@/features/vod-reviews/server/vod-review-service";

describe("vod review service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates a linked review session and carries the match map into the session", async () => {
    userFindUniqueMock.mockResolvedValue({
      email: "demo@valo.local",
      profile: {
        displayName: "Demo Controller",
      },
    });
    matchFindFirstMock.mockResolvedValue({
      id: "match-1",
      map: "Ascent",
    });
    vodReviewCreateMock.mockImplementation(({ data }) => ({
      id: "review-1",
      title: data.title,
      map: data.map,
    }));

    const review = await createVodReviewForUser("user-1", {
      title: "Ascent Omen review",
      matchId: "match-1",
      map: undefined,
      sourceType: VodReviewSourceType.EXTERNAL_LINK,
      sourceUrl: "https://example.com/vod",
      durationSeconds: 1200,
    });

    expect(matchFindFirstMock).toHaveBeenCalledWith({
      where: {
        id: "match-1",
        userId: "user-1",
      },
      select: {
        id: true,
        map: true,
      },
    });
    expect(vodReviewCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          ownerId: "user-1",
          matchId: "match-1",
          map: "Ascent",
        }),
      }),
    );
    expect(review.id).toBe("review-1");
  });

  it("shares a review only with an accepted teammate connection", async () => {
    vodReviewFindUniqueMock.mockResolvedValue({
      id: "review-1",
      ownerId: "owner-user",
      collaborators: [],
    });
    teamConnectionRequestFindFirstMock.mockResolvedValue({
      id: "request-1",
      status: ConnectionRequestStatus.ACCEPTED,
    });
    vodReviewCollaboratorUpsertMock.mockResolvedValue({
      id: "collab-1",
    });

    await shareVodReviewWithCollaborator("owner-user", {
      reviewId: "review-1",
      collaboratorUserId: "teammate-user",
    });

    expect(teamConnectionRequestFindFirstMock).toHaveBeenCalledWith({
      where: {
        status: ConnectionRequestStatus.ACCEPTED,
        OR: [
          {
            requesterId: "owner-user",
            recipientId: "teammate-user",
          },
          {
            requesterId: "teammate-user",
            recipientId: "owner-user",
          },
        ],
      },
      select: {
        id: true,
      },
    });
    expect(vodReviewCollaboratorUpsertMock).toHaveBeenCalledWith({
      where: {
        reviewId_userId: {
          reviewId: "review-1",
          userId: "teammate-user",
        },
      },
      update: {
        addedByUserId: "owner-user",
      },
      create: {
        reviewId: "review-1",
        userId: "teammate-user",
        addedByUserId: "owner-user",
      },
    });
  });

  it("blocks collaborators from editing someone else's annotation", async () => {
    vodReviewFindUniqueMock.mockResolvedValue({
      id: "review-1",
      ownerId: "owner-user",
      collaborators: [{ userId: "collab-user" }],
    });
    vodAnnotationFindUniqueMock.mockResolvedValue({
      id: "annotation-1",
      reviewId: "review-1",
      authorId: "other-collab",
    });

    await expect(
      saveVodAnnotationForUser("collab-user", {
        reviewId: "review-1",
        annotationId: "annotation-1",
        timestamp: "1:24",
        timestampSeconds: 84,
        tag: VodReviewTag.COMMS,
        note: "Updated note",
      }),
    ).rejects.toBeInstanceOf(VodReviewServiceError);

    expect(vodAnnotationUpdateMock).not.toHaveBeenCalled();
  });

  it("dedupes and sorts shareable collaborators from accepted connections", async () => {
    vodReviewFindUniqueMock
      .mockResolvedValueOnce({
        id: "review-1",
        ownerId: "owner-user",
        collaborators: [],
      })
      .mockResolvedValueOnce({
        id: "review-1",
        title: "Lotus review",
        map: "Lotus",
        sourceType: VodReviewSourceType.EXTERNAL_LINK,
        sourceUrl: "https://example.com/vod",
        durationSeconds: 840,
        updatedAt: new Date("2026-03-31T10:00:00.000Z"),
        ownerId: "owner-user",
        owner: {
          email: "owner@valo.local",
          profile: {
            displayName: "Owner",
          },
        },
        match: null,
        collaborators: [],
        annotations: [],
        _count: {
          annotations: 0,
          collaborators: 0,
        },
      });
    teamConnectionRequestFindManyMock.mockResolvedValue([
      {
        requesterId: "owner-user",
        recipientId: "user-z",
        requester: {
          email: "owner@valo.local",
          profile: {
            displayName: "Owner",
          },
        },
        recipient: {
          email: "zeta@valo.local",
          profile: {
            displayName: "Zeta IGL",
          },
        },
      },
      {
        requesterId: "user-a",
        recipientId: "owner-user",
        requester: {
          email: "alpha@valo.local",
          profile: {
            displayName: "Alpha Flex",
          },
        },
        recipient: {
          email: "owner@valo.local",
          profile: {
            displayName: "Owner",
          },
        },
      },
      {
        requesterId: "owner-user",
        recipientId: "user-a",
        requester: {
          email: "owner@valo.local",
          profile: {
            displayName: "Owner",
          },
        },
        recipient: {
          email: "alpha@valo.local",
          profile: {
            displayName: "Alpha Flex",
          },
        },
      },
    ]);

    const detail = await getVodReviewDetailData("owner-user", "review-1", {});

    expect(detail.collaborators.shareable).toEqual([
      {
        userId: "user-a",
        displayName: "Alpha Flex",
      },
      {
        userId: "user-z",
        displayName: "Zeta IGL",
      },
    ]);
  });
});
