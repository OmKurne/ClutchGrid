import type { Metadata } from "next";
import Link from "next/link";
import type { Route } from "next";

import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/primitives/empty-state";
import { SectionCard } from "@/components/primitives/section-card";
import { requireOnboardedUser } from "@/features/auth/server/session";
import { SignOutForm } from "@/features/dashboard/ui/sign-out-form";
import type { VodReviewDetailSearchParams } from "@/features/vod-reviews/domain/review.schemas";
import { getVodReviewDetailData } from "@/features/vod-reviews/server/vod-review-service";
import { AnnotationEditorForm } from "@/features/vod-reviews/ui/annotation-editor-form";
import { AnnotationFilterBar } from "@/features/vod-reviews/ui/annotation-filter-bar";
import { AnnotationTimeline } from "@/features/vod-reviews/ui/annotation-timeline";
import { ShareVodReviewForm } from "@/features/vod-reviews/ui/share-vod-review-form";
import { createPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = createPageMetadata({
  title: "VOD Review Session Timeline",
  description:
    "Filter review notes by mistake tag, share sessions with trusted teammates, and keep each Clutchgrid VOD review timeline clear and actionable.",
});

interface ReviewDetailPageProps {
  params: Promise<{
    reviewId: string;
  }>;
  searchParams: Promise<VodReviewDetailSearchParams>;
}

export default async function ReviewDetailPage({
  params,
  searchParams,
}: ReviewDetailPageProps) {
  const { reviewId } = await params;
  const resolvedSearchParams = await searchParams;
  const viewer = await requireOnboardedUser(`/dashboard/reviews/${reviewId}`);
  const detail = await getVodReviewDetailData(
    viewer.user.id,
    reviewId,
    resolvedSearchParams,
  );

  return (
    <AppShell
      title={detail.summary.title}
      description="Review a linked match or map session, filter notes by mistake tag, and keep the annotation timeline readable enough for repeat coaching loops."
      eyebrow="VOD review"
      actions={<SignOutForm />}
    >
      <div className="space-y-6">
        <SectionCard
          title="Session overview"
          eyebrow="Review summary"
          description="The session model stays intentionally light: source context, teammate access, and timestamped notes that stay useful without media processing."
          action={
            <Link
              href={"/dashboard/reviews" as Route}
              className="inline-flex rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-slate-100"
            >
              Back to reviews
            </Link>
          }
        >
          <div className="grid gap-4 xl:grid-cols-6">
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 xl:col-span-2">
              <p className="text-sm text-slate-500">Source</p>
              <p className="mt-2 text-lg font-semibold text-ink">
                {detail.summary.sourceTypeLabel}
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {detail.summary.sourceUrl ?? "No external link attached."}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
              <p className="text-sm text-slate-500">Map focus</p>
              <p className="mt-2 text-lg font-semibold text-ink">
                {detail.summary.mapLabel}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
              <p className="text-sm text-slate-500">Linked match</p>
              <p className="mt-2 text-sm font-semibold leading-6 text-ink">
                {detail.summary.matchLabel ?? "Map-only session"}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
              <p className="text-sm text-slate-500">Owner</p>
              <p className="mt-2 text-lg font-semibold text-ink">
                {detail.summary.ownerDisplayName}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
              <p className="text-sm text-slate-500">Timeline</p>
              <p className="mt-2 text-lg font-semibold text-ink">
                {detail.summary.annotationCount} notes
              </p>
              <p className="mt-2 text-sm text-slate-600">
                {detail.summary.durationLabel ?? "No duration set"}
              </p>
            </div>
          </div>
        </SectionCard>

        <div className="grid gap-6 xl:grid-cols-[0.84fr_1.16fr]">
          <div className="space-y-6">
            <SectionCard
              title="Add note"
              eyebrow="Annotation input"
              description="Keep notes concrete: what happened, why it mattered, and what to test next."
            >
              <AnnotationEditorForm
                initialValues={detail.annotationForm.initialValues}
                submitLabel="Add annotation"
                pendingLabel="Saving annotation..."
              />
            </SectionCard>

            <SectionCard
              title="Collaborators"
              eyebrow="Access control"
              description="Owner and collaborator access only. Teammate sharing is limited to accepted connections in MVP."
            >
              {detail.collaborators.current.length === 0 ? (
                <EmptyState
                  title="No collaborators yet"
                  description="Invite a trusted teammate when you want a second set of eyes on the same review timeline."
                />
              ) : (
                <div className="space-y-3">
                  {detail.collaborators.current.map((collaborator) => (
                    <div
                      key={collaborator.id}
                      className="rounded-2xl border border-slate-200 bg-white px-4 py-4"
                    >
                      <p className="text-sm font-semibold text-ink">
                        {collaborator.displayName}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {detail.collaborators.canManage ? (
                <div className="mt-6">
                  {detail.collaborators.shareable.length === 0 ? (
                    <EmptyState
                      title="No shareable teammates available"
                      description="Accepted team-finder connections become eligible collaborators here."
                    />
                  ) : (
                    <ShareVodReviewForm
                      reviewId={detail.summary.id}
                      shareableCollaborators={detail.collaborators.shareable}
                    />
                  )}
                </div>
              ) : null}
            </SectionCard>

            <SectionCard
              title="Review guardrails"
              eyebrow="Session posture"
              description="This workspace is built for manual review quality first, not media automation."
            >
              <div className="space-y-3 text-sm leading-6 text-slate-600">
                <p className="rounded-2xl bg-slate-50 px-4 py-4">
                  Access mode: {detail.summary.accessMode === "owner" ? "owner" : "collaborator"}.
                </p>
                <p className="rounded-2xl bg-slate-50 px-4 py-4">
                  Collaborators can annotate shared sessions, while ownership stays with
                  the creator.
                </p>
                <p className="rounded-2xl bg-slate-50 px-4 py-4">
                  Future automated analysis can attach media or metadata to this same
                  session model without changing the timeline UI.
                </p>
              </div>
            </SectionCard>
          </div>

          <div className="space-y-6">
            <SectionCard
              title="Annotation timeline"
              eyebrow="Timeline view"
              description="Filter by mistake tag when you want to focus the review pass on one theme."
            >
              <AnnotationFilterBar
                reviewId={detail.summary.id}
                selectedTag={detail.filters.selectedTag}
              />

              {detail.filters.errors.length > 0 ? (
                <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {detail.filters.errors.join(" ")}
                </div>
              ) : null}

              <div className="mt-6">
                {detail.annotations.length === 0 ? (
                  <EmptyState
                    title={
                      detail.filters.selectedTag
                        ? "No notes match this tag filter"
                        : "No annotations yet"
                    }
                    description={
                      detail.filters.selectedTag
                        ? "Clear the tag filter or add a note under this review theme."
                        : "Add the first timestamped note to start building the review timeline."
                    }
                  />
                ) : (
                  <AnnotationTimeline
                    reviewId={detail.summary.id}
                    annotations={detail.annotations}
                  />
                )}
              </div>
            </SectionCard>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
