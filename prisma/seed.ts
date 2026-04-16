import {
  ConnectionRequestStatus,
  CredentialStatus,
  GameProvider,
  LinkedAccountStatus,
  MatchImportSourceKind,
  MatchResult,
  PrismaClient,
  QueueType,
  RankBand,
  Region,
  SyncLogLevel,
  SyncRunStatus,
  SyncTrigger,
  TournamentEntryType,
  TournamentMatchStatus,
  TournamentStatus,
  UserRole,
  ValorantRole,
  VisibilitySetting,
  VodReviewSourceType,
  VodReviewTag,
} from "@prisma/client";

import { hashPassword } from "../src/features/auth/server/password";
import { curatedMapCompTemplates } from "../src/features/composition-lab/domain/knowledge-base";
import { sealCredentialBundle } from "../src/features/game-accounts/server/credential-vault";

const prisma = new PrismaClient();

async function upsertTournamentByOwnerAndTitle(input: {
  ownerId: string;
  title: string;
  description?: string;
  region: Region;
  scheduledAt: Date;
  size: number;
  minimumEligibleRank?: RankBand;
  maximumEligibleRank?: RankBand;
  status: TournamentStatus;
}) {
  const existingTournament = await prisma.tournament.findFirst({
    where: {
      ownerId: input.ownerId,
      title: input.title,
    },
    select: {
      id: true,
    },
  });

  if (existingTournament) {
    return prisma.tournament.update({
      where: {
        id: existingTournament.id,
      },
      data: {
        region: input.region,
        scheduledAt: input.scheduledAt,
        size: input.size,
        minimumEligibleRank: input.minimumEligibleRank ?? null,
        maximumEligibleRank: input.maximumEligibleRank ?? null,
        status: input.status,
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
      },
    });
  }

  return prisma.tournament.create({
    data: input,
  });
}

async function resetTournamentField(tournamentId: string) {
  await prisma.tournamentMatch.deleteMany({
    where: {
      tournamentId,
    },
  });

  await prisma.tournamentTeam.deleteMany({
    where: {
      tournamentId,
    },
  });
}

async function upsertVodReviewByOwnerAndTitle(input: {
  ownerId: string;
  matchId?: string;
  map?: string;
  title: string;
  sourceType: VodReviewSourceType;
  sourceUrl?: string;
  durationSeconds?: number;
}) {
  const existingReview = await prisma.vodReview.findFirst({
    where: {
      ownerId: input.ownerId,
      title: input.title,
    },
    select: {
      id: true,
    },
  });

  if (existingReview) {
    return prisma.vodReview.update({
      where: {
        id: existingReview.id,
      },
      data: {
        title: input.title,
        sourceType: input.sourceType,
        ...(input.matchId !== undefined ? { matchId: input.matchId } : {}),
        ...(input.map !== undefined ? { map: input.map } : {}),
        ...(input.sourceUrl !== undefined ? { sourceUrl: input.sourceUrl } : {}),
        ...(input.durationSeconds !== undefined
          ? { durationSeconds: input.durationSeconds }
          : {}),
        sourceMetadata: {
          seeded: true,
          supportsFutureAssetPipeline: true,
        },
      },
    });
  }

  return prisma.vodReview.create({
    data: {
      ownerId: input.ownerId,
      title: input.title,
      sourceType: input.sourceType,
      ...(input.matchId !== undefined ? { matchId: input.matchId } : {}),
      ...(input.map !== undefined ? { map: input.map } : {}),
      ...(input.sourceUrl !== undefined ? { sourceUrl: input.sourceUrl } : {}),
      ...(input.durationSeconds !== undefined
        ? { durationSeconds: input.durationSeconds }
        : {}),
      sourceMetadata: {
        seeded: true,
        supportsFutureAssetPipeline: true,
      },
    },
  });
}

async function resetVodReviewData(reviewId: string) {
  await prisma.vodAnnotation.deleteMany({
    where: {
      reviewId,
    },
  });

  await prisma.vodReviewCollaborator.deleteMany({
    where: {
      reviewId,
    },
  });
}

