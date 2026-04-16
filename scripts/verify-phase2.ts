import { PrismaClient } from "@prisma/client";

import { manualImportSamplePayload } from "../src/features/game-accounts/domain/manual-import.schemas";
import { parseManualImportPayload } from "../src/features/game-accounts/domain/manual-import.schemas";
import {
  importManualMatches,
  linkManualImportAccount,
  linkMockRiotAccount,
  syncLinkedAccount,
} from "../src/features/game-accounts/server/game-account-service";

const prisma = new PrismaClient();

async function main() {
  const demoUser = await prisma.user.findUnique({
    where: {
      email: "demo@valo.local",
    },
    select: {
      id: true,
      email: true,
    },
  });

  if (!demoUser) {
    throw new Error("Seed the database first so demo@valo.local exists.");
  }

  const parsedPayload = parseManualImportPayload(manualImportSamplePayload);

  if (!parsedPayload.success) {
    throw new Error("The bundled manual import sample payload is invalid.");
  }

  const manualAccount = await linkManualImportAccount(demoUser.id, {
    displayName: "Phase 2 Verify Manual",
    region: "AP",
  });

  const manualImportResult = await importManualMatches(demoUser.id, {
    linkedAccountId: manualAccount.accountId,
    batch: parsedPayload.data,
    rawPayload: manualImportSamplePayload,
  });

  const mockAccount = await linkMockRiotAccount(demoUser.id, {
    gameName: "VerifyDemo",
    tagLine: "DEV",
    region: "AP",
  });

  const mockSyncResult = await syncLinkedAccount(demoUser.id, {
    linkedAccountId: mockAccount.accountId,
    limit: 3,
  });

  const importedMatches = await prisma.match.count({
    where: {
      userId: demoUser.id,
    },
  });
  const importRecords = await prisma.matchImportRecord.count({
    where: {
      linkedGameAccount: {
        userId: demoUser.id,
      },
    },
  });

  console.log(
    JSON.stringify(
      {
        ok: true,
        user: demoUser.email,
        manualAccount: manualAccount.displayName,
        manualImportedMatches: manualImportResult.importedMatchCount,
        mockAccount: mockAccount.displayName,
        mockImportedMatches: mockSyncResult.importedMatchCount,
        storedMatches: importedMatches,
        storedImportRecords: importRecords,
      },
      null,
      2,
    ),
  );
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error("Phase 2 verification failed", error);
    await prisma.$disconnect();
    process.exit(1);
  });
