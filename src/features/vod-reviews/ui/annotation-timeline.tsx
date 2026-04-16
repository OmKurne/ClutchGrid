import { VodReviewTag } from "@prisma/client";

import { formatVodTimestampLabel } from "@/features/vod-reviews/domain/constants";

import { AnnotationEditorForm } from "./annotation-editor-form";
import { VodReviewTagBadge } from "./status-badges";

interface AnnotationTimelineProps {
  reviewId: string;
  annotations: Array<{
    id: string;
    authorId: string;
    authorDisplayName: string;
    timestampSeconds: number;
    timestampLabel: string;
    tag: VodReviewTag;
    tagLabel: string;
    note: string;
    updatedAtLabel: string;
    canEdit: boolean;
  }>;
}

export function AnnotationTimeline({
  reviewId,
  annotations,
}: AnnotationTimelineProps) {
  return (
    <div className="space-y-4">
      {annotations.map((annotation) => (
        <article
          key={annotation.id}
          className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-soft"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex rounded-full bg-ink px-3 py-1 text-sm font-semibold text-white">
                  {annotation.timestampLabel}
                </span>
                <VodReviewTagBadge tag={annotation.tag} />
              </div>
              <p className="text-sm text-slate-500">
                {annotation.authorDisplayName} • Updated {annotation.updatedAtLabel}
              </p>
            </div>
          </div>

          <p className="mt-4 text-sm leading-7 text-slate-700">{annotation.note}</p>

          {annotation.canEdit ? (
            <details className="mt-5 rounded-2xl bg-slate-50 px-4 py-4">
              <summary className="cursor-pointer text-sm font-semibold text-ink">
                Edit note
              </summary>
              <div className="mt-4">
                <AnnotationEditorForm
                  initialValues={{
                    reviewId,
                    annotationId: annotation.id,
                    timestamp: formatVodTimestampLabel(annotation.timestampSeconds),
                    tag: annotation.tag,
                    note: annotation.note,
                  }}
                  submitLabel="Save note changes"
                  pendingLabel="Saving note..."
                />
              </div>
            </details>
          ) : null}
        </article>
      ))}
    </div>
  );
}
