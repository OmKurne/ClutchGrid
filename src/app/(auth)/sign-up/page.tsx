import type { Metadata } from "next";

import { normalizeRedirectPath } from "@/features/auth/domain/auth.schemas";
import { SectionCard } from "@/components/primitives/section-card";
import { redirectAuthenticatedUser } from "@/features/auth/server/session";
import { signUpAction } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/ui/auth-form";
import { createPageMetadata } from "@/lib/metadata";
import { themeClasses } from "@/lib/theme";

export const metadata: Metadata = createPageMetadata({
  title: "Create Your Clutchgrid Account",
  description:
    "Create a Clutchgrid account to unlock VALORANT match review, deterministic insights, weekly training plans, team finder workflows, VOD review, and comp planning.",
  path: "/sign-up",
});

interface SignUpPageProps {
  searchParams: Promise<{
    next?: string;
  }>;
}

export default async function SignUpPage({
  searchParams,
}: SignUpPageProps) {
  const resolvedSearchParams = await searchParams;
  await redirectAuthenticatedUser(resolvedSearchParams.next);

  const redirectTo = normalizeRedirectPath(
    resolvedSearchParams.next,
    "/dashboard",
  );

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl items-center px-6 py-12">
      <div className="grid w-full gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <SectionCard
          title="Create your Clutchgrid workspace"
          eyebrow="Account setup"
          description="Start fast, then finish a focused player profile so your VALORANT analytics, planning, and team workflows stay personal and explainable."
        >
          <AuthForm
            mode="sign-up"
            action={signUpAction}
            redirectTo={redirectTo}
          />
        </SectionCard>

        <SectionCard
          title="Why the profile matters early"
          eyebrow="Grounded by design"
          description="Clutchgrid is built around your own baseline first, so onboarding creates the minimum player context needed before the recommendations get louder."
        >
          <div className="space-y-4 text-sm leading-6 text-muted">
            <p className={`${themeClasses.panelSubtle} px-4 py-4`}>
              Your role, preferred agents, language, and weekly goals shape later
              match review, team finder, and weekly plan recommendations.
            </p>
            <p className={`${themeClasses.panelSubtle} px-4 py-4`}>
              The dashboard is designed to stay useful even before your first import,
              so every empty state points to the next meaningful move.
            </p>
          </div>
        </SectionCard>
      </div>
    </main>
  );
}
