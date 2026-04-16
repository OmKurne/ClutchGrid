import type { Metadata } from "next";

import { redirect } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { SectionCard } from "@/components/primitives/section-card";
import { requireAuthenticatedUser } from "@/features/auth/server/session";
import { SignOutForm } from "@/features/dashboard/ui/sign-out-form";
import { completeOnboardingAction } from "@/features/profile/actions";
import { OnboardingForm } from "@/features/profile/ui/onboarding-form";
import { getOnboardingProfile } from "@/features/profile/server/profile-service";
import { createPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = createPageMetadata({
  title: "Set Up Your VALORANT Player Profile",
  description:
    "Complete your Clutchgrid player profile so match review, deterministic insights, weekly plans, and team workflows stay grounded in your real role, agent pool, and schedule.",
  path: "/onboarding",
});

export default async function OnboardingPage() {
  const viewer = await requireAuthenticatedUser("/onboarding");

  if (viewer.isOnboarded) {
    redirect("/dashboard");
  }

  const profile = await getOnboardingProfile(viewer.user.id);

  return (
    <AppShell
      title="Build your player profile"
      description="Finish your Clutchgrid setup so match imports, weekly plans, team-fit scoring, and later review loops stay tied to your real role, comfort picks, and practice habits."
      eyebrow="Onboarding"
      actions={<SignOutForm />}
    >
      <div className="grid gap-8 xl:grid-cols-[1.1fr_0.9fr]">
        <SectionCard
          title="Build your Clutchgrid player profile"
          eyebrow="Player setup"
          description="This takes a minute or two and gives Clutchgrid the context it needs to make your VALORANT insights, weekly plans, and team recommendations worth trusting."
        >
          <OnboardingForm
            action={completeOnboardingAction}
            {...(profile
              ? {
                  initialValues: {
                    displayName: profile.displayName,
                    region: profile.region,
                    rankBand: profile.rankBand,
                    mainRole: profile.mainRole,
                    preferredAgents: profile.preferredAgents,
                    languages: profile.languages,
                    weeklyGoals: profile.weeklyGoals,
                    playStyleNotes: profile.playStyleNotes,
                    scheduleSummary: profile.scheduleSummary,
                  },
                }
              : {})}
          />
        </SectionCard>

        <SectionCard
          title="What unlocks next"
          eyebrow="Your next steps"
          description="Your profile becomes the context layer for imports, analytics, weekly planning, team finder, and post-match review."
        >
          <ul className="space-y-3 text-sm leading-6 text-muted">
            <li className="theme-panel-subtle px-4 py-3">
              Your dashboard will point you toward the next meaningful move, from importing matches to building the first weekly plan.
            </li>
            <li className="theme-panel-subtle px-4 py-3">
              Your profile persists immediately and becomes the baseline for compatibility scoring, deterministic analytics, and comp-planning preferences.
            </li>
            <li className="theme-panel-subtle px-4 py-3">
              You can refine your setup later as your role focus, agent pool, and practice habits evolve.
            </li>
          </ul>
        </SectionCard>
      </div>
    </AppShell>
  );
}
