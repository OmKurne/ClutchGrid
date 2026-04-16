import { prisma } from "../src/server/db/client";
import { authenticateUser, registerUser } from "../src/features/auth/server/auth-service";
import { upsertOnboardingProfile } from "../src/features/profile/server/profile-service";

async function main() {
  const email = `phase1-check-${Date.now()}@valo.local`;
  const password = "PhaseOne123";

  const user = await registerUser({
    email,
    password,
  });

  const authenticatedUser = await authenticateUser({
    email,
    password,
  });

  await upsertOnboardingProfile(user.id, {
    displayName: "Phase One Check",
    region: "AP",
    rankBand: "GOLD",
    mainRole: "CONTROLLER",
    preferredAgents: ["Omen", "Viper"],
    languages: ["English"],
    weeklyGoals: ["Improve map pool discipline"],
    playStyleNotes: "Slow defaults with strong post-plant utility.",
    scheduleSummary: "Weeknights 8-10 PM IST",
  });

  const persistedProfile = await prisma.userProfile.findUnique({
    where: {
      userId: user.id,
    },
  });

  if (!authenticatedUser || !persistedProfile?.onboardingCompletedAt) {
    throw new Error("Phase 1 verification failed.");
  }

  await prisma.user.delete({
    where: {
      id: user.id,
    },
  });

  console.log(
    JSON.stringify({
      ok: true,
      email,
      authenticatedUserId: authenticatedUser.id,
      profileUserId: persistedProfile.userId,
    }),
  );
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
