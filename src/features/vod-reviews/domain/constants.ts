import { VodReviewSourceType, VodReviewTag } from "@prisma/client";

export const VOD_REVIEW_LIMITS = {
  titleMinLength: 3,
  titleMaxLength: 72,
  mapMaxLength: 32,
  sourceUrlMaxLength: 280,
  noteMaxLength: 500,
  collaboratorCards: 6,
  recentReviewCards: 8,
} as const;

export const vodReviewSourceTypeOptions = [
  {
    value: VodReviewSourceType.EXTERNAL_LINK,
    label: "External link",
    helper: "Use a YouTube, Drive, Twitch VOD, or any shareable external link.",
  },
  {
    value: VodReviewSourceType.UPLOADED_ASSET,
    label: "Uploaded asset",
    helper: "Reserved for a future storage pipeline without changing the review model.",
  },
] as const;

export const vodReviewTagOptions = [
  { value: VodReviewTag.POSITIONING, label: "Positioning" },
  { value: VodReviewTag.AIM, label: "Aim" },
  { value: VodReviewTag.UTILITY, label: "Utility" },
  { value: VodReviewTag.ROTATION, label: "Rotation" },
  { value: VodReviewTag.COMMS, label: "Comms" },
  { value: VodReviewTag.ECONOMY, label: "Economy" },
  { value: VodReviewTag.OTHER, label: "Other" },
] as const;

export const vodReviewTagValues = vodReviewTagOptions.map(
  (option) => option.value,
) as [VodReviewTag, ...VodReviewTag[]];

export const vodReviewSourceTypeValues = vodReviewSourceTypeOptions.map(
  (option) => option.value,
) as [VodReviewSourceType, ...VodReviewSourceType[]];

export function formatVodReviewTagLabel(value: VodReviewTag) {
  return vodReviewTagOptions.find((option) => option.value === value)?.label ?? value;
}

export function formatVodReviewSourceTypeLabel(value: VodReviewSourceType) {
  return (
    vodReviewSourceTypeOptions.find((option) => option.value === value)?.label ??
    value
  );
}

export function formatVodTimestampLabel(totalSeconds: number) {
  const seconds = Math.max(totalSeconds, 0);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds,
    ).padStart(2, "0")}`;
  }

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}
