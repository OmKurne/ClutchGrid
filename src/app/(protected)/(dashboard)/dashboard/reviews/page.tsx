import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/primitives/empty-state";
import { SectionCard } from "@/components/primitives/section-card";
import { requireOnboardedUser } from "@/features/auth/server/session";
import { SignOutForm } from "@/features/dashboard/ui/sign-out-form";
import { getVodReviewWorkspaceData } from "@/features/vod-reviews/server/vod-review-service";
import { CreateVodReviewForm } from "@/features/vod-reviews/ui/create-vod-review-form";
import { ReviewSessionCard } from "@/features/vod-reviews/ui/review-session-card";
import { createPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = createPageMetadata({
  title: "VALORANT VOD Review Workspace",
  description:
    "Create post-match VALORANT VOD review sessions in Clutchgrid, add timestamped notes, tag mistakes, and collaborate with trusted teammates.",
  path: "/dashboard/reviews",
});

export default async function ReviewsPage() {
  const viewer = await requireOnboardedUser("/dashboard/reviews");
  const workspace = await getVodReviewWorkspaceData(viewer.user.id);

  return (
    <AppShell
      title="VOD review workspace"
      description="Create post-game review sessions, annotate key timestamps, and share clean review timelines with trusted teammates."
      eyebrow="VOD review"
      actions={<SignOutForm />}
    >
      <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <div className="space-y-6">
          <SectionCard
            title="Create review session"
            eyebrow="Owner flow"
            description="Start with an external video link, optionally tie it to an imported match, and keep the data model future-ready for uploaded assets later."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
                <p className="text-sm text-slate-500">Reviewer</p>
                <p className="mt-2 text-lg font-semibold text-ink">
                  {workspace.viewerSummary.displayName}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
                <p className="text-sm text-slate-500">Recent matches</p>
                <p className="mt-2 text-lg font-semibold text-ink">
                  {workspace.createForm.recentMatches.length}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <CreateVodReviewForm
                initialValues={workspace.createForm.initialValues}
                recentMatches={workspace.createForm.recentMatches}
              />
            </div>
          </SectionCard>

          <SectionCard
            title="Shared with you"
            eyebrow="Collaborator view"
            description="Collaborator sessions stay separate from owned reviews so it is obvious which timelines you can annotate without owning the session."
          >
            {workspace.sharedReviews.length === 0 ? (
              <EmptyState
                title="No shared review sessions yet"
                description="Once a trusted teammate shares a review, it will appear here for annotation and follow-up."
              />
            ) : (
              <div className="space-y-4">
                {workspace.sharedReviews.map((review) => (
                  <ReviewSessionCard key={review.id} review={review} />
                ))}
              </div>
            )}
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard
            title="Your review sessions"
            eyebrow="Owned sessions"
            description="These are the sessions where you control collaborators, note structure, and the linked match or map context."
          >
            {workspace.ownedReviews.length === 0 ? (
              <EmptyState
                title="No review sessions yet"
                description="Create your first post-game review session to start building a timestamped learning loop."
              />
            ) : (
              <div className="space-y-4">
                {workspace.ownedReviews.map((review) => (
                  <ReviewSessionCard key={review.id} review={review} />
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Review guardrails"
            eyebrow="Product boundary"
            description="The VOD review workspace stays intentionally manual and lightweight in this phase."
          >
            <div className="space-y-3 text-sm leading-6 text-slate-600">
              <p className="rounded-2xl bg-slate-50 px-4 py-4">
                External links are the supported media path today. Upload-ready fields
                exist in the schema so a storage pipeline can attach later without
                changing notes or permissions.
              </p>
              <p className="rounded-2xl bg-slate-50 px-4 py-4">
                Sharing is limited to trusted accepted connections. That keeps
                permissions simple while still enabling real teammate review loops.
              </p>
              <p className="rounded-2xl bg-slate-50 px-4 py-4">
                Manual annotations only in MVP. No automated round segmentation or
                media processing is introduced here.
              </p>
            </div>
          </SectionCard>
        </div>
      </div>
    </AppShell>
  );
}
