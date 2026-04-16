import type { Metadata } from "next";
import Link from "next/link";
import type { Route } from "next";

import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/primitives/empty-state";
import { SectionCard } from "@/components/primitives/section-card";
import { requireOnboardedUser } from "@/features/auth/server/session";
import { SignOutForm } from "@/features/dashboard/ui/sign-out-form";
import { getTournamentDetailData } from "@/features/tournaments/server/tournament-service";
import { TournamentBracket } from "@/features/tournaments/ui/tournament-bracket";
import { GenerateBracketForm } from "@/features/tournaments/ui/generate-bracket-form";
import { RegisterTournamentForm } from "@/features/tournaments/ui/register-tournament-form";
import { TournamentStatusBadge } from "@/features/tournaments/ui/status-badges";
import { TournamentModerationForm } from "@/features/tournaments/ui/tournament-moderation-form";
import { createPageMetadata } from "@/lib/metadata";
import { themeClasses } from "@/lib/theme";

export const metadata: Metadata = createPageMetadata({
  title: "Tournament Bracket and Match Reporting",
  description:
    "Follow bracket progress, match reporting, and organizer correction flows in the Clutchgrid tournament workspace.",
});

interface TournamentDetailPageProps {
  params: Promise<{
    tournamentId: string;
  }>;
}

