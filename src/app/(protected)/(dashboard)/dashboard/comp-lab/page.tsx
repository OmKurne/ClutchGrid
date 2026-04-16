import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/primitives/empty-state";
import { SectionCard } from "@/components/primitives/section-card";
import { requireOnboardedUser } from "@/features/auth/server/session";
import type { CompositionLabSearchParams } from "@/features/composition-lab/domain/composition-lab.schemas";
import { getCompositionLabWorkspaceData } from "@/features/composition-lab/server/composition-lab-service";
import { CompositionLabFilters } from "@/features/composition-lab/ui/composition-lab-filters";
import { CompositionRecommendationCard } from "@/features/composition-lab/ui/composition-recommendation-card";
import { CompositionWarningList } from "@/features/composition-lab/ui/composition-warning-list";
import { SignOutForm } from "@/features/dashboard/ui/sign-out-form";
import { createPageMetadata } from "@/lib/metadata";
import { themeClasses } from "@/lib/theme";

export const metadata: Metadata = createPageMetadata({
  title: "VALORANT Team Composition Planner",
  description:
    "Use the Clutchgrid comp planner to explore map-based VALORANT team composition recommendations, alternates, role coverage, and balance warnings.",
  path: "/dashboard/comp-lab",
});

interface CompLabPageProps {
  searchParams: Promise<CompositionLabSearchParams>;
}

export default async function CompLabPage({ searchParams }: CompLabPageProps) {
  const resolvedSearchParams = await searchParams;
  const viewer = await requireOnboardedUser("/dashboard/comp-lab");
  const workspace = await getCompositionLabWorkspaceData(
    viewer.user.id,
    resolvedSearchParams,
  );

  return (
    <AppShell
      title="Map-based team comp planner"
      description="Plan comps for practice blocks and team queue sessions with curated map knowledge, explainable role coverage, and clear balance warnings."
      eyebrow="Comp planner"
      actions={<SignOutForm />}
    >
      <div className="theme-compat grid gap-6 xl:grid-cols-[0.94fr_1.06fr]">
        <div className="space-y-6">
          <SectionCard
            title="Planning inputs"
            eyebrow="Interactive filters"
            description="Select the map first, then tighten the role, agent, queue-size, and playstyle filters until the comp shape feels realistic for your current squad."
          >
            <CompositionLabFilters
              values={workspace.filters.values}
              errors={workspace.filters.errors}
              options={workspace.filters.options}
              viewerSummary={workspace.viewerSummary}
            />
          </SectionCard>

          <SectionCard
            title="Planner posture"
            eyebrow="Curated knowledge base"
            description="This planner is planning guidance only. It uses seeded map templates and transparent scoring rather than opaque generation or live-match logic."
          >
            <div className="grid gap-4 md:grid-cols-3">
              <div className={themeClasses.statTile}>
                <p className="text-sm text-slate-500">Selected map</p>
                <p className="mt-2 text-lg font-semibold text-ink">
                  {workspace.selectionSummary.map || "No map seeded"}
                </p>
              </div>
              <div className={themeClasses.statTile}>
                <p className="text-sm text-slate-500">Seeded templates</p>
                <p className="mt-2 text-lg font-semibold text-ink">
                  {workspace.selectionSummary.templateCountForMap} on this map
                </p>
              </div>
              <div className={themeClasses.statTile}>
                <p className="text-sm text-slate-500">Library coverage</p>
                <p className="mt-2 text-lg font-semibold text-ink">
                  {workspace.librarySummary.templateCount} templates across{" "}
                  {workspace.librarySummary.mapCount} maps
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
              <p className={`${themeClasses.panelSubtle} px-4 py-4`}>
                Queue plan: {workspace.selectionSummary.queueSizeLabel}.
              </p>
              <p className={`${themeClasses.panelSubtle} px-4 py-4`}>
                Playstyle filter: {workspace.selectionSummary.playstyleLabel}.
              </p>
              <p className={`${themeClasses.panelSubtle} px-4 py-4`}>
                The engine explains why a comp is a fit, which roles it covers, and
                where the current player pool still looks thin.
              </p>
            </div>
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard
            title="Recommended comp"
            eyebrow="Primary suggestion"
            description="The top recommendation stays grounded in the selected map, current filter set, and curated template library."
          >
            {workspace.recommendations.primaryRecommendation ? (
              <div className="space-y-6">
                <CompositionWarningList
                  warnings={workspace.recommendations.globalWarnings}
                  title="Current planning warnings"
                />
                <CompositionRecommendationCard
                  recommendation={workspace.recommendations.primaryRecommendation}
                  emphasis="primary"
                />
              </div>
            ) : (
              <EmptyState
                title={
                  workspace.recommendations.emptyState?.title ??
                  "No composition recommendation available"
                }
                description={
                  workspace.recommendations.emptyState?.description ??
                  "Seed the comp library before exploring this planning flow."
                }
              />
            )}
          </SectionCard>

          <SectionCard
            title="Alternate options"
            eyebrow="Map variants"
            description="Alternates keep the same map context while trading pace, utility burden, or comfort overlap."
          >
            {workspace.recommendations.alternateRecommendations.length === 0 ? (
              <EmptyState
                title="No alternates for this map yet"
                description="Add another curated template for this map when you want stronger branch options in the lab."
              />
            ) : (
              <div className="space-y-4">
                {workspace.recommendations.alternateRecommendations.map(
                  (recommendation) => (
                    <CompositionRecommendationCard
                      key={`${recommendation.map}-${recommendation.title}`}
                      recommendation={recommendation}
                    />
                  ),
                )}
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </AppShell>
  );
}
