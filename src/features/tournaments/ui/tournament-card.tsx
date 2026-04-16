import Link from "next/link";
import type { Route } from "next";

import type { TournamentSummaryCard } from "@/features/tournaments/server/tournament-service";
import { themeClasses } from "@/lib/theme";

import { TournamentStatusBadge } from "./status-badges";

interface TournamentCardProps {
  tournament: TournamentSummaryCard;
}

export function TournamentCard({ tournament }: TournamentCardProps) {
  return (
    <article className={`${themeClasses.panel} theme-compat p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <TournamentStatusBadge status={tournament.status} />
          <div>
            <h3 className="text-xl font-semibold text-ink">{tournament.title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {tournament.description ??
                "Tournament details stay lightweight in MVP so the bracket flow can move quickly."}
            </p>
          </div>
        </div>
        <Link
          href={`/dashboard/tournaments/${tournament.id}` as Route}
          className={themeClasses.buttonSecondary}
        >
          Open bracket
        </Link>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className={themeClasses.statTile}>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            Region
          </p>
          <p className="mt-2 text-sm font-semibold text-ink">{tournament.regionLabel}</p>
        </div>
        <div className={themeClasses.statTile}>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            Start time
          </p>
          <p className="mt-2 text-sm font-semibold text-ink">
            {tournament.scheduledAtLabel}
          </p>
        </div>
        <div className={themeClasses.statTile}>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            Entrants
          </p>
          <p className="mt-2 text-sm font-semibold text-ink">
            {tournament.entrantCount} / {tournament.sizeLabel}
          </p>
        </div>
        <div className={themeClasses.statTile}>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            Viewer state
          </p>
          <p className="mt-2 text-sm font-semibold capitalize text-ink">
            {tournament.viewerState}
          </p>
        </div>
      </div>

      <div className="mt-3 rounded-2xl border border-border/55 bg-panel-muted/72 px-4 py-3">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
          Eligibility
        </p>
        <p className="mt-2 text-sm font-semibold text-ink">
          {tournament.rankEligibilityLabel}
        </p>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {tournament.entrantPreview.length > 0 ? (
          tournament.entrantPreview.map((entrantName) => (
            <span
              key={entrantName}
              className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
            >
              {entrantName}
            </span>
          ))
        ) : (
          <span className="text-sm text-slate-500">No entrants yet</span>
        )}
      </div>
    </article>
  );
}
