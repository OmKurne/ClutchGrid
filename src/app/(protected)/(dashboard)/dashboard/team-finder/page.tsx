import type { Metadata } from "next";
import Link from "next/link";
import type { Route } from "next";

import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/primitives/empty-state";
import { SectionCard } from "@/components/primitives/section-card";
import { requireOnboardedUser } from "@/features/auth/server/session";
import { SignOutForm } from "@/features/dashboard/ui/sign-out-form";
import type { TeamFinderSearchParams } from "@/features/team-finder/domain/team-finder.schemas";
import { formatVisibilityLabel } from "@/features/team-finder/domain/team-finder-options";
import { getTeamFinderWorkspaceData } from "@/features/team-finder/server/team-finder-service";
import { TeamFinderCandidateCard } from "@/features/team-finder/ui/team-finder-candidate-card";
import { TeamFinderProfileForm } from "@/features/team-finder/ui/team-finder-profile-form";
import { TeamFinderRequestCard } from "@/features/team-finder/ui/team-finder-request-card";
import { TeamFinderSearchFilters } from "@/features/team-finder/ui/team-finder-search-filters";
import { TeamFinderVisibilityBadge } from "@/features/team-finder/ui/status-badges";
import { createPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = createPageMetadata({
  title: "VALORANT Team Finder",
  description:
    "Create a Clutchgrid team-finder profile, browse compatible VALORANT players, and manage connection requests with explainable compatibility scoring.",
  path: "/dashboard/team-finder",
});

interface TeamFinderPageProps {
  searchParams: Promise<TeamFinderSearchParams>;
}

export default async function TeamFinderPage({
  searchParams,
}: TeamFinderPageProps) {
  const resolvedSearchParams = await searchParams;
  const viewer = await requireOnboardedUser("/dashboard/team-finder");
  const workspace = await getTeamFinderWorkspaceData(
    viewer.user.id,
    resolvedSearchParams,
  );

  return (
    <AppShell
      title="Team finder"
      description="Create a structured profile, browse compatible players, and manage lightweight connection requests without turning the product into a chat app."
      eyebrow="Team workspace"
      actions={<SignOutForm />}
    >
      <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-6">
          <SectionCard
            title="Your team-finder profile"
            eyebrow="Discovery profile"
            description="This profile stays aligned with your player baseline while adding visibility, schedule structure, comms style, and discovery-specific context."
          >
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-5">
                <p className="text-sm text-slate-500">Visibility</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <TeamFinderVisibilityBadge visibility={workspace.viewer.visibility} />
                  <span className="text-sm text-slate-600">
                    {formatVisibilityLabel(workspace.viewer.visibility)}
                  </span>
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-5">
                <p className="text-sm text-slate-500">Role focus</p>
                <p className="mt-3 text-lg font-semibold text-ink">
                  {workspace.viewerSummary.mainRoleLabel}
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  {workspace.viewerSummary.regionLabel} • {workspace.viewerSummary.rankBandLabel}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-5">
                <p className="text-sm text-slate-500">Availability</p>
                <p className="mt-3 text-lg font-semibold text-ink">
                  {workspace.profileForm.availabilityPreview}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <TeamFinderProfileForm
                initialValues={workspace.profileForm.initialValues}
              />
            </div>
          </SectionCard>

          <SectionCard
            title="Search player pool"
            eyebrow="Compatibility search"
            description="Filters stay deterministic and grounded in profile data: region, rank, role, schedule overlap, language, agents, and comms style."
          >
            <TeamFinderSearchFilters
              values={workspace.filters.values}
              errors={workspace.filters.errors}
              hasActiveFilters={workspace.filters.hasActiveFilters}
              activeFilterCount={workspace.filters.activeFilterCount}
              visibleCandidates={workspace.counts.visibleCandidates}
              candidatePool={workspace.counts.candidatePool}
              options={workspace.filterOptions}
            />
          </SectionCard>

          <SectionCard
            title="Compatible players"
            eyebrow="Discovery results"
            description="Compatibility scoring favors complementary roles, close rank bands, overlapping schedule blocks, and shared language coverage."
          >
            {workspace.candidates.length === 0 ? (
              <EmptyState
                title={
                  workspace.filters.hasActiveFilters
                    ? "No players match this filter set"
                    : "No discoverable players yet"
                }
                description={
                  workspace.filters.hasActiveFilters
                    ? "Clear or relax the current filters to widen the visible pool."
                    : "Create more public profiles in local development, or switch your own profile out of private mode when you are ready to be discoverable."
                }
                action={
                  workspace.filters.hasActiveFilters ? (
                    <Link
                      href={"/dashboard/team-finder" as Route}
                      className="inline-flex rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink ring-1 ring-slate-300 transition hover:bg-slate-100"
                    >
                      Clear filters
                    </Link>
                  ) : null
                }
              />
            ) : (
              <div className="space-y-4">
                {workspace.candidates.map((candidate) => (
                  <TeamFinderCandidateCard
                    key={candidate.userId}
                    candidate={candidate}
                  />
                ))}
              </div>
            )}
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard
            title="Discovery posture"
            eyebrow="Scoring model"
            description="Discovery stays explainable: no hidden social graph, no opaque ranking model, and no live chat layer."
          >
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
                  <p className="text-sm text-slate-500">Visible candidates</p>
                  <p className="mt-2 text-2xl font-semibold text-ink">
                    {workspace.counts.visibleCandidates}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
                  <p className="text-sm text-slate-500">Connected players</p>
                  <p className="mt-2 text-2xl font-semibold text-ink">
                    {workspace.counts.activeConnections}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 px-4 py-4 text-sm leading-6 text-slate-600">
                <p>
                  Role complement carries the most weight, followed by rank proximity
                  and schedule overlap. Shared language coverage is a lighter tiebreaker.
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-4 text-sm leading-6 text-slate-600">
                <p>
                  Current viewer baseline: {workspace.viewerSummary.regionLabel} •{" "}
                  {workspace.viewerSummary.rankBandLabel} •{" "}
                  {workspace.viewerSummary.mainRoleLabel}
                </p>
                <p className="mt-2">
                  Structured availability: {workspace.viewerSummary.availabilityLabel}
                </p>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Incoming requests"
            eyebrow="Inbox"
            description="Accept or decline requests without leaving the workspace."
          >
            {workspace.incomingRequests.length === 0 ? (
              <EmptyState
                title="No incoming requests"
                description="When another player reaches out, the request will appear here with their compatibility summary and note."
              />
            ) : (
              <div className="space-y-3">
                {workspace.incomingRequests.map((item) => (
                  <TeamFinderRequestCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Outgoing requests"
            eyebrow="Pending outreach"
            description="Keep an eye on who you already contacted so you do not duplicate requests."
          >
            {workspace.outgoingRequests.length === 0 ? (
              <EmptyState
                title="No outgoing requests"
                description="Send a request from a compatible player card when you find a good fit."
              />
            ) : (
              <div className="space-y-3">
                {workspace.outgoingRequests.map((item) => (
                  <TeamFinderRequestCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Connections"
            eyebrow="Active network"
            description="Accepted connections stay visible for manual contact handoff and future lightweight team flows."
          >
            {workspace.activeConnections.length === 0 ? (
              <EmptyState
                title="No accepted connections yet"
                description="Accepted requests will move here once both sides commit to queueing together."
              />
            ) : (
              <div className="space-y-3">
                {workspace.activeConnections.map((item) => (
                  <TeamFinderRequestCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Moderation hooks"
            eyebrow="Safety posture"
            description="Reports are lightweight now, but the data shape is ready for later moderation tooling."
          >
            <div className="space-y-3 text-sm leading-6 text-slate-600">
              <p className="rounded-2xl bg-slate-50 px-4 py-4">
                Profile reports capture a reason, optional note, reporter, target
                profile, and moderation status without exposing those internals in the
                discovery UI.
              </p>
              <p className="rounded-2xl bg-slate-50 px-4 py-4">
                Accepted connections still stop at contact handoff in this MVP. No
                real-time chat or presence system is introduced here.
              </p>
            </div>
          </SectionCard>
        </div>
      </div>
    </AppShell>
  );
}
