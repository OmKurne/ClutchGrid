import type { Metadata } from "next";
import Link from "next/link";

import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/primitives/empty-state";
import { SectionCard } from "@/components/primitives/section-card";
import { StatusBadge } from "@/components/primitives/status-badge";
import { requireOnboardedUser } from "@/features/auth/server/session";
import type { MatchHistorySearchParams } from "@/features/dashboard/domain/match-history";
import { getDashboardShellData } from "@/features/dashboard/server/dashboard-service";
import { getMatchHistoryDashboardData } from "@/features/dashboard/server/match-history-service";
import { MatchCard } from "@/features/dashboard/ui/match-card";
import { MatchHistoryFilters } from "@/features/dashboard/ui/match-history-filters";
import { RankedPerformanceList } from "@/features/dashboard/ui/ranked-performance-list";
import { SignOutForm } from "@/features/dashboard/ui/sign-out-form";
import { SummaryStatCard } from "@/features/dashboard/ui/summary-stat-card";
import { createPageMetadata } from "@/lib/metadata";
import { themeClasses } from "@/lib/theme";

export const metadata: Metadata = createPageMetadata({
  title: "VALORANT Match History Dashboard",
  description:
    "Review the latest 20 VALORANT matches in Clutchgrid with filters, summary widgets, recent-form tracking, and expandable match detail cards.",
  path: "/dashboard",
});

interface DashboardPageProps {
  searchParams: Promise<MatchHistorySearchParams>;
}

