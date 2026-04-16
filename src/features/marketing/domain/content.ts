export const marketingStats = [
  {
    value: "20",
    label: "Recent matches ready for review",
  },
  {
    value: "9",
    label: "Connected improvement workspaces",
  },
  {
    value: "100%",
    label: "Post-match and planning-only guidance",
  },
] as const;

export const marketingFeatures = [
  {
    eyebrow: "VALORANT analytics",
    title: "Start with the match history, not a vague guess",
    description:
      "Clutchgrid turns your recent VALORANT matches into a fast, readable review loop before it asks you to change anything.",
    points: [
      "Last 20 matches with filters for map, agent, queue, result, and date range",
      "Deterministic insights for weak maps, weak agents, unstable K/D, and recent form",
      "Every recommendation stays grounded in your own rolling baseline first",
    ],
  },
  {
    eyebrow: "Weekly training plan",
    title: "Turn evidence into a weekly plan you can actually follow",
    description:
      "The plan layer converts stored analytics into a concise practice brief with clear priorities, role-aware focus, and review tasks.",
    points: [
      "Top priorities, map focus, agent focus, and queue strategy in one view",
      "Fallback recommendations still stay traceable when strong regressions are missing",
      "Recent plans stay stored so progress is easy to review week over week",
    ],
  },
  {
    eyebrow: "Team operations",
    title: "Find teammates, run brackets, and review VODs without context switching",
    description:
      "Clutchgrid keeps your player profile, team workflows, and post-match review in one connected workspace instead of scattering them across tabs and Discord threads.",
    points: [
      "Explainable team finder compatibility based on role fit, rank proximity, schedule overlap, and language",
      "Single-elimination tournament tools for organizer and participant workflows",
      "Timestamped VOD review notes with teammate sharing and clean annotation timelines",
    ],
  },
  {
    eyebrow: "Composition planning",
    title: "Plan map comps with curated logic, alternates, and balance warnings",
    description:
      "The comp lab gives amateur rosters a practical VALORANT team composition planner built on curated map templates and explainable rules.",
    points: [
      "Recommended comps, alternates, and role coverage explanations by map",
      "Warnings when the current role pool or comfort picks create weak balance",
      "Planning guidance only, never live-match assistance or opponent scouting",
    ],
  },
] as const;

export const improvementLoopSteps = [
  {
    eyebrow: "Review the sample",
    title: "Start with the matches that are actually shaping your week",
    description:
      "Clutchgrid opens on recent match review first, so you can see the real patterns before you commit to a new focus block.",
    points: [
      "Import recent matches and scan a fast, filterable dashboard instead of jumping between trackers",
      "Spot weak maps, underperforming agents, unstable K/D swings, and recent-form drops from deterministic rules",
      "Keep every later recommendation anchored to your own rolling baseline instead of generic population advice",
    ],
  },
  {
    eyebrow: "Choose the objective",
    title: "Turn goals and evidence into a weekly training direction",
    description:
      "The weekly plan layer is built to become your competitive reset point, not just another text summary.",
    points: [
      "Blend deterministic analytics with your stated improvement focus and role context",
      "Turn weak signals into honest starter plans instead of pretending you have more evidence than you do",
      "Keep each plan structured, motivating, and precise enough to use in your next queue block",
    ],
  },
  {
    eyebrow: "Close the loop",
    title: "Carry the same context into teammates, VOD review, and comp planning",
    description:
      "Clutchgrid stays useful after the plan is generated because the same player context powers your team and review workspaces too.",
    points: [
      "Bring your role, agent pool, and schedule directly into team finder and tournament workflows",
      "Review VODs and map comps without losing the same player baseline that shaped your weekly plan",
      "Keep future features explainable because they all build on the same stored profile and imported match history",
    ],
  },
] as const;

export const faqItems = [
  {
    question: "What makes Clutchgrid different from a normal VALORANT tracker?",
    answer:
      "Clutchgrid is built around post-match improvement, not just stat display. It connects match review, deterministic insights, weekly plans, team finder workflows, VOD review, tournaments, and map-based comp planning inside one workspace.",
  },
  {
    question: "Does Clutchgrid do live coaching or opponent scouting?",
    answer:
      "No. The platform is intentionally limited to post-match review and team-planning workflows. It avoids live overlays, hidden data, opponent scouting, and anything that crosses the product guardrails.",
  },
  {
    question: "What happens if a live Riot connection is not available yet?",
    answer:
      "The product still works through a first-class manual import path and local mock provider flows. The rest of Clutchgrid stays isolated from provider-specific details, so a real approved provider can connect later without rewriting the app.",
  },
  {
    question: "Why does the weekly plan feel specific instead of generic?",
    answer:
      "Because the plan is composed from deterministic analytics with stored evidence, confidence, and recommendation text. The plan layer only rephrases grounded outputs; it does not invent new claims.",
  },
  {
    question: "Can smaller teams really use the comp planner and review tools?",
    answer:
      "Yes. The comp planner is curated for amateur team preparation, and the VOD review workspace is designed for small squads that want clearer review notes, teammate sharing, and practical follow-up actions.",
  },
] as const;
