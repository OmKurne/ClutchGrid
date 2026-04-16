import type { Metadata } from "next";
import type { Route } from "next";

import { getCurrentSessionViewer } from "@/features/auth/server/session";
import { LandingPage } from "@/features/marketing/ui/landing-page";
import { createPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = createPageMetadata({
  title: "VALORANT Analytics, Match Review, and Weekly Training Plans",
  description:
    "Clutchgrid is a VALORANT improvement platform for post-match analytics, deterministic insights, weekly training plans, team finder workflows, VOD review, tournaments, and map-based team composition guidance.",
  path: "/",
});

export default async function HomePage() {
  const viewer = await getCurrentSessionViewer();
  const primaryAction: { href: Route; label: string } = viewer
    ? viewer.isOnboarded
      ? { href: "/dashboard", label: "Open dashboard" }
      : { href: "/onboarding", label: "Finish onboarding" }
    : { href: "/sign-up", label: "Create your account" };
  const secondaryAction: { href: Route; label: string } = viewer
    ? viewer.isOnboarded
      ? { href: "/dashboard/plans", label: "View weekly plans" }
      : { href: "/sign-in", label: "Sign in" }
    : { href: "/sign-in", label: "Sign in" };

  return (
    <LandingPage
      primaryAction={primaryAction}
      secondaryAction={secondaryAction}
    />
  );
}