function formatDateTime(value: Date | null | undefined) {
  if (!value) {
    return "Not recorded";
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

function getSummaryTone(value: "positive" | "negative" | "neutral") {
  if (value === "neutral") {
    return "default" as const;
  }

  return value;
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const resolvedSearchParams = await searchParams;
  const viewer = await requireOnboardedUser("/dashboard");
  const [dashboard, matchHistory] = await Promise.all([
    getDashboardShellData(viewer.user.id),
    getMatchHistoryDashboardData(viewer.user.id, resolvedSearchParams),
  ]);

  const hasImportedMatches = matchHistory.counts.totalImportedMatches > 0;
  const hasVisibleMatches = matchHistory.matches.length > 0;
  const analyticsModules = dashboard.modules.filter((module) =>
    [
      "deterministic-analytics",
      "weekly-focus-plans",
      "composition-lab",
    ].includes(module.slug),
  );

  return (
    <AppShell
      title="VALORANT match dashboard"
      description="Scan your latest post-match sample, tighten the filters, and see where your current results, comfort picks, and map pool are holding up or slipping."
      eyebrow="Match review"
      actions={<SignOutForm />}
    >
      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.85fr]">
        <div className="space-y-6">
          <SectionCard
            title="Performance snapshot"
            eyebrow="Last 20 matches"
            description={matchHistory.summary.context}
            action={
              <Link
                href="/dashboard/accounts"
                className={themeClasses.buttonSecondary}
              >
                Manage imports
              </Link>
            }
          >
            {hasImportedMatches ? (
              <div className="space-y-5">
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  <SummaryStatCard
                    title="Win rate"
                    eyebrow="Current sample"
                    value={
                      matchHistory.summary.sampleSize > 0
                        ? `${matchHistory.summary.winRate.value}%`
                        : "No data"
                    }
                    description={
                      matchHistory.summary.sampleSize > 0
                        ? `${matchHistory.summary.visibleRecordLabel} in the visible sample.`
                        : "Clear filters or import more matches to populate this sample."
                    }
                    tone={
                      matchHistory.summary.winRate.value >= 50 ? "positive" : "default"
                    }
                  />

                  <SummaryStatCard
                    title="Recent form"
                    eyebrow="Trend"
                    value={matchHistory.summary.recentForm.label}
                    description={matchHistory.summary.recentForm.summary}
                    tone={getSummaryTone(matchHistory.summary.recentForm.tone)}
                  />

                  <SummaryStatCard
                    title="Visible sample"
                    eyebrow="Coverage"
                    value={`${matchHistory.counts.visibleMatches}`}
                    description={`Showing up to ${matchHistory.filters.limit} matches from ${matchHistory.counts.totalFilteredMatches} filtered results.`}
                  />

                  <SummaryStatCard
                    title="Best maps"
                    eyebrow="Map pool"
                    tone="positive"
                  >
                    <RankedPerformanceList
                      items={matchHistory.summary.bestMaps}
                      emptyLabel="No map trends are available in the current filtered set."
                    />
                  </SummaryStatCard>

                  <SummaryStatCard
                    title="Worst maps"
                    eyebrow="Map pool"
                    tone="negative"
                  >
                    <RankedPerformanceList
                      items={matchHistory.summary.worstMaps}
                      emptyLabel="No weak map sample is available yet for this filtered view."
                    />
                  </SummaryStatCard>

                  <SummaryStatCard
                    title="Best agents"
                    eyebrow="Agent pool"
                    tone="positive"
                  >
                    <RankedPerformanceList
                      items={matchHistory.summary.bestAgents}
                      emptyLabel="No agent trends are available in the current filtered set."
                    />
                  </SummaryStatCard>

                  <SummaryStatCard
                    title="Worst agents"
                    eyebrow="Agent pool"
                    tone="negative"
                  >
                    <RankedPerformanceList
                      items={matchHistory.summary.worstAgents}
                      emptyLabel="No weak agent sample is available yet for this filtered view."
                    />
                  </SummaryStatCard>
                </div>
              </div>
            ) : (
              <EmptyState
                title="Bring in your first match sample"
                description="Import a manual payload or run a mock provider sync from the imports workspace to unlock your Clutchgrid match dashboard."
                action={
                  <Link
                    href="/dashboard/accounts"
                    className={themeClasses.buttonSecondary}
                  >
                    Open accounts workspace
                  </Link>
                }
              />
            )}
          </SectionCard>

          {hasImportedMatches ? (
            <SectionCard
              title="Filter controls"
              eyebrow="Scoped review"
              description="Slice the dashboard by map, agent, queue, result, or date range without breaking the summary context."
            >
              <MatchHistoryFilters
                values={matchHistory.filters.values}
                errors={matchHistory.filters.errors}
                hasActiveFilters={matchHistory.filters.hasActiveFilters}
                activeFilterCount={matchHistory.filters.activeFilterCount}
                totalImportedMatches={matchHistory.counts.totalImportedMatches}
                totalFilteredMatches={matchHistory.counts.totalFilteredMatches}
                visibleMatches={matchHistory.counts.visibleMatches}
                options={matchHistory.filterOptions}
              />
            </SectionCard>
          ) : null}

          <SectionCard
            title="Recent matches"
            eyebrow="Detail cards"
            description="Keep the headline view scannable, then expand into provenance and participant context when you want a deeper review."
          >
            {hasVisibleMatches ? (
              <div className="space-y-4">
                {matchHistory.matches.map((match) => (
                  <MatchCard key={match.id} match={match} />
                ))}
              </div>
            ) : (
              <EmptyState
                title={matchHistory.emptyState.title}
                description={matchHistory.emptyState.description}
                action={
                  matchHistory.filters.hasActiveFilters ? (
                    <Link
                      href="/dashboard"
                      className={themeClasses.buttonSecondary}
                    >
                      Clear filters
                    </Link>
                  ) : (
                    <Link
                      href="/dashboard/accounts"
                      className={themeClasses.buttonSecondary}
                    >
                      Import matches
                    </Link>
                  )
                }
              />
            )}
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard
            title="Player baseline"
            eyebrow="Profile context"
            description="Clutchgrid keeps later insights anchored to this player profile instead of broad global assumptions."
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className={themeClasses.statTile}>
                <p className="text-sm text-muted">Display name</p>
                <p className="mt-2 text-lg font-semibold text-ink">
                  {dashboard.viewer.displayName}
                </p>
              </div>
              <div className={themeClasses.statTile}>
                <p className="text-sm text-muted">Profile completion</p>
                <p className="mt-2 text-lg font-semibold text-ink">
                  {dashboard.completion.completionPercent}%
                </p>
              </div>
              <div className={themeClasses.statTile}>
                <p className="text-sm text-muted">Region and rank</p>
                <p className="mt-2 text-lg font-semibold text-ink">
                  {dashboard.viewer.region} • {dashboard.viewer.rankBand}
                </p>
              </div>
              <div className={themeClasses.statTile}>
                <p className="text-sm text-muted">Main role</p>
                <p className="mt-2 text-lg font-semibold text-ink">
                  {dashboard.viewer.mainRole}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <div className={`${themeClasses.panelSubtle} px-4 py-4`}>
                <p className="text-sm font-medium text-ink">Preferred agents</p>
                <p className="mt-2 text-sm leading-6 text-muted">
                  {dashboard.viewer.preferredAgents.join(", ")}
                </p>
              </div>
              <div className={`${themeClasses.panelSubtle} px-4 py-4`}>
                <p className="text-sm font-medium text-ink">Weekly goals</p>
                <p className="mt-2 text-sm leading-6 text-muted">
                  {dashboard.viewer.weeklyGoals.join(", ")}
                </p>
              </div>
              <div className={`${themeClasses.panelSubtle} px-4 py-4`}>
                <p className="text-sm font-medium text-ink">Schedule and languages</p>
                <p className="mt-2 text-sm leading-6 text-muted">
                  {dashboard.viewer.scheduleSummary ?? "Schedule not added yet"} •{" "}
                  {dashboard.viewer.languages.join(", ")}
                </p>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Import posture"
            eyebrow="Data readiness"
            description="This dashboard only uses stored post-match history with traceable provenance. No live assistance is involved."
          >
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className={themeClasses.statTile}>
                  <p className="text-sm text-muted">Linked accounts</p>
                  <p className="mt-2 text-2xl font-semibold text-ink">
                    {dashboard.counts.linkedGameAccounts}
                  </p>
                </div>
                <div className={themeClasses.statTile}>
                  <p className="text-sm text-muted">Imported matches</p>
                  <p className="mt-2 text-2xl font-semibold text-ink">
                    {dashboard.counts.matches}
                  </p>
                </div>
              </div>

              <div className={`${themeClasses.panelSubtle} px-4 py-4`}>
                <p className="text-sm font-medium text-ink">Dashboard status</p>
                <p className="mt-2 text-sm leading-6 text-muted">
                  {hasImportedMatches
                    ? `Showing the latest ${matchHistory.counts.visibleMatches} matches with expandable provenance and filter-aware summaries.`
                    : "Waiting on your first imported match set before the dashboard can surface meaningful trends."}
                </p>
              </div>

              <Link
                href="/dashboard/accounts"
                className={themeClasses.buttonPrimary}
              >
                Open accounts workspace
              </Link>
            </div>
          </SectionCard>

          <SectionCard
            title="Connected workspaces"
            eyebrow="Shared data model"
            description="These modules build on the same stored profile, match, and analytics data so the product stays explainable and consistent."
          >
            <div className="space-y-3">
              {analyticsModules.map((module) => (
                <article
                  key={module.slug}
                  className={`${themeClasses.panelSubtle} px-4 py-4`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-ink">{module.title}</p>
                      <p className="mt-1 text-sm leading-6 text-muted">
                        {module.summary}
                      </p>
                    </div>
                    <StatusBadge status={module.status}>{module.status}</StatusBadge>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-ink/90">
                    {module.nextAction}
                  </p>
                </article>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            title="Profile audit"
            eyebrow="Quick context"
            description="A fast reference so every dashboard review stays tied to your actual setup."
          >
            <div className="space-y-3 text-sm leading-6 text-muted">
              <p className={`${themeClasses.panelSubtle} px-4 py-4`}>
                Onboarding completed {formatDateTime(dashboard.viewer.onboardingCompletedAt)}.
              </p>
              <p className={`${themeClasses.panelSubtle} px-4 py-4`}>
                Playstyle notes: {dashboard.viewer.playStyleNotes ?? "No notes added yet."}
              </p>
            </div>
          </SectionCard>
        </div>
      </div>
    </AppShell>
  );
}
