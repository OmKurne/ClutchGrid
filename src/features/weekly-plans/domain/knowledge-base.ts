import type { WeeklyPlanGoalKey } from "./goal-library";

export interface WeeklyPlanKnowledgeSource {
  id: string;
  title: string;
  publisher: string;
  url: string;
  summary: string;
}

export const weeklyPlanKnowledgeSources = [
  {
    id: "riot-roles-source",
    title: "VALORANT Console - Find Your Role",
    publisher: "Riot Games",
    url: "https://playvalorant.com/en-us/console/",
    summary:
      "Riot describes Duelists as round openers, Controllers as fight shapers, Sentinels as defensive anchors, and Initiators as setup specialists.",
  },
  {
    id: "riot-maps-source",
    title: "VALORANT Maps",
    publisher: "Riot Games",
    url: "https://playvalorant.com/en-gb/maps/",
    summary:
      "Official map descriptions emphasize layered defenses, lane pressure, and map-specific structure rather than one-size-fits-all round pacing.",
  },
  {
    id: "dignitas-communication-source",
    title: "Your Guide to Communication in VALORANT",
    publisher: "Dignitas",
    url: "https://dignitas.gg/articles/your-guide-to-communication-in-valorant",
    summary:
      "Strong team communication is brief, intentional, and timed so teammates can react without overload.",
  },
  {
    id: "dignitas-crosshair-source",
    title: "The Importance of Crosshair Placement",
    publisher: "Dignitas",
    url: "https://dignitas.gg/articles/the-importance-of-crosshair-placement",
    summary:
      "Crosshair discipline and angle preparation improve first-shot readiness and reduce rushed corrections.",
  },
  {
    id: "dignitas-warmup-source",
    title: "How to Warm Up in VALORANT",
    publisher: "Dignitas",
    url: "https://dignitas.gg/articles/how-to-warm-up-in-valorant",
    summary:
      "A short, consistent warm-up routine is more reliable than random mechanical reps right before ranked.",
  },
  {
    id: "dignitas-defaulting-source",
    title: "The Art of Defaulting in VALORANT",
    publisher: "Dignitas",
    url: "https://dignitas.gg/articles/the-art-of-defaulting-in-valorant",
    summary:
      "Defaulting earns map control and clearer rotations instead of forcing the same hit speed every round.",
  },
  {
    id: "dignitas-walk-run-source",
    title: "When to Walk and When to Run in VALORANT",
    publisher: "Dignitas",
    url: "https://dignitas.gg/articles/when-to-walk-and-when-to-run-a-valorant-guide",
    summary:
      "Tempo, sound control, and timing discipline matter most when late-round information is limited.",
  },
  {
    id: "dignitas-habit-source",
    title: "7 Tips to Starting Your Journey in Professional VALORANT",
    publisher: "Dignitas",
    url: "https://dignitas.gg/articles/7-tips-to-starting-your-journey-in-professional-valorant",
    summary:
      "Repeatable routines, review habits, and focused improvement targets matter more than scattered effort.",
  },
  {
    id: "riot-balance-source",
    title: "Trust the Process // Data and Insights",
    publisher: "Riot Games",
    url: "https://playvalorant.com/en-us/news/dev/trust-the-process-data-and-insights/",
    summary:
      "Riot highlights that useful conclusions should come from patterns across meaningful samples rather than one isolated result.",
  },
] as const satisfies readonly WeeklyPlanKnowledgeSource[];

export interface WeeklyPlanKnowledgeNote {
  id: string;
  title: string;
  description: string;
  goalKeys: readonly WeeklyPlanGoalKey[];
  sourceIds: readonly string[];
}

export const weeklyPlanKnowledgeNotes = [
  {
    id: "riot-role-responsibilities",
    title: "Role responsibilities",
    description:
      "Role-specific utility and positioning decisions should reinforce what your role is actually meant to do in the round.",
    goalKeys: ["utility_usage", "first_deaths", "agent_pool", "communication"],
    sourceIds: ["riot-roles-source"],
  },
  {
    id: "riot-map-fundamentals",
    title: "Map-specific structure",
    description:
      "Each map rewards different lane pressure, fallback plans, and timing discipline, so map prep should not be generic.",
    goalKeys: ["map_discipline", "positioning"],
    sourceIds: ["riot-maps-source"],
  },
  {
    id: "dignitas-communication",
    title: "Crisp communication",
    description:
      "The cleanest calls are short, specific, and timed around the next decision instead of narrating the whole round.",
    goalKeys: ["communication"],
    sourceIds: ["dignitas-communication-source"],
  },
  {
    id: "dignitas-angle-discipline",
    title: "Angle discipline",
    description:
      "Crosshair placement and angle preparation reduce panic corrections and make fights easier to survive or convert.",
    goalKeys: ["aim_consistency", "first_deaths", "positioning", "clutch_conversion"],
    sourceIds: ["dignitas-crosshair-source"],
  },
  {
    id: "dignitas-warmup-routine",
    title: "Consistent mechanical prep",
    description:
      "Short, repeatable warm-up blocks are more reliable than scattered mechanical reps when you want steadier aim.",
    goalKeys: ["aim_consistency"],
    sourceIds: ["dignitas-warmup-source"],
  },
  {
    id: "dignitas-defaulting",
    title: "Defaulting and map control",
    description:
      "Map control and deliberate defaulting create clearer entries and safer rotations than forcing the same pace every round.",
    goalKeys: ["utility_usage", "map_discipline", "positioning"],
    sourceIds: ["dignitas-defaulting-source"],
  },
  {
    id: "dignitas-rotation-discipline",
    title: "Tempo and sound discipline",
    description:
      "Late-round conversions improve when you control tempo, sound, and information before taking the next duel.",
    goalKeys: ["clutch_conversion", "positioning"],
    sourceIds: ["dignitas-walk-run-source"],
  },
  {
    id: "dignitas-habit-building",
    title: "Repeatable improvement habits",
    description:
      "Improvement loops hold better when review and practice are tied to a fixed trigger instead of good intentions after a bad session.",
    goalKeys: ["agent_pool", "round_review_habits"],
    sourceIds: ["dignitas-habit-source"],
  },
  {
    id: "riot-balance-data",
    title: "Sample-aware review",
    description:
      "Coaching decisions should come from repeated patterns and meaningful samples, not one dramatic outlier match.",
    goalKeys: ["round_review_habits"],
    sourceIds: ["riot-balance-source"],
  },
] as const satisfies readonly WeeklyPlanKnowledgeNote[];

const weeklyPlanKnowledgeSourceMap = new Map<string, WeeklyPlanKnowledgeSource>(
  weeklyPlanKnowledgeSources.map((source) => [source.id, source]),
);

const weeklyPlanKnowledgeNoteMap = new Map<string, WeeklyPlanKnowledgeNote>(
  weeklyPlanKnowledgeNotes.map((note) => [note.id, note]),
);

export function getWeeklyPlanKnowledgeSource(sourceId: string) {
  return weeklyPlanKnowledgeSourceMap.get(sourceId) ?? null;
}

export function getWeeklyPlanKnowledgeNote(noteId: string) {
  return weeklyPlanKnowledgeNoteMap.get(noteId) ?? null;
}
