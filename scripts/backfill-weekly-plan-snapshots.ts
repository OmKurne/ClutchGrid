import { Prisma, PrismaClient } from "@prisma/client";

import { parseStoredWeeklyPlan } from "../src/features/weekly-plans/domain/weekly-plan";

const prisma = new PrismaClient();

function buildLegacyVersionFallbacks(
  plans: Array<{
    id: string;
    version: number | null;
  }>,
) {
  const usedVersions = new Set(
    plans
      .map((plan) => plan.version)
      .filter((version): version is number => version != null),
  );
  const fallbacks = new Map<string, number>();
  let nextVersion = 1;

  for (const plan of plans) {
    if (plan.version != null) {
      continue;
    }

    while (usedVersions.has(nextVersion)) {
      nextVersion += 1;
    }

    fallbacks.set(plan.id, nextVersion);
    usedVersions.add(nextVersion);
    nextVersion += 1;
  }

  return fallbacks;
}

async function main() {
  const storedPlans = await prisma.weeklyPlan.findMany({
    orderBy: {
      createdAt: "asc",
    },
  });

  if (storedPlans.length === 0) {
    console.log("No weekly plans found. Nothing to backfill.");
    return;
  }

  const legacyVersionFallbacks = buildLegacyVersionFallbacks(
    storedPlans.map((plan) => ({
      id: plan.id,
      version: plan.version,
    })),
  );
  let updatedCount = 0;

  for (const storedPlan of storedPlans) {
    const needsBackfill =
      storedPlan.version == null ||
      storedPlan.headline == null ||
      storedPlan.objective == null ||
      storedPlan.goalSnapshot == null ||
      storedPlan.planSnapshot == null;

    if (!needsBackfill) {
      continue;
    }

    const parsedPlan = parseStoredWeeklyPlan({
      ...storedPlan,
      ...(legacyVersionFallbacks.has(storedPlan.id)
        ? { legacyVersionFallback: legacyVersionFallbacks.get(storedPlan.id)! }
        : {}),
    });

    await prisma.weeklyPlan.update({
      where: {
        id: storedPlan.id,
      },
      data: {
        sourceAnalyticsBatchId: parsedPlan.sourceAnalyticsBatchId ?? null,
        version: parsedPlan.version,
        headline: parsedPlan.headline,
        objective: parsedPlan.objective,
        goalSnapshot: parsedPlan.goalSnapshot as unknown as Prisma.InputJsonValue,
        planSnapshot: parsedPlan.planSnapshot as unknown as Prisma.InputJsonValue,
      },
    });

    updatedCount += 1;
  }

  console.log(
    updatedCount === 0
      ? "Weekly plans already match the current snapshot schema."
      : `Backfilled ${updatedCount} weekly plan snapshot${updatedCount === 1 ? "" : "s"}.`,
  );
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error("Weekly plan backfill failed", error);
    await prisma.$disconnect();
    process.exit(1);
  });
