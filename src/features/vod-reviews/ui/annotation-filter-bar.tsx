import Link from "next/link";
import type { Route } from "next";
import { VodReviewTag } from "@prisma/client";

import { vodReviewTagOptions } from "@/features/vod-reviews/domain/constants";

interface AnnotationFilterBarProps {
  reviewId: string;
  selectedTag?: VodReviewTag | undefined;
}

function getFilterHref(reviewId: string, tag?: VodReviewTag) {
  if (!tag) {
    return `/dashboard/reviews/${reviewId}` as Route;
  }

  return `/dashboard/reviews/${reviewId}?tag=${tag}` as Route;
}

export function AnnotationFilterBar({
  reviewId,
  selectedTag,
}: AnnotationFilterBarProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <Link
        href={getFilterHref(reviewId)}
        className={`inline-flex rounded-full px-4 py-2 text-sm font-semibold transition ${
          !selectedTag
            ? "bg-ink text-white"
            : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
        }`}
      >
        All tags
      </Link>
      {vodReviewTagOptions.map((option) => (
        <Link
          key={option.value}
          href={getFilterHref(reviewId, option.value)}
          className={`inline-flex rounded-full px-4 py-2 text-sm font-semibold transition ${
            selectedTag === option.value
              ? "bg-ink text-white"
              : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
          }`}
        >
          {option.label}
        </Link>
      ))}
    </div>
  );
}
