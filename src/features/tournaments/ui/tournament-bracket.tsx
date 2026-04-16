import type { TournamentRoundView } from "@/features/tournaments/server/tournament-service";
import { themeClasses } from "@/lib/theme";

import { MatchPartyCodeForm } from "./match-party-code-form";
import { MatchOutcomeForm } from "./match-outcome-form";
import { TournamentMatchStatusBadge } from "./status-badges";

interface TournamentBracketProps {
  tournamentId: string;
  rounds: TournamentRoundView[];
}

export function TournamentBracket({
  tournamentId,
  rounds,
}: TournamentBracketProps) {
  return (
    <div className="theme-compat overflow-x-auto pb-2">
      <div className="flex min-w-max gap-5">
        {rounds.map((round) => (
          <section key={round.roundNumber} className="w-[21rem] space-y-4">
            <div className={`${themeClasses.panelSubtle} px-4 py-4`}>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                Round {round.roundNumber}
              </p>
              <h3 className="mt-2 text-lg font-semibold text-ink">{round.label}</h3>
            </div>

            <div className="space-y-4">
              {round.matches.map((match) => (
                <article
                  key={match.id}
                  className={`${themeClasses.panel} p-5`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                        {match.title}
                      </p>
                      <p className="mt-2 text-sm text-slate-500">
                        {match.bestOfLabel}
                        {match.scheduledAtLabel ? ` • ${match.scheduledAtLabel}` : ""}
                      </p>
                    </div>
                    <TournamentMatchStatusBadge status={match.status} />
                  </div>

                  <div className="mt-5 space-y-3">
                    {[match.teamA, match.teamB].map((team, index) => (
                      <div
                        key={team?.id ?? `${match.id}-${index}`}
                        className={`rounded-2xl border px-4 py-4 ${
                          team?.id === match.winnerTeamId
                            ? "border-emerald-300 bg-emerald-50"
                            : "border-border/55 bg-panel-muted/76"
                        }`}
                      >
                        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                          {index === 0 ? "Team A" : "Team B"}
                        </p>
                        <p className="mt-2 text-sm font-semibold text-ink">
                          {team?.name ?? "Waiting for previous result"}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 space-y-2 text-sm leading-6 text-slate-600">
                    <p>
                      <span className="font-semibold text-ink">Status:</span>{" "}
                      {match.statusLabel}
                    </p>
                    {match.winnerName ? (
                      <p>
                        <span className="font-semibold text-ink">Winner:</span>{" "}
                        {match.winnerName}
                      </p>
                    ) : null}
                    {match.scorelineLabel ? (
                      <p>
                        <span className="font-semibold text-ink">Score:</span>{" "}
                        {match.scorelineLabel}
                      </p>
                    ) : null}
                    <p>
                      <span className="font-semibold text-ink">Party code:</span>{" "}
                      {match.partyCodeState.canView
                        ? match.partyCodeState.value
                        : match.partyCodeState.helper}
                    </p>
                    {match.reportedByLabel ? (
                      <p>
                        <span className="font-semibold text-ink">Reported by:</span>{" "}
                        {match.reportedByLabel}
                      </p>
                    ) : null}
                    {match.reportedAtLabel ? (
                      <p>
                        <span className="font-semibold text-ink">Updated:</span>{" "}
                        {match.reportedAtLabel}
                      </p>
                    ) : null}
                    {match.reportNote ? (
                      <p className={`${themeClasses.panelSubtle} px-3 py-3 text-sm text-slate-600`}>
                        {match.reportNote}
                      </p>
                    ) : null}
                  </div>

                  {!match.participantsReady ? (
                    <div className="mt-4 rounded-2xl border border-dashed border-border/65 bg-panel-muted/72 px-4 py-4 text-sm leading-6 text-slate-600">
                      This slot is waiting for a previous winner before reporting can
                      start.
                    </div>
                  ) : null}

                  {match.partyCodeState.canEdit ? (
                    <div className="mt-5">
                      <MatchPartyCodeForm
                        tournamentId={tournamentId}
                        matchId={match.id}
                        initialPartyCode={match.partyCodeState.value}
                      />
                    </div>
                  ) : null}

                  {match.canReport ? (
                    <div className="mt-5">
                      <MatchOutcomeForm
                        mode="report"
                        tournamentId={tournamentId}
                        matchId={match.id}
                        winnerOptions={match.winnerOptions}
                        initialValues={match.initialValues}
                      />
                    </div>
                  ) : null}

                  {match.canReview ? (
                    <div className="mt-5">
                      <MatchOutcomeForm
                        mode="review"
                        tournamentId={tournamentId}
                        matchId={match.id}
                        winnerOptions={match.winnerOptions}
                        initialValues={match.initialValues}
                      />
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
