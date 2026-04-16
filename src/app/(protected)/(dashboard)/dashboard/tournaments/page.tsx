import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/primitives/empty-state";
import { SectionCard } from "@/components/primitives/section-card";
import { requireOnboardedUser } from "@/features/auth/server/session";
import { SignOutForm } from "@/features/dashboard/ui/sign-out-form";
import { getTournamentWorkspaceData } from "@/features/tournaments/server/tournament-service";
import { CreateTournamentForm } from "@/features/tournaments/ui/create-tournament-form";
import { TournamentCard } from "@/features/tournaments/ui/tournament-card";
import { createPageMetadata } from "@/lib/metadata";
import { themeClasses } from "@/lib/theme";

export const metadata: Metadata = createPageMetadata({
  title: "VALORANT Tournament Workspace",
  description:
    "Create lightweight VALORANT tournaments in Clutchgrid, register players or teams, generate brackets, and keep match reporting easy to follow.",
  path: "/dashboard/tournaments",
});

export default async function TournamentsPage() {
  const viewer = await requireOnboardedUser("/dashboard/tournaments");
  const workspace = await getTournamentWorkspaceData(viewer.user.id);

  return (
    <AppShell
      title="Tournament workspace"
      description="Run small community brackets without admin sprawl: create the event, register entrants, generate a single-elimination bracket, and keep match reporting easy to scan."
      eyebrow="Tournament workspace"
      actions={<SignOutForm />}
    >
      <div className="theme-compat grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-6">
          <SectionCard
            title="Tournament publishing"
            eyebrow="Admin flow"
            description="Only admins can publish Clutchgrid tournaments. Participants can still browse events, register when eligible, and report match outcomes from the same workspace."
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <div className={themeClasses.statTile}>
                <p className="text-sm text-slate-500">Organizer</p>
                <p className="mt-2 text-lg font-semibold text-ink">
                  {workspace.viewerSummary.displayName}
                </p>
              </div>
              <div className={themeClasses.statTile}>
                <p className="text-sm text-slate-500">Home region</p>
                <p className="mt-2 text-lg font-semibold text-ink">
                  {workspace.viewerSummary.regionLabel}
                </p>
              </div>
              <div className={themeClasses.statTile}>
                <p className="text-sm text-slate-500">Live discoverable events</p>
                <p className="mt-2 text-lg font-semibold text-ink">
                  {workspace.stats.discoverableCount}
                </p>
              </div>
            </div>

            <div className="mt-6">
              {workspace.viewerSummary.isAdmin && workspace.createForm ? (
                <CreateTournamentForm initialValues={workspace.createForm.initialValues} />
              ) : (
                <EmptyState
                  title="Tournament publishing is admin-controlled"
                  description="You can still browse brackets, register when eligible, and report results. Publishing new tournaments is reserved for admins."
                />
              )}
            </div>
          </SectionCard>

          <SectionCard
            title="Joinable tournaments"
            eyebrow="Participant flow"
            description="Browse registration-open tournaments that you have not joined yet. Each card opens into the same bracket view used by organizers."
          >
            {workspace.openTournaments.length === 0 ? (
              <EmptyState
                title="No open tournaments right now"
                description="Create one yourself for local MVP review, or seed more events in development to exercise the participant workflow."
              />
            ) : (
              <div className="space-y-4">
                {workspace.openTournaments.map((tournament) => (
                  <TournamentCard key={tournament.id} tournament={tournament} />
                ))}
              </div>
            )}
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard
            title="Your organizer queue"
            eyebrow="Owned tournaments"
            description="These are the events where you control bracket generation, reporting review, and result correction."
          >
            {workspace.organizerTournaments.length === 0 ? (
              <EmptyState
                title="No tournaments created yet"
                description="Create your first small bracket to test the organizer flow end to end."
              />
            ) : (
              <div className="space-y-4">
                {workspace.organizerTournaments.map((tournament) => (
                  <TournamentCard key={tournament.id} tournament={tournament} />
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Events you joined"
            eyebrow="Participant queue"
            description="Track brackets where you already have a slot so you can jump straight into reporting or bracket review."
          >
            {workspace.participantTournaments.length === 0 ? (
              <EmptyState
                title="No active registrations yet"
                description="Once you join a tournament, it will stay visible here until the event is finished."
              />
            ) : (
              <div className="space-y-4">
                {workspace.participantTournaments.map((tournament) => (
                  <TournamentCard key={tournament.id} tournament={tournament} />
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Tournament rules"
            eyebrow="Eligibility and conduct"
            description="Keep the rules sharp, transparent, and easy to review before players register."
          >
            <div className="space-y-3 text-sm leading-6 text-slate-600">
              <p className={`${themeClasses.panelSubtle} px-4 py-4`}>
                Single elimination only. Seeding follows registration order for now,
                which keeps bracket generation deterministic and easy to test.
              </p>
              <p className={`${themeClasses.panelSubtle} px-4 py-4`}>
                Participants can report results, but the organizer still owns final
                confirmation and correction so bracket state stays trustworthy.
              </p>
              <p className="rounded-2xl border border-danger/35 bg-danger/10 px-4 py-4 text-danger-foreground">
                False rankers, fraudulent rank claims, and smurfs can be
                disqualified and banned from future Clutchgrid tournaments if a
                review confirms the violation.
              </p>
            </div>
          </SectionCard>
        </div>
      </div>
    </AppShell>
  );
}
