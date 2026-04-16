export type ProductModuleStatus = "ready" | "foundation" | "planned";

export interface ProductModuleDefinition {
  slug: string;
  title: string;
  status: ProductModuleStatus;
  summary: string;
  nextAction: string;
}

export const dashboardModules: ProductModuleDefinition[] = [
  {
    slug: "authentication-onboarding",
    title: "Player Setup",
    status: "ready",
    summary:
      "Open a secure Clutchgrid workspace, finish a role-aware player profile, and keep every downstream recommendation anchored to real context.",
    nextAction:
      "Keep your player profile sharp so future insights, plans, and team workflows stay relevant.",
  },
  {
    slug: "linked-game-accounts",
    title: "Match Imports",
    status: "ready",
    summary:
      "Link accounts through a provider abstraction or use the manual import fallback to bring post-match VALORANT history into the product.",
    nextAction:
      "Import another recent sample whenever you want fresher analytics and planning output.",
  },
  {
    slug: "match-history-dashboard",
    title: "Match Dashboard",
    status: "ready",
    summary:
      "Review the latest 20 matches with filter-aware summary widgets, expandable cards, and fast scannability across maps, agents, and queue types.",
    nextAction:
      "Use the dashboard as the starting point before you jump into insights or a weekly plan.",
  },
  {
    slug: "deterministic-analytics",
    title: "Deterministic Insights",
    status: "ready",
    summary:
      "Detect weak maps, weak agents, unstable K/D, and poor recent form with explainable rules and evidence-first recommendations.",
    nextAction:
      "Refresh your imported sample so Clutchgrid can rerun the analytics with newer evidence.",
  },
  {
    slug: "weekly-focus-plans",
    title: "Weekly Focus Plans",
    status: "ready",
    summary:
      "Convert stored analytics into a concise weekly training plan with ranked priorities, focused recommendations, and a practical review checklist.",
    nextAction:
      "Generate a fresh plan after your match sample changes to keep the coaching loop current.",
  },
  {
    slug: "team-finder",
    title: "Team Finder",
    status: "ready",
    summary:
      "Find role-compatible players with explainable compatibility scoring, visibility controls, connection requests, and moderation-ready reporting hooks.",
    nextAction:
      "Use your player profile to stay discoverable to better fits instead of relying on noisy LFG posts.",
  },
  {
    slug: "tournament-tool",
    title: "Tournament Workspace",
    status: "ready",
    summary:
      "Create lightweight single-elimination brackets, register entrants, report results, and keep tournament progress readable for organizers and participants.",
    nextAction:
      "Run small events without piling on heavyweight admin tools before the product needs them.",
  },
  {
    slug: "vod-review-workspace",
    title: "VOD Review",
    status: "ready",
    summary:
      "Create post-game review sessions, annotate key timestamps, filter notes by mistake tag, and share clean timelines with trusted teammates.",
    nextAction:
      "Keep notes concrete so future review sessions stay easy to compare and revisit.",
  },
  {
    slug: "composition-lab",
    title: "Comp Planner",
    status: "ready",
    summary:
      "Explore curated map-based team composition recommendations with role coverage explanations, alternates, and warning states for weak balance.",
    nextAction:
      "Use the comp planner to test ideas before practice blocks and team queue sessions.",
  },
];
