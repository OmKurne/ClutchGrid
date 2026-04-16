import type { AnalyticsInsightKind } from "@/features/analytics/domain/rules";
import type { RoleValue, WeeklyGoalValue } from "@/features/profile/domain/profile-options";

export type WeeklyPlanGoalKey =
  | "aim_consistency"
  | "first_deaths"
  | "utility_usage"
  | "map_discipline"
  | "agent_pool"
  | "communication"
  | "positioning"
  | "clutch_conversion"
  | "round_review_habits";

export interface WeeklyPlanGoalDefinition {
  key: WeeklyPlanGoalKey;
  label: string;
  shortLabel: string;
  description: string;
  onboardingAliases: readonly WeeklyGoalValue[];
  relatedInsightKinds: readonly AnalyticsInsightKind[];
  knowledgeIds: readonly string[];
  stopDoing: string;
  matchFocus: string;
  reviewFocus: string;
  practiceFocus: string;
  measureFocus: string;
  nextThreeMatchesFocus: readonly string[];
  roleNotes?: Partial<Record<RoleValue, string>>;
}

export const weeklyPlanGoalDefinitions = [
  {
    key: "aim_consistency",
    label: "Aim consistency",
    shortLabel: "Aim",
    description:
      "Stabilize first-bullet accuracy, micro-corrections, and movement timing so your mechanics stop swinging round to round.",
    onboardingAliases: [],
    relatedInsightKinds: ["inconsistent_kd", "poor_recent_form"],
    knowledgeIds: ["dignitas-warmup-routine", "dignitas-angle-discipline"],
    stopDoing:
      "Stop opening ranked blocks cold or changing your mechanical routine mid-week.",
    matchFocus:
      "Take one settled pre-aim before each early duel and reset before every re-peek instead of speed-peeking into low-quality fights.",
    reviewFocus:
      "Review the first two missed opening duels from each session and tag whether the miss came from crosshair placement, movement timing, or panic spray.",
    practiceFocus:
      "Run a short pre-queue mechanics block on flicks, micro-corrections, and smoothness, then keep the same sensitivity and warm-up order all week.",
    measureFocus:
      "Measure whether your early-fight mechanics feel steadier, not just whether one match spiked high.",
    nextThreeMatchesFocus: [
      "Take an extra beat before your first duel on attack.",
      "Do not instant re-peek after a missed first shot.",
      "Clip one opening duel per game where your crosshair drifted off line.",
    ],
    roleNotes: {
      DUELIST:
        "Your mechanics shape whether entry pressure turns into space or instant first blood against your team.",
      INITIATOR:
        "Cleaner mechanics matter most when your utility earns the duel and you still need to convert it.",
    } satisfies Partial<Record<RoleValue, string>>,
  },
  {
    key: "first_deaths",
    label: "First deaths",
    shortLabel: "First deaths",
    description:
      "Lower unnecessary opening deaths so your team keeps utility, structure, and trade potential alive deeper into rounds.",
    onboardingAliases: ["Reduce first deaths"],
    relatedInsightKinds: ["poor_recent_form", "inconsistent_kd"],
    knowledgeIds: ["dignitas-angle-discipline", "riot-role-responsibilities"],
    stopDoing:
      "Stop taking unsupported opening fights when the round plan has not been set yet.",
    matchFocus:
      "Make your first peek a team-supported peek, utility-assisted swing, or information gather instead of a solo ego check.",
    reviewFocus:
      "After each loss, review every first death and write down whether the mistake was timing, angle choice, utility greed, or lack of trade setup.",
    practiceFocus:
      "Practice one patient entry or anchor rule for the week: no second peek without support and no dry fight through expected utility.",
    measureFocus:
      "Measure whether you are keeping yourself alive long enough to actually play the mid-round you wanted.",
    nextThreeMatchesFocus: [
      "No unsupported opening duels in your first three rounds.",
      "If you die first, tag the reason immediately after the match.",
      "Ask whether your first fight was necessary or just available.",
    ],
    roleNotes: {
      DUELIST:
        "Space-making still needs support timing. The goal is first-impact value, not first-contact deaths.",
      SENTINEL:
        "As the anchor, your first death often opens the site and strips the team of stall tools.",
    } satisfies Partial<Record<RoleValue, string>>,
  },
  {
    key: "utility_usage",
    label: "Utility usage",
    shortLabel: "Utility",
    description:
      "Use abilities with better timing and clearer purpose so fights start in your favor instead of after your kit is already wasted.",
    onboardingAliases: ["Tighten utility usage"],
    relatedInsightKinds: ["poor_recent_form"],
    knowledgeIds: ["riot-role-responsibilities", "dignitas-defaulting"],
    stopDoing:
      "Stop dumping utility on autopilot just because the round reached a familiar timing.",
    matchFocus:
      "Tie each key piece of utility to one job only: earn space, deny space, isolate a duel, or secure the retake.",
    reviewFocus:
      "Review two rounds per session where your utility either came too early, overlapped a teammate, or left you empty before the real fight.",
    practiceFocus:
      "Drill one repeatable setup on your main role this week and keep the trigger condition consistent instead of improvising every round.",
    measureFocus:
      "Measure whether your utility is creating cleaner fights or just making noise before the duel starts.",
    nextThreeMatchesFocus: [
      "Name the purpose of your first key ability before you use it.",
      "Hold one piece of utility for the mid-round or retake whenever possible.",
      "Review one round per game where your utility timing changed the fight.",
    ],
    roleNotes: {
      CONTROLLER:
        "Your timing decides whether smokes shape the fight or leave the team exposed before contact.",
      INITIATOR:
        "Your utility should set the duel up, not arrive after the duel is already lost.",
    } satisfies Partial<Record<RoleValue, string>>,
  },
  {
    key: "map_discipline",
    label: "Map discipline",
    shortLabel: "Maps",
    description:
      "Queue and play around the maps where your current habits, defaults, and comfort picks actually hold up.",
    onboardingAliases: ["Improve map pool discipline"],
    relatedInsightKinds: ["bad_map", "poor_recent_form"],
    knowledgeIds: ["riot-map-fundamentals", "dignitas-defaulting"],
    stopDoing:
      "Stop donating queue volume to weak maps without a clear comfort setup or review plan.",
    matchFocus:
      "Respect the map’s pacing, entry lanes, and rotation timings instead of forcing the same round speed everywhere.",
    reviewFocus:
      "Review two lost rounds on the same weak map and identify the repeating lane, timing, or rotation error before you queue it again.",
    practiceFocus:
      "Use one map-specific review block this week to sharpen defaults, entry order, and safer fallback plans on the map hurting you most.",
    measureFocus:
      "Measure whether your weak-map decisions feel more deliberate, even before the results fully catch up.",
    nextThreeMatchesFocus: [
      "Only queue your weakest map with a comfort agent or clear pre-match plan.",
      "Pause after each loss on the same map and note the round pattern that repeated.",
      "Do not force the same attack pace across every map.",
    ],
  },
  {
    key: "agent_pool",
    label: "Agent pool",
    shortLabel: "Agents",
    description:
      "Trim your agent rotation to the picks that currently support your baseline instead of splitting reps across too many comfort levels.",
    onboardingAliases: ["Sharpen agent comfort"],
    relatedInsightKinds: ["weak_agent", "poor_recent_form"],
    knowledgeIds: ["riot-role-responsibilities", "dignitas-habit-building"],
    stopDoing:
      "Stop widening your agent pool in ranked when the current sample already shows which picks are holding up.",
    matchFocus:
      "Stay on one primary role and one or two comfort agents long enough for your decision-making to settle.",
    reviewFocus:
      "Review your losses on off-pool picks and note whether the issue was utility confidence, pace mismatch, or weak map fit.",
    practiceFocus:
      "Build this week around repeat reps on your strongest role pairing before you test another agent again.",
    measureFocus:
      "Measure whether your decisions feel faster and cleaner on the smaller pool, not just whether one match spiked.",
    nextThreeMatchesFocus: [
      "Lock one comfort agent before queueing unless the map clearly demands a different pick.",
      "Do not add a third ranked agent this week.",
      "After each match, note whether the agent choice helped or diluted your plan.",
    ],
  },
  {
    key: "communication",
    label: "Communication",
    shortLabel: "Comms",
    description:
      "Make your calls shorter, clearer, and better timed so teammates can act on them immediately.",
    onboardingAliases: ["Improve communication clarity"],
    relatedInsightKinds: ["poor_recent_form"],
    knowledgeIds: ["dignitas-communication", "riot-role-responsibilities"],
    stopDoing:
      "Stop turning mid-round comms into long explanations when the team only needs one clear instruction.",
    matchFocus:
      "Call the plan, threat, or utility timing in one sentence, then let the next player act.",
    reviewFocus:
      "Review one lost round per session where a late, unclear, or missing call changed the team response.",
    practiceFocus:
      "Practice one repeatable comms structure this week: plan call before contact, threat call on contact, reset call after the round ends.",
    measureFocus:
      "Measure whether your comms are easier for teammates to react to, not just whether you spoke more often.",
    nextThreeMatchesFocus: [
      "Keep pre-round calls to one sentence and one backup plan.",
      "Use precise locations instead of vague directions.",
      "End every loss review with the one call that needed to be earlier or cleaner.",
    ],
    roleNotes: {
      INITIATOR:
        "Your comms are strongest when they connect utility timing to the team’s next action.",
      CONTROLLER:
        "Your value rises when smoke timings and fallback calls are easy for teammates to read instantly.",
    } satisfies Partial<Record<RoleValue, string>>,
  },
  {
    key: "positioning",
    label: "Positioning",
    shortLabel: "Positioning",
    description:
      "Choose angles, fallback routes, and trade spacing that make each fight easier to survive and easier to convert.",
    onboardingAliases: [],
    relatedInsightKinds: ["inconsistent_kd", "poor_recent_form"],
    knowledgeIds: ["dignitas-angle-discipline", "riot-map-fundamentals"],
    stopDoing:
      "Stop repeating the same exposed hold or re-peek pattern once the first fight has already warned you.",
    matchFocus:
      "Favor positions with cover, a fallback path, or immediate trade support instead of coin-flip isolation fights.",
    reviewFocus:
      "Review your deaths from one side of the map each session and ask whether the angle gave you a real exit or crossfire.",
    practiceFocus:
      "Practice one safer default position and one safer retake position on your most-played map this week.",
    measureFocus:
      "Measure whether your fights feel more controlled because the angle is helping you, not because you hit a harder shot.",
    nextThreeMatchesFocus: [
      "Take one step back from your most punished hold on defense.",
      "Only re-peek if you have timing, utility, or a trade behind you.",
      "Clip one death per game that started from a bad angle, not bad aim.",
    ],
  },
  {
    key: "clutch_conversion",
    label: "Clutch conversion",
    shortLabel: "Clutches",
    description:
      "Slow late rounds down enough to gather information, isolate one duel, and convert more of the winnable endings.",
    onboardingAliases: [],
    relatedInsightKinds: ["poor_recent_form", "inconsistent_kd"],
    knowledgeIds: ["dignitas-rotation-discipline", "dignitas-angle-discipline"],
    stopDoing:
      "Stop taking the first available duel in low-player-count rounds when the round still owes you more information.",
    matchFocus:
      "Use sound, utility, and the clock to turn the clutch into a sequence of smaller decisions instead of one rushed fight.",
    reviewFocus:
      "Review every 1vX or 2vX loss and note whether the round broke on timing, information, or positioning discipline.",
    practiceFocus:
      "This week, rehearse a clutch checklist: isolate, reposition, clear one angle at a time, then force the final duel on your terms.",
    measureFocus:
      "Measure whether your late-round decisions feel calmer and more deliberate, even before the clutch win rate fully moves.",
    nextThreeMatchesFocus: [
      "In every clutch, spend one extra second confirming info before swinging.",
      "Reposition after the first duel whenever the round state allows it.",
      "Review every lost clutch for the first rushed decision.",
    ],
  },
  {
    key: "round_review_habits",
    label: "Round review habits",
    shortLabel: "Review",
    description:
      "Create a short, repeatable review loop so important mistakes stop vanishing between sessions.",
    onboardingAliases: ["Review lost rounds consistently"],
    relatedInsightKinds: ["poor_recent_form", "bad_map", "weak_agent"],
    knowledgeIds: ["dignitas-habit-building", "riot-balance-data"],
    stopDoing:
      "Stop finishing a bad session without preserving the one or two rounds that should shape the next block.",
    matchFocus:
      "Flag the rounds that best explain your weak pattern while they are still fresh instead of trusting memory later.",
    reviewFocus:
      "Review the same category of mistake across multiple matches so you can spot repetition, not just one-off frustration.",
    practiceFocus:
      "Attach review to a fixed trigger this week: after every session, clip two rounds and write one sentence about each before you queue again.",
    measureFocus:
      "Measure whether your review notes are producing clearer next actions instead of becoming a pile of disconnected clips.",
    nextThreeMatchesFocus: [
      "Save two rounds after every session before you close the game.",
      "Write the mistake category, not just the scoreline.",
      "Use the same note structure for all three games so patterns compare cleanly.",
    ],
  },
] as const satisfies readonly WeeklyPlanGoalDefinition[];

const weeklyPlanGoalDefinitionMap = new Map<WeeklyPlanGoalKey, WeeklyPlanGoalDefinition>(
  weeklyPlanGoalDefinitions.map((definition) => [definition.key, definition]),
);

const onboardingGoalToImprovementFocusMap = new Map<string, WeeklyPlanGoalKey>(
  weeklyPlanGoalDefinitions.flatMap((definition) =>
    definition.onboardingAliases.map((alias) => [alias, definition.key] as const),
  ),
);

export function getWeeklyPlanGoalDefinition(goalKey: WeeklyPlanGoalKey) {
  return weeklyPlanGoalDefinitionMap.get(goalKey) ?? null;
}

export function mapOnboardingGoalsToImprovementFocuses(weeklyGoals: string[]) {
  return weeklyGoals.reduce<WeeklyPlanGoalKey[]>((selectedGoals, weeklyGoal) => {
    const mappedGoal = onboardingGoalToImprovementFocusMap.get(weeklyGoal);

    if (!mappedGoal || selectedGoals.includes(mappedGoal)) {
      return selectedGoals;
    }

    return [...selectedGoals, mappedGoal];
  }, []);
}