export default async function TournamentDetailPage({
  params,
}: TournamentDetailPageProps) {
  const { tournamentId } = await params;
  const viewer = await requireOnboardedUser(`/dashboard/tournaments/${tournamentId}`);
  const detail = await getTournamentDetailData(viewer.user.id, tournamentId);

  return (
    <AppShell
      title={detail.summary.title}
      description="Bracket state, match reporting, and organizer correction all live in one focused workspace so tournament progress stays easy to follow."
      eyebrow="Tournament workspace"
      actions={<SignOutForm />}
    >
      <div className="theme-compat space-y-6">
        <SectionCard
          title="Tournament overview"
          eyebrow="Bracket summary"
          description={
            detail.summary.description ??
            "No organizer description was added for this event."
          }
          action={
            <Link
              href={"/dashboard/tournaments" as Route}
              className={themeClasses.buttonSecondary}
            >
              Back to tournaments
            </Link>
          }
        >
          <div className="grid gap-4 xl:grid-cols-6">
            <div className={`${themeClasses.statTile} xl:col-span-2`}>
              <p className="text-sm text-slate-500">Status</p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <TournamentStatusBadge status={detail.summary.status} />
                <span className="text-sm text-slate-600">
                  {detail.summary.statusLabel}
                </span>
              </div>
            </div>
            <div className={themeClasses.statTile}>
              <p className="text-sm text-slate-500">Region</p>
              <p className="mt-2 text-lg font-semibold text-ink">
                {detail.summary.regionLabel}
              </p>
            </div>
            <div className={themeClasses.statTile}>
              <p className="text-sm text-slate-500">Start time</p>
              <p className="mt-2 text-lg font-semibold text-ink">
                {detail.summary.scheduledAtLabel}
              </p>
            </div>
            <div className={themeClasses.statTile}>
              <p className="text-sm text-slate-500">Organizer</p>
              <p className="mt-2 text-lg font-semibold text-ink">
                {detail.summary.ownerDisplayName}
              </p>
            </div>
            <div className={themeClasses.statTile}>
              <p className="text-sm text-slate-500">Field</p>
              <p className="mt-2 text-lg font-semibold text-ink">
                {detail.summary.entrantCount} / {detail.summary.sizeLabel}
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className={`${themeClasses.panelSubtle} px-4 py-4`}>
              <p className="text-sm text-slate-500">Rank eligibility</p>
              <p className="mt-2 text-lg font-semibold text-ink">
                {detail.summary.rankEligibilityLabel}
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {detail.summary.rankEligibilityHelper}
              </p>
            </div>
            <div className="rounded-[1.5rem] border border-danger/35 bg-danger/10 px-4 py-4">
              <p className="text-sm font-semibold text-danger-foreground">
                Competitive integrity policy
              </p>
              <p className="mt-2 text-sm leading-6 text-danger-foreground">
                False rankers, fraudulent rank claims, and smurfs can be
                disqualified and banned from future Clutchgrid tournaments after
                admin review.
              </p>
            </div>
          </div>
        </SectionCard>

        <div className="grid gap-6 xl:grid-cols-[0.82fr_1.18fr]">
          <div className="space-y-6">
            <SectionCard
              title="Entrants"
              eyebrow="Registered field"
              description="Entrants are stored as relational bracket units. Solo registrations become single-player entrants, while team entries keep a lightweight roster list."
            >
              {detail.entrants.length === 0 ? (
                <EmptyState
                  title="No entrants yet"
                  description="Registration is still empty. Add the first player or team before generating a bracket."
                />
              ) : (
                <div className="space-y-3">
                  {detail.entrants.map((entrant) => (
                    <article
                      key={entrant.id}
                      className={`rounded-2xl border px-4 py-4 ${
                        entrant.isViewerEntrant
                          ? "border-sky-200 bg-sky-50"
                          : "border-border/55 bg-panel-muted/8"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-ink">{entrant.name}</p>
                          <p className="mt-1 text-xs uppercase tracking-[0.22em] text-slate-500">
                            {entrant.entryTypeLabel} • {entrant.seedLabel}
                          </p>
                        </div>
                        {entrant.isViewerEntrant ? (
                          <span className="inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-sky-700">
                            Your slot
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {entrant.members.map((member) => (
                          <span
                            key={member.id}
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                              member.isViewer
                                ? "bg-sky-100 text-sky-700"
                                : member.isLinkedUser
                                  ? "bg-slate-100 text-slate-700"
                                  : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {member.displayName}
                          </span>
                        ))}
                      </div>

                      <div className="mt-4 grid gap-3 md:grid-cols-3">
                        <div className={`${themeClasses.panelSubtle} px-3 py-3`}>
                          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                            In-game name
                          </p>
                          <p className="mt-2 text-sm font-semibold text-ink">
                            {entrant.registrationDetails.inGameName ?? "Not submitted"}
                          </p>
                        </div>
                        <div className={`${themeClasses.panelSubtle} px-3 py-3`}>
                          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                            Current rank
                          </p>
                          <p className="mt-2 text-sm font-semibold text-ink">
                            {entrant.registrationDetails.currentRankLabel ?? "Not submitted"}
                          </p>
                        </div>
                        <div className={`${themeClasses.panelSubtle} px-3 py-3`}>
                          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                            Peak rank
                          </p>
                          <p className="mt-2 text-sm font-semibold text-ink">
                            {entrant.registrationDetails.peakRankLabel ?? "Not submitted"}
                          </p>
                        </div>
                      </div>

                      {entrant.moderation.statusLabel ? (
                        <div className="mt-4 rounded-[1.5rem] border border-danger/35 bg-danger/10 px-4 py-4 text-sm leading-6 text-danger-foreground">
                          <p className="font-semibold">
                            {entrant.moderation.statusLabel} on file
                          </p>
                          <p className="mt-2">
                            {entrant.moderation.reason ??
                              "A moderation note was recorded for this entrant."}
                          </p>
                        </div>
                      ) : null}

                      {entrant.moderation.canModerate && entrant.subjectUserId ? (
                        <div className="mt-4">
                          <TournamentModerationForm
                            tournamentId={detail.summary.id}
                            entrantId={entrant.id}
                            subjectUserId={entrant.subjectUserId}
                            initialStatus={entrant.moderation.status}
                            initialReason={entrant.moderation.reason}
                          />
                        </div>
                      ) : null}
                    </article>
                  ))}
                </div>
              )}
            </SectionCard>

            {detail.summary.registrationState.canRegister ? (
              <SectionCard
                title="Register for this tournament"
                eyebrow="Participant flow"
                description="Choose solo or team mode. Team mode adds your own profile automatically as captain and stores the rest as a lightweight roster."
              >
                <RegisterTournamentForm
                  initialValues={detail.registrationForm.initialValues}
                  viewerDisplayName={detail.viewer.displayName}
                  eligibilityHelper={detail.summary.rankEligibilityHelper}
                />
              </SectionCard>
            ) : (
              <SectionCard
                title={detail.summary.registrationState.title ?? "Registration status"}
                eyebrow="Participant flow"
                description={detail.summary.registrationState.description}
              >
                <EmptyState
                  title={detail.summary.registrationState.title ?? "Registration unavailable"}
                  description={detail.summary.registrationState.description}
                />
              </SectionCard>
            )}

            {detail.summary.canGenerateBracket ? (
              <SectionCard
                title="Generate bracket"
                eyebrow="Organizer action"
                description="Once the field looks right, generate the single-elimination bracket and start reporting."
              >
                <GenerateBracketForm
                  tournamentId={detail.summary.id}
                  entrantCount={detail.summary.entrantCount}
                />
              </SectionCard>
            ) : null}

            <SectionCard
              title="Current stance"
              eyebrow="Viewer context"
              description="Organizer and participant actions share the same page, but permissions stay clearly separated."
            >
              <div className="space-y-3 text-sm leading-6 text-slate-600">
                <p className={`${themeClasses.panelSubtle} px-4 py-4`}>
                  Organizer: {detail.summary.isOrganizer ? "yes" : "no"}
                </p>
                <p className={`${themeClasses.panelSubtle} px-4 py-4`}>
                  Admin: {detail.summary.isAdmin ? "yes" : "no"} • Manage access:{" "}
                  {detail.summary.canManageTournament ? "granted" : "read-only"}
                </p>
                <p className={`${themeClasses.panelSubtle} px-4 py-4`}>
                  Participant: {detail.summary.isParticipant ? "yes" : "no"}
                  {detail.viewer.entrantName ? ` • entrant: ${detail.viewer.entrantName}` : ""}
                </p>
                <p className={`${themeClasses.panelSubtle} px-4 py-4`}>
                  Reported matches: {detail.summary.reportedMatches} • Confirmed
                  matches: {detail.summary.confirmedMatches} • Remaining:{" "}
                  {detail.summary.remainingMatches}
                </p>
                {detail.restriction.statusLabel ? (
                  <p className="rounded-2xl border border-danger/35 bg-danger/10 px-4 py-4 text-danger-foreground">
                    Your tournament status: {detail.restriction.statusLabel}.{" "}
                    {detail.restriction.reason}
                  </p>
                ) : null}
              </div>
            </SectionCard>
          </div>

          <div className="space-y-6">
            <SectionCard
              title="Bracket progress"
              eyebrow="Match state"
              description="Participants can submit outcomes from assigned matches. Organizers can confirm those reports and correct mistakes without breaking later rounds."
            >
              <div className="grid gap-4 md:grid-cols-4">
                <div className={themeClasses.statTile}>
                  <p className="text-sm text-slate-500">Open slots</p>
                  <p className="mt-2 text-2xl font-semibold text-ink">
                    {detail.summary.openSlots}
                  </p>
                </div>
                <div className={themeClasses.statTile}>
                  <p className="text-sm text-slate-500">Total matches</p>
                  <p className="mt-2 text-2xl font-semibold text-ink">
                    {detail.summary.totalMatches}
                  </p>
                </div>
                <div className={themeClasses.statTile}>
                  <p className="text-sm text-slate-500">Reported</p>
                  <p className="mt-2 text-2xl font-semibold text-ink">
                    {detail.summary.reportedMatches}
                  </p>
                </div>
                <div className={themeClasses.statTile}>
                  <p className="text-sm text-slate-500">Confirmed</p>
                  <p className="mt-2 text-2xl font-semibold text-ink">
                    {detail.summary.confirmedMatches}
                  </p>
                </div>
              </div>

              <div className="mt-6">
                {detail.summary.bracketReady ? (
                  <TournamentBracket
                    tournamentId={detail.summary.id}
                    rounds={detail.rounds}
                  />
                ) : (
                  <EmptyState
                    title="Bracket not generated yet"
                    description={
                      detail.summary.canGenerateBracket
                        ? "Generate the bracket from the organizer panel once the field is ready."
                        : "Wait for the organizer to generate the bracket before match reporting begins."
                    }
                  />
                )}
              </div>
            </SectionCard>

            <SectionCard
              title="Rules and enforcement"
              eyebrow="Deterministic behavior"
              description="Tournament operations stay clear and moderation-ready without drifting into heavy admin tooling."
            >
              <div className="space-y-3 text-sm leading-6 text-slate-600">
                <p className={`${themeClasses.panelSubtle} px-4 py-4`}>
                  Bracket generation uses registration order for seeding so local
                  testing stays predictable.
                </p>
                <p className={`${themeClasses.panelSubtle} px-4 py-4`}>
                  Organizer corrections clear invalid downstream winners when an
                  earlier result changes.
                </p>
                <p className="rounded-2xl border border-danger/35 bg-danger/10 px-4 py-4 text-danger-foreground">
                  False rankers, fraudulent rank claims, and smurfs can be
                  disqualified and banned from future tournament participation if
                  an admin review confirms the violation.
                </p>
              </div>
            </SectionCard>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
