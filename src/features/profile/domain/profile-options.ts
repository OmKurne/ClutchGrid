export const regionOptions = [
  { value: "NA", label: "North America" },
  { value: "EU", label: "Europe" },
  { value: "AP", label: "Asia Pacific" },
  { value: "KR", label: "Korea" },
  { value: "LATAM", label: "LATAM" },
  { value: "BR", label: "Brazil" },
  { value: "SEA", label: "Southeast Asia" },
  { value: "MENA", label: "MENA" },
] as const;

export const rankBandOptions = [
  { value: "IRON", label: "Iron" },
  { value: "BRONZE", label: "Bronze" },
  { value: "SILVER", label: "Silver" },
  { value: "GOLD", label: "Gold" },
  { value: "PLATINUM", label: "Platinum" },
  { value: "DIAMOND", label: "Diamond" },
  { value: "ASCENDANT", label: "Ascendant" },
  { value: "IMMORTAL", label: "Immortal" },
  { value: "RADIANT", label: "Radiant" },
  { value: "UNRANKED", label: "Unranked" },
] as const;

export const roleOptions = [
  { value: "DUELIST", label: "Duelist" },
  { value: "INITIATOR", label: "Initiator" },
  { value: "CONTROLLER", label: "Controller" },
  { value: "SENTINEL", label: "Sentinel" },
  { value: "FLEX", label: "Flex" },
] as const;

export const agentOptions = [
  "Astra",
  "Breach",
  "Brimstone",
  "Clove",
  "Cypher",
  "Fade",
  "Gekko",
  "Harbor",
  "Iso",
  "Jett",
  "KAY/O",
  "Killjoy",
  "Neon",
  "Omen",
  "Phoenix",
  "Raze",
  "Reyna",
  "Sage",
  "Skye",
  "Sova",
  "Tejo",
  "Viper",
  "Vyse",
  "Waylay",
  "Yoru",
  "Chamber",
] as const;

export const languageOptions = [
  "English",
  "Hindi",
  "Spanish",
  "Portuguese",
  "French",
  "German",
  "Turkish",
  "Arabic",
] as const;

export const weeklyGoalOptions = [
  "Improve map pool discipline",
  "Sharpen agent comfort",
  "Reduce first deaths",
  "Tighten utility usage",
  "Improve communication clarity",
  "Review lost rounds consistently",
] as const;

export const regionValues = regionOptions.map((option) => option.value) as [
  (typeof regionOptions)[number]["value"],
  ...(typeof regionOptions)[number]["value"][],
];

export const rankBandValues = rankBandOptions.map((option) => option.value) as [
  (typeof rankBandOptions)[number]["value"],
  ...(typeof rankBandOptions)[number]["value"][],
];

export const roleValues = roleOptions.map((option) => option.value) as [
  (typeof roleOptions)[number]["value"],
  ...(typeof roleOptions)[number]["value"][],
];

export type RegionValue = (typeof regionValues)[number];
export type RankBandValue = (typeof rankBandValues)[number];
export type RoleValue = (typeof roleValues)[number];
export type AgentValue = (typeof agentOptions)[number];
export type LanguageValue = (typeof languageOptions)[number];
export type WeeklyGoalValue = (typeof weeklyGoalOptions)[number];

export function formatRegionLabel(value: RegionValue) {
  return regionOptions.find((option) => option.value === value)?.label ?? value;
}

export function formatRankBandLabel(value: RankBandValue) {
  return rankBandOptions.find((option) => option.value === value)?.label ?? value;
}

export function formatRoleLabel(value: RoleValue) {
  return roleOptions.find((option) => option.value === value)?.label ?? value;
}
