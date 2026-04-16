import { dashboardModules } from "@/features/dashboard/module-registry";
import { calculateProfileCompletion } from "@/features/profile/server/profile-service";
import { prisma } from "@/server/db/client";

export async function getDashboardShellData(userId: string) {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      email: true,
      profile: {
        select: {
          displayName: true,
          region: true,
          rankBand: true,
          mainRole: true,
          preferredAgents: true,
          weeklyGoals: true,
          languages: true,
          playStyleNotes: true,
          scheduleSummary: true,
          onboardingCompletedAt: true,
        },
      },
      _count: {
        select: {
          linkedGameAccounts: true,
          matches: true,
          weeklyPlans: true,
        },
      },
    },
  });

  if (!user?.profile) {
    throw new Error("Dashboard shell requires an onboarded profile.");
  }

  const completion = calculateProfileCompletion(user.profile);

  return {
    viewer: {
      email: user.email,
      displayName: user.profile.displayName,
      region: user.profile.region,
      rankBand: user.profile.rankBand,
      mainRole: user.profile.mainRole,
      preferredAgents: user.profile.preferredAgents,
      weeklyGoals: user.profile.weeklyGoals,
      languages: user.profile.languages,
      playStyleNotes: user.profile.playStyleNotes,
      scheduleSummary: user.profile.scheduleSummary,
      onboardingCompletedAt: user.profile.onboardingCompletedAt,
    },
    completion,
    counts: user._count,
    modules: dashboardModules,
  };
}
