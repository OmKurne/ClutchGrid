import type { Metadata } from "next";
import Link from "next/link";

import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/primitives/empty-state";
import { SectionCard } from "@/components/primitives/section-card";
import { requireOnboardedUser } from "@/features/auth/server/session";
import { SignOutForm } from "@/features/dashboard/ui/sign-out-form";
import {
  generateWeeklyPlanAction,
  saveWeeklyPlanFocusAction,
  submitWeeklyPlanCheckInAction,
} from "@/features/weekly-plans/actions";
import { weeklyPlanGoalDefinitions } from "@/features/weekly-plans/domain/goal-library";
import { getWeeklyPlanWorkspaceData } from "@/features/weekly-plans/server/weekly-plan-service";
import { GenerateWeeklyPlanForm } from "@/features/weekly-plans/ui/generate-weekly-plan-form";
import { WeeklyPlanCheckInForm } from "@/features/weekly-plans/ui/weekly-plan-check-in-form";
import { WeeklyPlanFocusForm } from "@/features/weekly-plans/ui/weekly-plan-focus-form";
import { WeeklyPlanPatternCard } from "@/features/weekly-plans/ui/weekly-plan-pattern-card";
import { WeeklyPlanStepCard } from "@/features/weekly-plans/ui/weekly-plan-step-card";
import { WeeklyPlanSupportNoteCard } from "@/features/weekly-plans/ui/weekly-plan-support-note-card";
import { createPageMetadata } from "@/lib/metadata";
import { themeClasses } from "@/lib/theme";

export const metadata: Metadata = createPageMetadata({
  title: "VALORANT Weekly Training Plans and Improvement Workflow",
  description:
    "Use Clutchgrid to turn imported VALORANT matches, deterministic analytics, structured improvement goals, and curated coaching knowledge into a weekly step-by-step training plan.",
  path: "/dashboard/plans",
});

