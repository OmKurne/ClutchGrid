import type {
  ConnectionRequestStatus,
  TeamFinderReportReason,
  TeamFinderReportStatus,
  VisibilitySetting,
} from "@prisma/client";

export const teamFinderVisibilityOptions = [
  { value: "PUBLIC", label: "Public" },
  { value: "CONNECTIONS_ONLY", label: "Connections only" },
  { value: "PRIVATE", label: "Private" },
] as const satisfies ReadonlyArray<{
  value: VisibilitySetting;
  label: string;
}>;

export const commsStyleOptions = [
  "Calm and concise",
  "Structured IGL-friendly",
  "High-energy comms",
  "Low-pressure duo vibes",
  "Review-first sessions",
] as const;

export const availabilityDayOptions = [
  { value: "MON", label: "Monday" },
  { value: "TUE", label: "Tuesday" },
  { value: "WED", label: "Wednesday" },
  { value: "THU", label: "Thursday" },
  { value: "FRI", label: "Friday" },
  { value: "SAT", label: "Saturday" },
  { value: "SUN", label: "Sunday" },
] as const;

export const sessionBlockOptions = [
  { value: "MORNING", label: "Morning" },
  { value: "AFTERNOON", label: "Afternoon" },
  { value: "EVENING", label: "Evening" },
  { value: "LATE_NIGHT", label: "Late night" },
] as const;

export const reportReasonOptions = [
  { value: "HARASSMENT", label: "Harassment" },
  { value: "SPAM", label: "Spam or self-promo" },
  { value: "IMPERSONATION", label: "Impersonation" },
  { value: "TOXICITY", label: "Toxic or hostile behavior" },
  { value: "INAPPROPRIATE_PROFILE", label: "Inappropriate profile content" },
  { value: "OTHER", label: "Other" },
] as const satisfies ReadonlyArray<{
  value: TeamFinderReportReason;
  label: string;
}>;

export const connectionRequestStatusOptions = [
  { value: "PENDING", label: "Pending" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "DECLINED", label: "Declined" },
  { value: "WITHDRAWN", label: "Withdrawn" },
] as const satisfies ReadonlyArray<{
  value: ConnectionRequestStatus;
  label: string;
}>;

export const teamFinderReportStatusOptions = [
  { value: "OPEN", label: "Open" },
  { value: "REVIEWED", label: "Reviewed" },
  { value: "DISMISSED", label: "Dismissed" },
  { value: "ACTIONED", label: "Actioned" },
] as const satisfies ReadonlyArray<{
  value: TeamFinderReportStatus;
  label: string;
}>;

export const teamFinderVisibilityValues = teamFinderVisibilityOptions.map(
  (option) => option.value,
) as [
  (typeof teamFinderVisibilityOptions)[number]["value"],
  ...(typeof teamFinderVisibilityOptions)[number]["value"][],
];

export const commsStyleValues = commsStyleOptions;

export const availabilityDayValues = availabilityDayOptions.map(
  (option) => option.value,
) as [
  (typeof availabilityDayOptions)[number]["value"],
  ...(typeof availabilityDayOptions)[number]["value"][],
];

export const sessionBlockValues = sessionBlockOptions.map(
  (option) => option.value,
) as [
  (typeof sessionBlockOptions)[number]["value"],
  ...(typeof sessionBlockOptions)[number]["value"][],
];

export const reportReasonValues = reportReasonOptions.map(
  (option) => option.value,
) as [
  (typeof reportReasonOptions)[number]["value"],
  ...(typeof reportReasonOptions)[number]["value"][],
];

export type TeamFinderVisibilityValue =
  (typeof teamFinderVisibilityValues)[number];
export type CommsStyleValue = (typeof commsStyleValues)[number];
export type AvailabilityDayValue = (typeof availabilityDayValues)[number];
export type SessionBlockValue = (typeof sessionBlockValues)[number];
export type TeamFinderReportReasonValue = (typeof reportReasonValues)[number];

export function formatAvailabilityDayLabel(value: AvailabilityDayValue) {
  return (
    availabilityDayOptions.find((option) => option.value === value)?.label ?? value
  );
}

export function formatSessionBlockLabel(value: SessionBlockValue) {
  return (
    sessionBlockOptions.find((option) => option.value === value)?.label ?? value
  );
}

export function formatVisibilityLabel(value: TeamFinderVisibilityValue) {
  return (
    teamFinderVisibilityOptions.find((option) => option.value === value)?.label ??
    value
  );
}

export function formatAvailabilityLabel(input: {
  days: AvailabilityDayValue[];
  sessionBlocks: SessionBlockValue[];
}) {
  const dayLabel = input.days.map(formatAvailabilityDayLabel).join(", ");
  const blockLabel = input.sessionBlocks.map(formatSessionBlockLabel).join(", ");

  return `${dayLabel} · ${blockLabel}`;
}
