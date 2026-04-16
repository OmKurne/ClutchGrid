import type { OnboardingInput } from "@/features/profile/domain/profile.schemas";
import { prisma } from "@/server/db/client";

interface ProfileCompletionInput {
  displayName: string;
  preferredAgents: string[];
  languages: string[];
  weeklyGoals: string[];
  playStyleNotes?: string | null;
  scheduleSummary?: string | null;
}

export interface ProfileCompletionSnapshot {
  completedFields: number;
  totalFields: number;
  completionPercent: number;
}

export function calculateProfileCompletion(
  profile: ProfileCompletionInput,
): ProfileCompletionSnapshot {
  const checks = [
    Boolean(profile.displayName),
    profile.preferredAgents.length > 0,
    profile.languages.length > 0,
    profile.weeklyGoals.length > 0,
    Boolean(profile.playStyleNotes),
    Boolean(profile.scheduleSummary),
  ];

  const completedFields = checks.filter(Boolean).length;
  const totalFields = checks.length;

  return {
    completedFields,
    totalFields,
    completionPercent: Math.round((completedFields / totalFields) * 100),
  };
}

export async function upsertOnboardingProfile(
  userId: string,
  input: OnboardingInput,
) {
  return prisma.userProfile.upsert({
    where: {
      userId,
    },
    update: {
      displayName: input.displayName,
      region: input.region,
      rankBand: input.rankBand,
      mainRole: input.mainRole,
      preferredAgents: input.preferredAgents,
      languages: input.languages,
      weeklyGoals: input.weeklyGoals,
      playStyleNotes: input.playStyleNotes ?? null,
      scheduleSummary: input.scheduleSummary ?? null,
      onboardingCompletedAt: new Date(),
    },
    create: {
      userId,
      displayName: input.displayName,
      region: input.region,
      rankBand: input.rankBand,
      mainRole: input.mainRole,
      preferredAgents: input.preferredAgents,
      languages: input.languages,
      weeklyGoals: input.weeklyGoals,
      playStyleNotes: input.playStyleNotes ?? null,
      scheduleSummary: input.scheduleSummary ?? null,
      onboardingCompletedAt: new Date(),
    },
  });
}

export async function getOnboardingProfile(userId: string) {
  return prisma.userProfile.findUnique({
    where: {
      userId,
    },
  });
}
