import { VodReviewSourceType, VodReviewTag } from "@prisma/client";

import { cn } from "@/lib/utils";
import {
  formatVodReviewSourceTypeLabel,
  formatVodReviewTagLabel,
} from "@/features/vod-reviews/domain/constants";

const sourceStyles: Record<VodReviewSourceType, string> = {
  EXTERNAL_LINK: "border-sky-200 bg-sky-50 text-sky-700",
  UPLOADED_ASSET: "border-amber-200 bg-amber-50 text-amber-700",
};

const tagStyles: Record<VodReviewTag, string> = {
  POSITIONING: "border-indigo-200 bg-indigo-50 text-indigo-700",
  AIM: "border-rose-200 bg-rose-50 text-rose-700",
  UTILITY: "border-emerald-200 bg-emerald-50 text-emerald-700",
  ROTATION: "border-sky-200 bg-sky-50 text-sky-700",
  COMMS: "border-violet-200 bg-violet-50 text-violet-700",
  ECONOMY: "border-amber-200 bg-amber-50 text-amber-700",
  OTHER: "border-slate-200 bg-slate-50 text-slate-700",
};

export function VodReviewSourceBadge({
  sourceType,
  className,
}: {
  sourceType: VodReviewSourceType;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em]",
        sourceStyles[sourceType],
        className,
      )}
    >
      {formatVodReviewSourceTypeLabel(sourceType)}
    </span>
  );
}

export function VodReviewTagBadge({
  tag,
  className,
}: {
  tag: VodReviewTag;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em]",
        tagStyles[tag],
        className,
      )}
    >
      {formatVodReviewTagLabel(tag)}
    </span>
  );
}
