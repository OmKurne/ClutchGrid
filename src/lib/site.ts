export const siteConfig = {
  name: "Clutchgrid",
  shortName: "Clutchgrid",
  slogan: "Review smarter, improve faster, win with purpose.",
  category: "VALORANT improvement platform",
  productDescriptor:
    "Post-match VALORANT analytics, review, and planning workspace",
  description:
    "Clutchgrid is a VALORANT improvement platform for post-match analytics, match review, deterministic insights, weekly training plans, team finder workflows, VOD review, tournaments, and map-based team composition planning.",
  shortDescription:
    "A post-match VALORANT analytics and planning workspace for players and amateur teams.",
  brandMark: {
    monogram: "CG",
    slotLabel: "Future logo slot",
  },
  seo: {
    keywords: [
      "VALORANT analytics",
      "VALORANT improvement",
      "VALORANT match review",
      "VALORANT weekly training plan",
      "VALORANT team finder",
      "VALORANT VOD review",
      "VALORANT team composition planner",
      "VALORANT post-match analytics",
    ],
  },
  navigation: [
    { href: "/" as const, label: "Home" },
    { href: "/dashboard" as const, label: "Dashboard" },
    { href: "/dashboard/plans" as const, label: "Weekly Plans" },
    { href: "/dashboard/comp-lab" as const, label: "Comp Planner" },
    { href: "/dashboard/team-finder" as const, label: "Team Finder" },
    { href: "/dashboard/tournaments" as const, label: "Tournaments" },
  ],
  guardrails: [
    "Keep analysis post-match or planning oriented.",
    "Never build live coaching, overlays, or opponent scouting workflows.",
    "Make every recommendation explainable and grounded in available player data.",
    "Keep Riot-specific logic behind a provider abstraction with manual import fallback.",
  ],
  implementationOrder: [
    "Auth and onboarding",
    "Linked game accounts",
    "Match dashboard",
    "Deterministic analytics",
    "Weekly focus plans",
    "Extension modules",
  ],
} as const;

export type SiteConfig = typeof siteConfig;