function formatDateTime(value: Date | null | undefined) {
  if (!value) {
    return "Not yet";
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

function getFocusSourceLabel(value: "explicit" | "profile_defaults") {
  return value === "explicit"
    ? "Saved weekly focus"
    : "Profile defaults";
}

export default async function WeeklyPlansPage() {
  const viewer = await requireOnboardedUser("/dashboard/plans");
  const workspace = await getWeeklyPlanWorkspaceData(viewer.user.id);
  const currentFocusLabels =
    workspace.focus.selectedGoals.length > 0
      ? workspace.focus.selectedGoals.map(
          (goalKey) =>
            weeklyPlanGoalDefinitions.find((goal) => goal.key === goalKey)?.label ??
            goalKey,
        )
      : [];
  const hasImportedMatches = workspace.counts.totalMatches > 0;

  return (
    <AppShell
      title="Weekly plans"
      description="Clutchgrid turns imported matches, deterministic signals, saved improvement goals, and curated coaching knowledge into a step-by-step weekly training system."
      eyebrow="Flagship workflow"
      actions={<SignOutForm />}
    >
      <div className="grid gap-6 xl:grid-cols-[1.22fr_0.78fr]">
        <div className="space-y-6">
          <SectionCard
            title="Set the improvement focus"
            eyebrow="What do you want to improve in your gameplay?"
            description="Pick the one to three areas you want Clutchgrid to bias toward when it composes the next plan. Your saved focus is versioned into future plan snapshots so progress stays comparable over time."
          >
            {hasImportedMatches ? (
              <div className="space-y-5">
                <div className={`${themeClasses.panelSubtle} px-4 py-4`}>
                  <p className={themeClasses.eyebrow}>
                    {getFocusSourceLabel(workspace.focus.sourceKind)}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-muted">
                    {currentFocusLabels.length > 0
                      ? `Current focus: ${currentFocusLabels.join(", ")}.`
                      : "No focus has been saved yet, so Clutchgrid will fall back to profile defaults or inferred coaching lanes."}
                    {workspace.focus.customFocusNote
                      ? ` "${workspace.focus.customFocusNote}"`
                      : ""}
                  </p>
                </div>

                <WeeklyPlanFocusForm
                  action={saveWeeklyPlanFocusAction}
                  initialGoals={workspace.focus.selectedGoals}
                  initialCustomFocusNote={workspace.focus.customFocusNote}
                />
              </div>
            ) : (
              <EmptyState
                title="Import a match sample first"
                description="As soon as your first match lands, this focus prompt becomes the front door to the flagship weekly-planning workflow."
                action={
                  <Link href="/dashboard/accounts" className={themeClasses.buttonSecondary}>
                    Import matches
                  </Link>
                }
              />
            )}
          </SectionCard>

          <SectionCard
            title="Generate the current plan"
            eyebrow="Versioned snapshot"
            description="Every plan is stored as a versioned snapshot with its source analytics batch, selected goals, and evidence-backed step system."
          >
            <div className="grid gap-4 lg:grid-cols-3">
              <div className={themeClasses.statTile}>
                <p className="text-sm text-muted">Imported matches</p>
                <p className="mt-3 text-3xl font-semibold text-ink">
                  {workspace.counts.totalMatches}
                </p>
              </div>
              <div className={themeClasses.statTile}>
                <p className="text-sm text-muted">Latest analytics signals</p>
                <p className="mt-3 text-3xl font-semibold text-ink">
                  {workspace.analytics.latestInsightCount}
                </p>
              </div>
              <div className={themeClasses.statTile}>
                <p className="text-sm text-muted">Plans stored</p>
                <p className="mt-3 text-3xl font-semibold text-ink">
                  {workspace.counts.totalPlans}
                </p>
              </div>
            </div>

            <div className={`mt-5 ${themeClasses.panelSubtle} px-4 py-4`}>
              <p className="text-sm leading-6 text-muted">
                {workspace.analytics.latestBatchGeneratedAt
                  ? workspace.analytics.latestInsightCount > 0
                    ? `Latest analytics batch generated ${formatDateTime(workspace.analytics.latestBatchGeneratedAt)} with ${workspace.analytics.latestInsightCount} strong signal${workspace.analytics.latestInsightCount === 1 ? "" : "s"}.`
                    : `Latest analytics batch generated ${formatDateTime(workspace.analytics.latestBatchGeneratedAt)} with low or no strong regression signals. Clutchgrid will still build a grounded starter or hybrid plan from your goals, profile context, and current match sample.`
                  : "No analytics batch is stored yet. The first plan generation will create a real batch record before the plan is composed."}
              </p>
            </div>

            <div className="mt-5">
              <GenerateWeeklyPlanForm
                action={generateWeeklyPlanAction}
                disabled={!workspace.analytics.canGenerate}
                helperText={
                  workspace.analytics.blockingMessage ??
                  "Generate a fresh weekly snapshot from imported matches, saved improvement focus, deterministic analytics, and the curated Clutchgrid coaching layer."
                }
              />
            </div>
          </SectionCard>

          <SectionCard
            title="Current weekly plan"
            eyebrow="Signature coaching view"
            description="This is the core Clutchgrid experience: a step-by-step weekly system with evidence, confidence labels, and short tactical focus for the next three games."
          >
            {workspace.currentPlan ? (
              <div className="space-y-6">
                <div className={`${themeClasses.panelStrong} p-6`}>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="max-w-3xl space-y-3">
                      <p className={themeClasses.eyebrow}>
                        {workspace.currentPlan.isLegacySnapshot
                          ? "Legacy snapshot"
                          : `Version ${workspace.currentPlan.version}`}
                      </p>
                      <h2 className="font-display text-4xl font-semibold uppercase tracking-[0.05em] text-ink">
                        {workspace.currentPlan.headline}
                      </h2>
                      <p className="text-base leading-7 text-ink/90">
                        {workspace.currentPlan.objective}
                      </p>
                      <p className="text-sm leading-6 text-muted">
                        {workspace.currentPlan.summary}
                      </p>
                    </div>

                    <div className={`${themeClasses.statTile} min-w-[220px]`}>
                      <p className="text-sm text-muted">Current snapshot</p>
                      <p className="mt-2 text-sm leading-6 text-ink">
                        Created {formatDateTime(workspace.currentPlan.createdAt)}
                      </p>
                      <p className="mt-1 text-sm leading-6 text-ink">
                        Built from {workspace.currentPlan.generatedFromMatchCount} matches
                      </p>
                      <p className="mt-1 text-sm leading-6 text-ink">
                        Source signals {workspace.counts.currentPlanSourceInsightCount}
                      </p>
                      {workspace.currentPlan.isLegacySnapshot ? (
                        <p className="mt-2 text-xs leading-5 text-muted">
                          Adapted from an older Clutchgrid plan row so you can keep the history without resetting your local database.
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 xl:grid-cols-3">
                  {workspace.currentPlan.goalSnapshot.goalLabels.map((label) => (
                    <div key={label} className={`${themeClasses.statTile} px-4 py-4`}>
                      <p className={themeClasses.eyebrow}>Goal focus</p>
                      <p className="mt-2 text-lg font-semibold text-ink">{label}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <p className={themeClasses.eyebrow}>Top patterns detected</p>
                    <h3 className="text-2xl font-semibold text-ink">
                      Why this week looks the way it does
                    </h3>
                  </div>
                  <div className="grid gap-4 xl:grid-cols-3">
                    {workspace.currentPlan.planSnapshot.topPatterns.map((pattern, index) => (
                      <WeeklyPlanPatternCard
                        key={`${pattern.title}-${index}`}
                        pattern={pattern}
                        index={index}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <p className={themeClasses.eyebrow}>Step-by-step system</p>
                    <h3 className="text-2xl font-semibold text-ink">
                      What to do this week
                    </h3>
                  </div>
                  <div className="space-y-4">
                    {workspace.currentPlan.planSnapshot.steps.map((step) => (
                      <WeeklyPlanStepCard key={step.id} step={step} />
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <p className={themeClasses.eyebrow}>Map, agent, and queue notes</p>
                    <h3 className="text-2xl font-semibold text-ink">
                      Tactical guidance around the plan
                    </h3>
                  </div>
                  <div className="grid gap-4 xl:grid-cols-3">
                    {workspace.currentPlan.planSnapshot.supportNotes.map((note) => (
                      <WeeklyPlanSupportNoteCard key={note.title} note={note} />
                    ))}
                  </div>
                </div>

                {workspace.currentPlan.planSnapshot.nextThreeMatchesFocus ? (
                  <div className={`${themeClasses.panel} p-5`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-2">
                        <p className={themeClasses.eyebrow}>Next 3 games focus</p>
                        <h3 className="text-2xl font-semibold text-ink">
                          {workspace.currentPlan.planSnapshot.nextThreeMatchesFocus.title}
                        </h3>
                      </div>
                      <span className={`${themeClasses.statTile} px-3 py-1 text-xs font-semibold text-ink`}>
                        {workspace.currentPlan.planSnapshot.nextThreeMatchesFocus.confidenceLabel}
                      </span>
                    </div>
                    <div className="mt-5 grid gap-3 lg:grid-cols-3">
                      {workspace.currentPlan.planSnapshot.nextThreeMatchesFocus.focusPoints.map(
                        (point) => (
                          <div
                            key={point}
                            className={`${themeClasses.panelSubtle} px-4 py-4 text-sm leading-6 text-ink`}
                          >
                            {point}
                          </div>
                        ),
                      )}
                    </div>
                  </div>
                ) : null}

                <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
                  <div className={`${themeClasses.panel} p-5`}>
                    <p className={themeClasses.eyebrow}>End-of-week review checklist</p>
                    <h3 className="mt-2 text-2xl font-semibold text-ink">
                      Close the loop before next week starts
                    </h3>
                    <div className="mt-5 space-y-3">
                      {workspace.currentPlan.planSnapshot.reviewChecklist.map((item) => (
                        <article
                          key={item.id}
                          className={`${themeClasses.panelSubtle} px-4 py-4`}
                        >
                          <p className="font-medium text-ink">{item.label}</p>
                          <p className="mt-2 text-sm leading-6 text-muted">
                            {item.prompt}
                          </p>
                        </article>
                      ))}
                    </div>
                  </div>

                  <div className={`${themeClasses.panel} p-5`}>
                    <p className={themeClasses.eyebrow}>Knowledge support</p>
                    <h3 className="mt-2 text-2xl font-semibold text-ink">
                      Curated coaching references used by this plan
                    </h3>
                    <div className="mt-5 space-y-3">
                      {workspace.currentPlan.planSnapshot.knowledgeSources.map((source) => (
                        <a
                          key={source.id}
                          href={source.url}
                          target="_blank"
                          rel="noreferrer"
                          className={`${themeClasses.panelSubtle} block px-4 py-4 transition hover:border-accent/50`}
                        >
                          <p className="font-medium text-ink">{source.title}</p>
                          <p className="mt-1 text-sm text-muted">{source.publisher}</p>
                        </a>
                      ))}
                    </div>
                  </div>
                </div>

                <SectionCard
                  title="End-of-week check-in"
                  eyebrow="Feedback loop"
                  description="Tell Clutchgrid whether you followed the plan, whether the target metric improved, and what still felt weak so the next plan starts with better context."
                >
                  {workspace.currentPlan.checkIn ? (
                    <div className={`${themeClasses.panelSubtle} mb-5 px-4 py-4 text-sm leading-6 text-muted`}>
                      Check-in last updated{" "}
                      {formatDateTime(workspace.currentPlan.checkIn.updatedAt)}.
                    </div>
                  ) : null}
                  <WeeklyPlanCheckInForm
                    action={submitWeeklyPlanCheckInAction}
                    weeklyPlanId={workspace.currentPlan.id}
                    initialCheckIn={workspace.currentPlan.checkIn}
                  />
                </SectionCard>
              </div>
            ) : (
              <EmptyState
                title="No weekly plan generated yet"
                description={
                  workspace.analytics.canGenerate
                    ? "Set the focus, generate the plan, and Clutchgrid will turn your imported sample into a weekly step system with tactical next-game guidance."
                    : workspace.analytics.blockingMessage ??
                      "Import more matches before weekly planning becomes meaningful."
                }
                action={
                  workspace.analytics.canGenerate ? null : (
                    <Link href="/dashboard/accounts" className={themeClasses.buttonSecondary}>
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
            title="Planning posture"
            eyebrow="How Clutchgrid is composing this"
            description="Weekly plans stay deterministic first. Strong analytics signals drive the plan when they exist, and lower-data users still get honest starter guidance instead of a blank page."
          >
            <div className="space-y-3 text-sm leading-6 text-muted">
              <div className={`${themeClasses.panelSubtle} px-4 py-4`}>
                Imported matches: {workspace.counts.totalMatches}
              </div>
              <div className={`${themeClasses.panelSubtle} px-4 py-4`}>
                Latest analytics batch:{" "}
                {workspace.analytics.latestBatchGeneratedAt
                  ? formatDateTime(workspace.analytics.latestBatchGeneratedAt)
                  : "Not created yet"}
              </div>
              <div className={`${themeClasses.panelSubtle} px-4 py-4`}>
                Latest insight count: {workspace.analytics.latestInsightCount}
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Recent plan history"
            eyebrow="Versioned snapshots"
            description="Older plans stay intact so future comparison UI can show how your focus, evidence, and outcomes changed over time."
          >
            {workspace.recentPlans.length === 0 ? (
              <EmptyState
                title="No earlier plans yet"
                description="Once you generate against a newer analytics batch or changed focus, older plans will stay here as historical snapshots."
              />
            ) : (
              <div className="space-y-3">
                {workspace.recentPlans.map((plan) => (
                  <article key={plan.id} className={`${themeClasses.panel} p-4`}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="font-medium text-ink">
                        {plan.isLegacySnapshot
                          ? "Legacy snapshot"
                          : `Version ${plan.version}`}
                      </p>
                      <p className="text-sm text-muted">{formatDateTime(plan.createdAt)}</p>
                    </div>
                    <p className="mt-3 text-lg font-semibold text-ink">{plan.headline}</p>
                    <p className="mt-2 text-sm leading-6 text-muted">{plan.summary}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {plan.goalSnapshot.goalLabels.map((label) => (
                        <span
                          key={`${plan.id}-${label}`}
                          className={`${themeClasses.statTile} px-3 py-1 text-xs font-semibold text-ink`}
                        >
                          {label}
                        </span>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Starter-mode honesty"
            eyebrow="Low-data fallback"
            description="If your sample is still thin, Clutchgrid uses your role, saved goals, and curated coaching references to build a useful starter plan without pretending weak data is certain."
          >
            <div className="space-y-3 text-sm leading-6 text-muted">
              <div className={`${themeClasses.panelSubtle} px-4 py-4`}>
                The plan engine only blocks when there are zero imported matches.
              </div>
              <div className={`${themeClasses.panelSubtle} px-4 py-4`}>
                Strong signals raise confidence. Weak samples downgrade the plan into hybrid or starter guidance automatically.
              </div>
              <div className={`${themeClasses.panelSubtle} px-4 py-4`}>
                End-of-week reflections can carry forward into the next version so the plan does not restart from zero.
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </AppShell>
  );
}