async function main() {
  const demoPasswordHash = await hashPassword("DemoPass123");
  const pendingPasswordHash = await hashPassword("PendingPass123");

  const onboardedUser = await prisma.user.upsert({
    where: {
      email: "demo@valo.local",
    },
    update: {
      role: UserRole.ADMIN,
      passwordHash: demoPasswordHash,
      lastSignedInAt: new Date(),
    },
    create: {
      email: "demo@valo.local",
      role: UserRole.ADMIN,
      passwordHash: demoPasswordHash,
      lastSignedInAt: new Date(),
    },
  });

  await prisma.userProfile.upsert({
    where: {
      userId: onboardedUser.id,
    },
    update: {
      displayName: "Demo Controller",
      region: Region.AP,
      rankBand: RankBand.GOLD,
      mainRole: ValorantRole.CONTROLLER,
      preferredAgents: ["Omen", "Brimstone", "Viper"],
      languages: ["English", "Hindi"],
      weeklyGoals: ["Improve map pool discipline", "Review lost eco rounds"],
      improvementFocuses: ["map_discipline", "round_review_habits"],
      improvementFocusNote: "Tighten weak-map discipline without losing the review habit.",
      playStyleNotes: "Calm defaults with utility-first mid rounds.",
      scheduleSummary: "Tue/Thu 8-10 PM IST, weekends open for VOD review.",
      onboardingCompletedAt: new Date(),
    },
    create: {
      userId: onboardedUser.id,
      displayName: "Demo Controller",
      region: Region.AP,
      rankBand: RankBand.GOLD,
      mainRole: ValorantRole.CONTROLLER,
      preferredAgents: ["Omen", "Brimstone", "Viper"],
      languages: ["English", "Hindi"],
      weeklyGoals: ["Improve map pool discipline", "Review lost eco rounds"],
      improvementFocuses: ["map_discipline", "round_review_habits"],
      improvementFocusNote: "Tighten weak-map discipline without losing the review habit.",
      playStyleNotes: "Calm defaults with utility-first mid rounds.",
      scheduleSummary: "Tue/Thu 8-10 PM IST, weekends open for VOD review.",
      onboardingCompletedAt: new Date(),
    },
  });

  await prisma.user.upsert({
    where: {
      email: "pending@valo.local",
    },
    update: {
      role: UserRole.USER,
      passwordHash: pendingPasswordHash,
      lastSignedInAt: new Date(),
    },
    create: {
      email: "pending@valo.local",
      role: UserRole.USER,
      passwordHash: pendingPasswordHash,
      lastSignedInAt: new Date(),
    },
  });

  const anchorUser = await prisma.user.upsert({
    where: {
      email: "anchor@valo.local",
    },
    update: {
      role: UserRole.ADMIN,
      passwordHash: demoPasswordHash,
      lastSignedInAt: new Date(),
    },
    create: {
      email: "anchor@valo.local",
      role: UserRole.ADMIN,
      passwordHash: demoPasswordHash,
      lastSignedInAt: new Date(),
    },
  });

  await prisma.userProfile.upsert({
    where: {
      userId: anchorUser.id,
    },
    update: {
      displayName: "Anchor Sentinel",
      region: Region.AP,
      rankBand: RankBand.PLATINUM,
      mainRole: ValorantRole.SENTINEL,
      preferredAgents: ["Cypher", "Killjoy", "Vyse"],
      languages: ["English", "Hindi"],
      weeklyGoals: ["Improve communication clarity", "Review lost rounds consistently"],
      improvementFocuses: ["communication", "round_review_habits"],
      improvementFocusNote: "Keep comms clean enough that review clips stay easy to tag.",
      playStyleNotes: "Patient anchor who prefers structured mid-round setups.",
      scheduleSummary: "Thu/Fri 9-11 PM IST, Sat evening blocks.",
      onboardingCompletedAt: new Date(),
    },
    create: {
      userId: anchorUser.id,
      displayName: "Anchor Sentinel",
      region: Region.AP,
      rankBand: RankBand.PLATINUM,
      mainRole: ValorantRole.SENTINEL,
      preferredAgents: ["Cypher", "Killjoy", "Vyse"],
      languages: ["English", "Hindi"],
      weeklyGoals: ["Improve communication clarity", "Review lost rounds consistently"],
      improvementFocuses: ["communication", "round_review_habits"],
      improvementFocusNote: "Keep comms clean enough that review clips stay easy to tag.",
      playStyleNotes: "Patient anchor who prefers structured mid-round setups.",
      scheduleSummary: "Thu/Fri 9-11 PM IST, Sat evening blocks.",
      onboardingCompletedAt: new Date(),
    },
  });

  const entryUser = await prisma.user.upsert({
    where: {
      email: "entry@valo.local",
    },
    update: {
      role: UserRole.ADMIN,
      passwordHash: demoPasswordHash,
      lastSignedInAt: new Date(),
    },
    create: {
      email: "entry@valo.local",
      role: UserRole.ADMIN,
      passwordHash: demoPasswordHash,
      lastSignedInAt: new Date(),
    },
  });

  await prisma.userProfile.upsert({
    where: {
      userId: entryUser.id,
    },
    update: {
      displayName: "Entry Pair",
      region: Region.AP,
      rankBand: RankBand.GOLD,
      mainRole: ValorantRole.DUELIST,
      preferredAgents: ["Raze", "Jett", "Phoenix"],
      languages: ["English"],
      weeklyGoals: ["Reduce first deaths", "Sharpen agent comfort"],
      improvementFocuses: ["first_deaths", "agent_pool"],
      improvementFocusNote: "Protect the entry role by narrowing the ranked pool this week.",
      playStyleNotes: "Fast tempo entry player who benefits from calm comms around executes.",
      scheduleSummary: "Thu/Sat 8-11 PM IST.",
      onboardingCompletedAt: new Date(),
    },
    create: {
      userId: entryUser.id,
      displayName: "Entry Pair",
      region: Region.AP,
      rankBand: RankBand.GOLD,
      mainRole: ValorantRole.DUELIST,
      preferredAgents: ["Raze", "Jett", "Phoenix"],
      languages: ["English"],
      weeklyGoals: ["Reduce first deaths", "Sharpen agent comfort"],
      improvementFocuses: ["first_deaths", "agent_pool"],
      improvementFocusNote: "Protect the entry role by narrowing the ranked pool this week.",
      playStyleNotes: "Fast tempo entry player who benefits from calm comms around executes.",
      scheduleSummary: "Thu/Sat 8-11 PM IST.",
      onboardingCompletedAt: new Date(),
    },
  });

  const iglUser = await prisma.user.upsert({
    where: {
      email: "igl@valo.local",
    },
    update: {
      role: UserRole.USER,
      passwordHash: demoPasswordHash,
      lastSignedInAt: new Date(),
    },
    create: {
      email: "igl@valo.local",
      role: UserRole.USER,
      passwordHash: demoPasswordHash,
      lastSignedInAt: new Date(),
    },
  });

  await prisma.userProfile.upsert({
    where: {
      userId: iglUser.id,
    },
    update: {
      displayName: "Mid-Round IGL",
      region: Region.AP,
      rankBand: RankBand.GOLD,
      mainRole: ValorantRole.INITIATOR,
      preferredAgents: ["Sova", "Skye", "Breach"],
      languages: ["English", "Hindi"],
      weeklyGoals: ["Tighten utility usage", "Improve communication clarity"],
      improvementFocuses: ["utility_usage", "communication"],
      improvementFocusNote: "Keep utility timing and comm timing locked together.",
      playStyleNotes: "Initiator flex who likes setting the pace and reviewing rounds after sessions.",
      scheduleSummary: "Tue/Thu 8-10 PM IST, Sunday review block.",
      onboardingCompletedAt: new Date(),
    },
    create: {
      userId: iglUser.id,
      displayName: "Mid-Round IGL",
      region: Region.AP,
      rankBand: RankBand.GOLD,
      mainRole: ValorantRole.INITIATOR,
      preferredAgents: ["Sova", "Skye", "Breach"],
      languages: ["English", "Hindi"],
      weeklyGoals: ["Tighten utility usage", "Improve communication clarity"],
      improvementFocuses: ["utility_usage", "communication"],
      improvementFocusNote: "Keep utility timing and comm timing locked together.",
      playStyleNotes: "Initiator flex who likes setting the pace and reviewing rounds after sessions.",
      scheduleSummary: "Tue/Thu 8-10 PM IST, Sunday review block.",
      onboardingCompletedAt: new Date(),
    },
  });

  await prisma.linkedGameAccount.upsert({
    where: {
      provider_providerAccountId: {
        provider: GameProvider.MANUAL_IMPORT,
        providerAccountId: "manual-demo-account",
      },
    },
    update: {
      displayName: "Manual Import Demo",
      region: Region.AP,
      status: LinkedAccountStatus.LINKED,
      consentedAt: new Date(),
    },
    create: {
      userId: onboardedUser.id,
      provider: GameProvider.MANUAL_IMPORT,
      providerAccountId: "manual-demo-account",
      displayName: "Manual Import Demo",
      region: Region.AP,
      status: LinkedAccountStatus.LINKED,
      consentedAt: new Date(),
    },
  });

  const mockLinkedAccount = await prisma.linkedGameAccount.upsert({
    where: {
      provider_providerAccountId: {
        provider: GameProvider.MOCK_RIOT,
        providerAccountId: "mock-riot:AP:demo#DEV",
      },
    },
    update: {
      displayName: "Demo#DEV",
      region: Region.AP,
      status: LinkedAccountStatus.LINKED,
      consentedAt: new Date(),
      lastSyncedAt: new Date("2026-03-29T18:30:00.000Z"),
      lastSyncCursor: "page-5",
    },
    create: {
      userId: onboardedUser.id,
      provider: GameProvider.MOCK_RIOT,
      providerAccountId: "mock-riot:AP:demo#DEV",
      displayName: "Demo#DEV",
      region: Region.AP,
      status: LinkedAccountStatus.LINKED,
      consentedAt: new Date(),
      lastSyncedAt: new Date("2026-03-29T18:30:00.000Z"),
      lastSyncCursor: "page-5",
    },
  });

  const sealedMockCredential = sealCredentialBundle({
    accessToken: "mock_access_seed_token_123456",
    refreshToken: "mock_refresh_seed_token_654321",
    scopes: ["match-history:read"],
  });

  await prisma.linkedGameAccountCredential.upsert({
    where: {
      linkedGameAccountId: mockLinkedAccount.id,
    },
    update: {
      status: CredentialStatus.ACTIVE,
      encryptedAccessToken: sealedMockCredential.encryptedAccessToken ?? null,
      encryptedRefreshToken: sealedMockCredential.encryptedRefreshToken ?? null,
      tokenPreview: sealedMockCredential.tokenPreview ?? null,
      scopes: sealedMockCredential.scopes,
      lastValidatedAt: new Date("2026-03-29T18:30:00.000Z"),
    },
    create: {
      linkedGameAccountId: mockLinkedAccount.id,
      status: CredentialStatus.ACTIVE,
      encryptedAccessToken: sealedMockCredential.encryptedAccessToken ?? null,
      encryptedRefreshToken: sealedMockCredential.encryptedRefreshToken ?? null,
      tokenPreview: sealedMockCredential.tokenPreview ?? null,
      scopes: sealedMockCredential.scopes,
      lastValidatedAt: new Date("2026-03-29T18:30:00.000Z"),
    },
  });

  const manualDemoMatch = await prisma.match.upsert({
    where: {
      userId_provider_sourceMatchKey: {
        userId: onboardedUser.id,
        provider: GameProvider.MANUAL_IMPORT,
        sourceMatchKey: "manual-ascent-2026-03-28-1",
      },
    },
    update: {
      linkedGameAccountId: (
        await prisma.linkedGameAccount.findUniqueOrThrow({
          where: {
            provider_providerAccountId: {
              provider: GameProvider.MANUAL_IMPORT,
              providerAccountId: "manual-demo-account",
            },
          },
        })
      ).id,
      sourceKind: MatchImportSourceKind.MANUAL_UPLOAD,
      externalMatchId: "manual-ascent-2026-03-28-1",
      startedAt: new Date("2026-03-28T14:15:00.000Z"),
      map: "Ascent",
      agent: "Omen",
      queueType: QueueType.COMPETITIVE,
      result: MatchResult.WIN,
      scoreFor: 13,
      scoreAgainst: 9,
      kills: 21,
      deaths: 14,
      assists: 11,
      averageCombatScore: 228,
      headshotPercentage: 26.4,
    },
    create: {
      userId: onboardedUser.id,
      linkedGameAccountId: (
        await prisma.linkedGameAccount.findUniqueOrThrow({
          where: {
            provider_providerAccountId: {
              provider: GameProvider.MANUAL_IMPORT,
              providerAccountId: "manual-demo-account",
            },
          },
        })
      ).id,
      provider: GameProvider.MANUAL_IMPORT,
      sourceKind: MatchImportSourceKind.MANUAL_UPLOAD,
      sourceMatchKey: "manual-ascent-2026-03-28-1",
      externalMatchId: "manual-ascent-2026-03-28-1",
      startedAt: new Date("2026-03-28T14:15:00.000Z"),
      map: "Ascent",
      agent: "Omen",
      queueType: QueueType.COMPETITIVE,
      result: MatchResult.WIN,
      scoreFor: 13,
      scoreAgainst: 9,
      kills: 21,
      deaths: 14,
      assists: 11,
      averageCombatScore: 228,
      headshotPercentage: 26.4,
    },
  });

  const mockDemoMatch = await prisma.match.upsert({
    where: {
      userId_provider_sourceMatchKey: {
        userId: onboardedUser.id,
        provider: GameProvider.MOCK_RIOT,
        sourceMatchKey: "mock:mock-riot:AP:demo#DEV:0",
      },
    },
    update: {
      linkedGameAccountId: mockLinkedAccount.id,
      sourceKind: MatchImportSourceKind.MOCK_SYNC,
      externalMatchId: "mock:mock-riot:AP:demo#DEV:0",
      startedAt: new Date("2026-03-29T18:00:00.000Z"),
      map: "Lotus",
      agent: "Jett",
      queueType: QueueType.COMPETITIVE,
      result: MatchResult.LOSS,
      scoreFor: 10,
      scoreAgainst: 13,
      kills: 18,
      deaths: 17,
      assists: 6,
      averageCombatScore: 214,
      headshotPercentage: 23.8,
    },
    create: {
      userId: onboardedUser.id,
      linkedGameAccountId: mockLinkedAccount.id,
      provider: GameProvider.MOCK_RIOT,
      sourceKind: MatchImportSourceKind.MOCK_SYNC,
      sourceMatchKey: "mock:mock-riot:AP:demo#DEV:0",
      externalMatchId: "mock:mock-riot:AP:demo#DEV:0",
      startedAt: new Date("2026-03-29T18:00:00.000Z"),
      map: "Lotus",
      agent: "Jett",
      queueType: QueueType.COMPETITIVE,
      result: MatchResult.LOSS,
      scoreFor: 10,
      scoreAgainst: 13,
      kills: 18,
      deaths: 17,
      assists: 6,
      averageCombatScore: 214,
      headshotPercentage: 23.8,
    },
  });

  const manualSyncRun = await prisma.gameAccountSyncRun.upsert({
    where: {
      linkedGameAccountId_idempotencyKey: {
        linkedGameAccountId: (
          await prisma.linkedGameAccount.findUniqueOrThrow({
            where: {
              provider_providerAccountId: {
                provider: GameProvider.MANUAL_IMPORT,
                providerAccountId: "manual-demo-account",
              },
            },
          })
        ).id,
        idempotencyKey: "seed-manual-import",
      },
    },
    update: {
      requestedByUserId: onboardedUser.id,
      trigger: SyncTrigger.MANUAL,
      status: SyncRunStatus.SUCCEEDED,
      attemptNumber: 1,
      importedMatchCount: 1,
      finishedAt: new Date("2026-03-28T16:02:00.000Z"),
    },
    create: {
      linkedGameAccountId: (
        await prisma.linkedGameAccount.findUniqueOrThrow({
          where: {
            provider_providerAccountId: {
              provider: GameProvider.MANUAL_IMPORT,
              providerAccountId: "manual-demo-account",
            },
          },
        })
      ).id,
      requestedByUserId: onboardedUser.id,
      trigger: SyncTrigger.MANUAL,
      status: SyncRunStatus.SUCCEEDED,
      attemptNumber: 1,
      idempotencyKey: "seed-manual-import",
      startedAt: new Date("2026-03-28T16:00:00.000Z"),
      finishedAt: new Date("2026-03-28T16:02:00.000Z"),
      importedMatchCount: 1,
    },
  });

  const mockSyncRun = await prisma.gameAccountSyncRun.upsert({
    where: {
      linkedGameAccountId_idempotencyKey: {
        linkedGameAccountId: mockLinkedAccount.id,
        idempotencyKey: "seed-mock-sync",
      },
    },
    update: {
      requestedByUserId: onboardedUser.id,
      trigger: SyncTrigger.MANUAL,
      status: SyncRunStatus.SUCCEEDED,
      attemptNumber: 1,
      importedMatchCount: 1,
      sourceCursor: "page-0",
      finishedAt: new Date("2026-03-29T18:30:00.000Z"),
    },
    create: {
      linkedGameAccountId: mockLinkedAccount.id,
      requestedByUserId: onboardedUser.id,
      trigger: SyncTrigger.MANUAL,
      status: SyncRunStatus.SUCCEEDED,
      attemptNumber: 1,
      idempotencyKey: "seed-mock-sync",
      sourceCursor: "page-0",
      startedAt: new Date("2026-03-29T18:28:00.000Z"),
      finishedAt: new Date("2026-03-29T18:30:00.000Z"),
      importedMatchCount: 1,
    },
  });

  await prisma.gameAccountSyncLog.deleteMany({
    where: {
      syncRunId: {
        in: [manualSyncRun.id, mockSyncRun.id],
      },
    },
  });

  await prisma.gameAccountSyncLog.createMany({
    data: [
      {
        syncRunId: manualSyncRun.id,
        level: SyncLogLevel.INFO,
        eventCode: "manual_payload_validated",
        message: "Manual import payload passed schema validation.",
      },
      {
        syncRunId: manualSyncRun.id,
        level: SyncLogLevel.INFO,
        eventCode: "sync_completed",
        message: "Import completed and match provenance was recorded.",
      },
      {
        syncRunId: mockSyncRun.id,
        level: SyncLogLevel.INFO,
        eventCode: "mock_sync_authenticated",
        message: "Mock Riot credential was decrypted and accepted for sync.",
      },
      {
        syncRunId: mockSyncRun.id,
        level: SyncLogLevel.INFO,
        eventCode: "sync_completed",
        message: "Import completed and match provenance was recorded.",
      },
    ],
  });

  await prisma.matchImportRecord.upsert({
    where: {
      syncRunId_sourceMatchKey: {
        syncRunId: manualSyncRun.id,
        sourceMatchKey: "manual-ascent-2026-03-28-1",
      },
    },
    update: {
      matchId: manualDemoMatch.id,
      linkedGameAccountId: (
        await prisma.linkedGameAccount.findUniqueOrThrow({
          where: {
            provider_providerAccountId: {
              provider: GameProvider.MANUAL_IMPORT,
              providerAccountId: "manual-demo-account",
            },
          },
        })
      ).id,
      sourceKind: MatchImportSourceKind.MANUAL_UPLOAD,
      payloadHash: "seed-manual-payload-hash",
      sourceCapturedAt: new Date("2026-03-28T16:00:00.000Z"),
    },
    create: {
      syncRunId: manualSyncRun.id,
      matchId: manualDemoMatch.id,
      linkedGameAccountId: (
        await prisma.linkedGameAccount.findUniqueOrThrow({
          where: {
            provider_providerAccountId: {
              provider: GameProvider.MANUAL_IMPORT,
              providerAccountId: "manual-demo-account",
            },
          },
        })
      ).id,
      sourceKind: MatchImportSourceKind.MANUAL_UPLOAD,
      sourceMatchKey: "manual-ascent-2026-03-28-1",
      payloadHash: "seed-manual-payload-hash",
      sourceCapturedAt: new Date("2026-03-28T16:00:00.000Z"),
    },
  });

  await prisma.matchImportRecord.upsert({
    where: {
      syncRunId_sourceMatchKey: {
        syncRunId: mockSyncRun.id,
        sourceMatchKey: "mock:mock-riot:AP:demo#DEV:0",
      },
    },
    update: {
      matchId: mockDemoMatch.id,
      linkedGameAccountId: mockLinkedAccount.id,
      sourceKind: MatchImportSourceKind.MOCK_SYNC,
      payloadHash: "seed-mock-payload-hash",
      sourceCapturedAt: new Date("2026-03-29T18:10:00.000Z"),
    },
    create: {
      syncRunId: mockSyncRun.id,
      matchId: mockDemoMatch.id,
      linkedGameAccountId: mockLinkedAccount.id,
      sourceKind: MatchImportSourceKind.MOCK_SYNC,
      sourceMatchKey: "mock:mock-riot:AP:demo#DEV:0",
      payloadHash: "seed-mock-payload-hash",
      sourceCapturedAt: new Date("2026-03-29T18:10:00.000Z"),
    },
  });

  await prisma.teamFinderProfile.upsert({
    where: {
      userId: onboardedUser.id,
    },
    update: {
      visibility: VisibilitySetting.PUBLIC,
      preferredRoles: [ValorantRole.CONTROLLER, ValorantRole.FLEX],
      preferredAgents: ["Omen", "Viper"],
      languages: ["English", "Hindi"],
      commsStyle: "Calm and concise",
      bio: "Looking for disciplined duo or trio sessions.",
      availability: {
        days: ["TUE", "THU", "SAT"],
        sessionBlocks: ["EVENING"],
      },
    },
    create: {
      userId: onboardedUser.id,
      visibility: VisibilitySetting.PUBLIC,
      preferredRoles: [ValorantRole.CONTROLLER, ValorantRole.FLEX],
      preferredAgents: ["Omen", "Viper"],
      languages: ["English", "Hindi"],
      commsStyle: "Calm and concise",
      bio: "Looking for disciplined duo or trio sessions.",
      availability: {
        days: ["TUE", "THU", "SAT"],
        sessionBlocks: ["EVENING"],
      },
    },
  });

  await prisma.teamFinderProfile.upsert({
    where: {
      userId: anchorUser.id,
    },
    update: {
      visibility: VisibilitySetting.PUBLIC,
      preferredRoles: [ValorantRole.SENTINEL, ValorantRole.FLEX],
      preferredAgents: ["Cypher", "Killjoy", "Vyse"],
      languages: ["English", "Hindi"],
      commsStyle: "Structured IGL-friendly",
      bio: "Looking for controller or initiator duo partners for ranked blocks.",
      availability: {
        days: ["THU", "FRI", "SAT"],
        sessionBlocks: ["EVENING"],
      },
    },
    create: {
      userId: anchorUser.id,
      visibility: VisibilitySetting.PUBLIC,
      preferredRoles: [ValorantRole.SENTINEL, ValorantRole.FLEX],
      preferredAgents: ["Cypher", "Killjoy", "Vyse"],
      languages: ["English", "Hindi"],
      commsStyle: "Structured IGL-friendly",
      bio: "Looking for controller or initiator duo partners for ranked blocks.",
      availability: {
        days: ["THU", "FRI", "SAT"],
        sessionBlocks: ["EVENING"],
      },
    },
  });

  await prisma.teamFinderProfile.upsert({
    where: {
      userId: entryUser.id,
    },
    update: {
      visibility: VisibilitySetting.PUBLIC,
      preferredRoles: [ValorantRole.DUELIST],
      preferredAgents: ["Raze", "Jett", "Phoenix"],
      languages: ["English"],
      commsStyle: "High-energy comms",
      bio: "Fast-entry ranked player looking for patient utility support.",
      availability: {
        days: ["THU", "SAT"],
        sessionBlocks: ["EVENING", "LATE_NIGHT"],
      },
    },
    create: {
      userId: entryUser.id,
      visibility: VisibilitySetting.PUBLIC,
      preferredRoles: [ValorantRole.DUELIST],
      preferredAgents: ["Raze", "Jett", "Phoenix"],
      languages: ["English"],
      commsStyle: "High-energy comms",
      bio: "Fast-entry ranked player looking for patient utility support.",
      availability: {
        days: ["THU", "SAT"],
        sessionBlocks: ["EVENING", "LATE_NIGHT"],
      },
    },
  });

  await prisma.teamFinderProfile.upsert({
    where: {
      userId: iglUser.id,
    },
    update: {
      visibility: VisibilitySetting.CONNECTIONS_ONLY,
      preferredRoles: [ValorantRole.INITIATOR, ValorantRole.FLEX],
      preferredAgents: ["Sova", "Skye", "Breach"],
      languages: ["English", "Hindi"],
      commsStyle: "Review-first sessions",
      bio: "Small-group player who likes VOD review and utility planning after sets.",
      availability: {
        days: ["TUE", "THU", "SUN"],
        sessionBlocks: ["EVENING"],
      },
    },
    create: {
      userId: iglUser.id,
      visibility: VisibilitySetting.CONNECTIONS_ONLY,
      preferredRoles: [ValorantRole.INITIATOR, ValorantRole.FLEX],
      preferredAgents: ["Sova", "Skye", "Breach"],
      languages: ["English", "Hindi"],
      commsStyle: "Review-first sessions",
      bio: "Small-group player who likes VOD review and utility planning after sets.",
      availability: {
        days: ["TUE", "THU", "SUN"],
        sessionBlocks: ["EVENING"],
      },
    },
  });

  await prisma.teamConnectionRequest.upsert({
    where: {
      requesterId_recipientId: {
        requesterId: iglUser.id,
        recipientId: onboardedUser.id,
      },
    },
    update: {
      status: ConnectionRequestStatus.ACCEPTED,
      message: "Already running review-heavy duo sessions and open to more ranked blocks.",
    },
    create: {
      requesterId: iglUser.id,
      recipientId: onboardedUser.id,
      status: ConnectionRequestStatus.ACCEPTED,
      message: "Already running review-heavy duo sessions and open to more ranked blocks.",
    },
  });

  await prisma.teamConnectionRequest.upsert({
    where: {
      requesterId_recipientId: {
        requesterId: entryUser.id,
        recipientId: onboardedUser.id,
      },
    },
    update: {
      status: ConnectionRequestStatus.PENDING,
      message: "Up for Thu/Sat AP ranked blocks if you want a fast-entry duo.",
    },
    create: {
      requesterId: entryUser.id,
      recipientId: onboardedUser.id,
      status: ConnectionRequestStatus.PENDING,
      message: "Up for Thu/Sat AP ranked blocks if you want a fast-entry duo.",
    },
  });

  const organizerTournament = await upsertTournamentByOwnerAndTitle({
    ownerId: onboardedUser.id,
    title: "AP Solo Sprint",
    description:
      "Lightweight AP tournament for ranked improvers who want a small single-elimination bracket.",
    region: Region.AP,
    scheduledAt: new Date("2026-04-05T13:30:00.000Z"),
    size: 8,
    minimumEligibleRank: RankBand.SILVER,
    maximumEligibleRank: RankBand.PLATINUM,
    status: TournamentStatus.REGISTRATION_OPEN,
  });

  await resetTournamentField(organizerTournament.id);

  await prisma.tournamentTeam.create({
    data: {
      tournamentId: organizerTournament.id,
      name: "Demo Controller",
      entryType: TournamentEntryType.SOLO,
      captainUserId: onboardedUser.id,
      registrationInGameName: "Demo#CTRL",
      registrationCurrentRank: RankBand.GOLD,
      registrationPeakRank: RankBand.PLATINUM,
      members: {
        create: [
          {
            userId: onboardedUser.id,
            displayName: "Demo#CTRL",
          },
        ],
      },
    },
  });

  await prisma.tournamentTeam.create({
    data: {
      tournamentId: organizerTournament.id,
      name: "Utility School",
      entryType: TournamentEntryType.TEAM,
      captainUserId: iglUser.id,
      registrationInGameName: "IGL#MID",
      registrationCurrentRank: RankBand.GOLD,
      registrationPeakRank: RankBand.PLATINUM,
      members: {
        create: [
          {
            userId: iglUser.id,
            displayName: "IGL#MID",
          },
          {
            displayName: "Flash Caller",
          },
        ],
      },
    },
  });

  await prisma.tournamentTeam.create({
    data: {
      tournamentId: organizerTournament.id,
      name: "Anchor Sentinel",
      entryType: TournamentEntryType.SOLO,
      captainUserId: anchorUser.id,
      registrationInGameName: "Anchor#LOCK",
      registrationCurrentRank: RankBand.PLATINUM,
      registrationPeakRank: RankBand.DIAMOND,
      members: {
        create: [
          {
            userId: anchorUser.id,
            displayName: "Anchor#LOCK",
          },
        ],
      },
    },
  });

  const discoverableTournament = await upsertTournamentByOwnerAndTitle({
    ownerId: entryUser.id,
    title: "Late Night Ladder Cup",
    description:
      "Late-night single-elim bracket for flexible duos and solo players.",
    region: Region.AP,
    scheduledAt: new Date("2026-04-06T15:30:00.000Z"),
    size: 4,
    maximumEligibleRank: RankBand.DIAMOND,
    status: TournamentStatus.REGISTRATION_OPEN,
  });

  await resetTournamentField(discoverableTournament.id);

  await prisma.tournamentTeam.create({
    data: {
      tournamentId: discoverableTournament.id,
      name: "Mid-Round IGL",
      entryType: TournamentEntryType.SOLO,
      captainUserId: iglUser.id,
      registrationInGameName: "IGL#MID",
      registrationCurrentRank: RankBand.GOLD,
      registrationPeakRank: RankBand.PLATINUM,
      members: {
        create: [
          {
            userId: iglUser.id,
            displayName: "IGL#MID",
          },
        ],
      },
    },
  });

  await prisma.tournamentTeam.create({
    data: {
      tournamentId: discoverableTournament.id,
      name: "Anchor Sentinel",
      entryType: TournamentEntryType.SOLO,
      captainUserId: anchorUser.id,
      registrationInGameName: "Anchor#LOCK",
      registrationCurrentRank: RankBand.PLATINUM,
      registrationPeakRank: RankBand.DIAMOND,
      members: {
        create: [
          {
            userId: anchorUser.id,
            displayName: "Anchor#LOCK",
          },
        ],
      },
    },
  });

  const participantTournament = await upsertTournamentByOwnerAndTitle({
    ownerId: anchorUser.id,
    title: "Weekend Community Bracket",
    description:
      "Community bracket with organizer review enabled for result corrections.",
    region: Region.AP,
    scheduledAt: new Date("2026-04-07T13:00:00.000Z"),
    size: 4,
    minimumEligibleRank: RankBand.GOLD,
    maximumEligibleRank: RankBand.PLATINUM,
    status: TournamentStatus.IN_PROGRESS,
  });

  await resetTournamentField(participantTournament.id);

  const participantOwnerEntrant = await prisma.tournamentTeam.create({
    data: {
      tournamentId: participantTournament.id,
      name: "Anchor Sentinel",
      entryType: TournamentEntryType.SOLO,
      captainUserId: anchorUser.id,
      registrationInGameName: "Anchor#LOCK",
      registrationCurrentRank: RankBand.PLATINUM,
      registrationPeakRank: RankBand.DIAMOND,
      seed: 1,
      members: {
        create: [
          {
            userId: anchorUser.id,
            displayName: "Anchor#LOCK",
          },
        ],
      },
    },
  });

  const participantDemoEntrant = await prisma.tournamentTeam.create({
    data: {
      tournamentId: participantTournament.id,
      name: "Demo Controller",
      entryType: TournamentEntryType.SOLO,
      captainUserId: onboardedUser.id,
      registrationInGameName: "Demo#CTRL",
      registrationCurrentRank: RankBand.GOLD,
      registrationPeakRank: RankBand.PLATINUM,
      seed: 2,
      members: {
        create: [
          {
            userId: onboardedUser.id,
            displayName: "Demo#CTRL",
          },
        ],
      },
    },
  });

  const participantUtilityEntrant = await prisma.tournamentTeam.create({
    data: {
      tournamentId: participantTournament.id,
      name: "Utility School",
      entryType: TournamentEntryType.TEAM,
      captainUserId: iglUser.id,
      registrationInGameName: "IGL#MID",
      registrationCurrentRank: RankBand.GOLD,
      registrationPeakRank: RankBand.PLATINUM,
      seed: 3,
      members: {
        create: [
          {
            userId: iglUser.id,
            displayName: "IGL#MID",
          },
          {
            displayName: "Utility Two",
          },
        ],
      },
    },
  });

  const participantEntryEntrant = await prisma.tournamentTeam.create({
    data: {
      tournamentId: participantTournament.id,
      name: "Entry Pair",
      entryType: TournamentEntryType.TEAM,
      captainUserId: entryUser.id,
      registrationInGameName: "Entry#FAST",
      registrationCurrentRank: RankBand.GOLD,
      registrationPeakRank: RankBand.PLATINUM,
      seed: 4,
      members: {
        create: [
          {
            userId: entryUser.id,
            displayName: "Entry#FAST",
          },
          {
            displayName: "Second Entry",
          },
        ],
      },
    },
  });

  await prisma.tournamentMatch.createMany({
    data: [
      {
        tournamentId: participantTournament.id,
        roundNumber: 1,
        matchNumber: 1,
        bestOf: 1,
        scheduledAt: new Date("2026-04-07T13:00:00.000Z"),
        status: TournamentMatchStatus.CONFIRMED,
        teamAId: participantOwnerEntrant.id,
        teamBId: participantEntryEntrant.id,
        winnerTeamId: participantOwnerEntrant.id,
        teamAScore: 13,
        teamBScore: 9,
        partyCode: "AP-SEMIS-401",
        partyCodeUpdatedAt: new Date("2026-04-07T12:59:00.000Z"),
        reportedByUserId: anchorUser.id,
        reportNote: "Organizer confirmed after both captains agreed on the score.",
        reportedAt: new Date("2026-04-07T13:40:00.000Z"),
      },
      {
        tournamentId: participantTournament.id,
        roundNumber: 1,
        matchNumber: 2,
        bestOf: 1,
        scheduledAt: new Date("2026-04-07T13:00:00.000Z"),
        status: TournamentMatchStatus.REPORTED,
        teamAId: participantDemoEntrant.id,
        teamBId: participantUtilityEntrant.id,
        winnerTeamId: participantDemoEntrant.id,
        teamAScore: 13,
        teamBScore: 11,
        reportedByUserId: onboardedUser.id,
        reportNote: "Reported by participant and waiting for organizer confirmation.",
        reportedAt: new Date("2026-04-07T14:05:00.000Z"),
      },
      {
        tournamentId: participantTournament.id,
        roundNumber: 2,
        matchNumber: 1,
        bestOf: 1,
        scheduledAt: new Date("2026-04-07T14:00:00.000Z"),
        status: TournamentMatchStatus.SCHEDULED,
        teamAId: participantOwnerEntrant.id,
        teamBId: null,
        winnerTeamId: null,
      },
    ],
  });

  const demoVodReview = await upsertVodReviewByOwnerAndTitle({
    ownerId: onboardedUser.id,
    matchId: manualDemoMatch.id,
    title: "Ascent Omen review block",
    sourceType: VodReviewSourceType.EXTERNAL_LINK,
    sourceUrl: "https://example.com/reviews/ascent-omen-demo",
    durationSeconds: 1842,
  });

  await resetVodReviewData(demoVodReview.id);

  await prisma.vodReviewCollaborator.create({
    data: {
      reviewId: demoVodReview.id,
      userId: iglUser.id,
      addedByUserId: onboardedUser.id,
    },
  });

  await prisma.vodAnnotation.createMany({
    data: [
      {
        reviewId: demoVodReview.id,
        authorId: onboardedUser.id,
        timestampSeconds: 84,
        tag: VodReviewTag.UTILITY,
        note: "Used both smokes too early on the site hit and had no stall utility for the post-plant.",
        metadata: {
          seeded: true,
        },
      },
      {
        reviewId: demoVodReview.id,
        authorId: iglUser.id,
        timestampSeconds: 312,
        tag: VodReviewTag.COMMS,
        note: "The rotate call came late. Next review pass should compare this to the minimap state before the lurk contact.",
        metadata: {
          seeded: true,
        },
      },
      {
        reviewId: demoVodReview.id,
        authorId: onboardedUser.id,
        timestampSeconds: 611,
        tag: VodReviewTag.POSITIONING,
        note: "Held too close to the smoke with no trade angle. Backing up one step would have kept utility value alive longer.",
        metadata: {
          seeded: true,
        },
      },
    ],
  });

  const sharedVodReview = await upsertVodReviewByOwnerAndTitle({
    ownerId: iglUser.id,
    map: "Lotus",
    title: "Lotus retake review",
    sourceType: VodReviewSourceType.EXTERNAL_LINK,
    sourceUrl: "https://example.com/reviews/lotus-retake-igl",
    durationSeconds: 1530,
  });

  await resetVodReviewData(sharedVodReview.id);

  await prisma.vodReviewCollaborator.create({
    data: {
      reviewId: sharedVodReview.id,
      userId: onboardedUser.id,
      addedByUserId: iglUser.id,
    },
  });

  await prisma.vodAnnotation.createMany({
    data: [
      {
        reviewId: sharedVodReview.id,
        authorId: iglUser.id,
        timestampSeconds: 145,
        tag: VodReviewTag.ROTATION,
        note: "Good fast rotate idea, but the timing left A weak. Worth pausing here to talk through safer fallback timings.",
        metadata: {
          seeded: true,
        },
      },
      {
        reviewId: sharedVodReview.id,
        authorId: onboardedUser.id,
        timestampSeconds: 498,
        tag: VodReviewTag.COMMS,
        note: "The retake plan sounded calm, but the utility order was still unclear. Next note should attach the intended smoke-flash sequence.",
        metadata: {
          seeded: true,
        },
      },
    ],
  });

  for (const template of curatedMapCompTemplates) {
    await prisma.mapCompTemplate.upsert({
      where: {
        map_playstyle_title: {
          map: template.map,
          playstyle: template.playstyle,
          title: template.title,
        },
      },
      update: template,
      create: template,
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error("Seeding failed", error);
    await prisma.$disconnect();
    process.exit(1);
  });
