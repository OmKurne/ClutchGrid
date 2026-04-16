import Link from "next/link";
import type { Route } from "next";

import type { VodReviewCardData } from "@/features/vod-reviews/server/vod-review-service";

interface ReviewSessionCardProps {
  review: VodReviewCardData;
}

export function ReviewSessionCard({ review }: ReviewSessionCardProps) {
  return (
    <article className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
            {review.accessMode === "owner" ? "Owned session" : "Shared session"}
          </p>
          <div>
            <h3 className="text-xl font-semibold text-ink">{review.title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {review.matchLabel ?? `${review.mapLabel} review session`}
            </p>
          </div>
        </div>
        <Link
          href={`/dashboard/reviews/${review.id}` as Route}
          className="inline-flex rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-slate-100"
        >
          Open review
        </Link>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-slate-50 px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            Map
          </p>
          <p className="mt-2 text-sm font-semibold text-ink">{review.mapLabel}</p>
        </div>
        <div className="rounded-2xl bg-slate-50 px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            Source
          </p>
          <p className="mt-2 text-sm font-semibold text-ink">
            {review.sourceTypeLabel}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-50 px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            Notes
          </p>
          <p className="mt-2 text-sm font-semibold text-ink">
            {review.annotationCount}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-50 px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            Collaborators
          </p>
          <p className="mt-2 text-sm font-semibold text-ink">
            {review.collaboratorCount}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.22em] text-slate-500">
        <span>{review.ownerDisplayName}</span>
        <span>Updated {review.updatedAtLabel}</span>
        {review.durationLabel ? <span>{review.durationLabel}</span> : null}
      </div>
    </article>
  );
}
