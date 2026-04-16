import type { Metadata } from "next";

import Link from "next/link";

import { SectionCard } from "@/components/primitives/section-card";
import { normalizeRedirectPath } from "@/features/auth/domain/auth.schemas";
import { redirectAuthenticatedUser } from "@/features/auth/server/session";
import { signInAction } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/ui/auth-form";
import { createPageMetadata } from "@/lib/metadata";
import { themeClasses } from "@/lib/theme";

export const metadata: Metadata = createPageMetadata({
  title: "Sign In to Your VALORANT Improvement Workspace",
  description:
    "Sign in to Clutchgrid to review VALORANT matches, generate weekly training plans, track team workflows, and continue your post-match improvement loop.",
  path: "/sign-in",
});

interface SignInPageProps {
  searchParams: Promise<{
    next?: string;
  }>;
}

export default async function SignInPage({
  searchParams,
}: SignInPageProps) {
  const resolvedSearchParams = await searchParams;
  await redirectAuthenticatedUser(resolvedSearchParams.next);

  const redirectTo = normalizeRedirectPath(
    resolvedSearchParams.next,
    "/dashboard",
  );

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl items-center px-6 py-12">
      <div className="grid w-full gap-8 lg:grid-cols-[0.95fr_1.05fr]">
        <SectionCard
          title="Return to your Clutchgrid workspace"
          eyebrow="Secure sign-in"
          description="Pick up your VALORANT review flow where you left it, from match history and weekly plans to VOD review and team coordination."
        >
          <AuthForm mode="sign-in" action={signInAction} redirectTo={redirectTo} />
        </SectionCard>

        <SectionCard
          title="What is waiting inside"
          eyebrow="Product snapshot"
          description="Clutchgrid is built to move from post-match review to action, not just show another stat wall."
        >
          <ul className="space-y-3 text-sm leading-6 text-muted">
            <li className={`${themeClasses.panelSubtle} px-4 py-3`}>
              Review recent VALORANT matches, filter the sample, and spot where your current form is slipping or stabilizing
            </li>
            <li className={`${themeClasses.panelSubtle} px-4 py-3`}>
              Generate deterministic insights and a weekly focus plan grounded in your own player baseline
            </li>
            <li className={`${themeClasses.panelSubtle} px-4 py-3`}>
              Keep team finder, tournaments, VOD review, and comp planning connected to the same post-match workspace
            </li>
          </ul>
          <p className="mt-6 text-sm text-muted">
            New here?{" "}
            <Link
              href={`/sign-up?next=${encodeURIComponent(redirectTo)}`}
              className="font-semibold text-ink underline decoration-slate-300 underline-offset-4"
            >
              Create your Clutchgrid account
            </Link>
          </p>
        </SectionCard>
      </div>
    </main>
  );
}
