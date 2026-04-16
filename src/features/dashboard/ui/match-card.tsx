import { formatMatchResultLabel } from "@/features/dashboard/domain/match-history";
import { cn } from "@/lib/utils";

interface MatchParticipantSnapshot {
  id: string;
  playerHandle: string;
  teamLabel: string;
  agent: string;
  rankBand: string | null;
  kills: number;
  deaths: number;
  assists: number;
  averageCombatScore: number | null;
  isPremade: boolean;
}

interface MatchCardProps {
  match: {
    id: string;
    startedAt: Date;
    map: string;
    agent: string;
    queueTypeLabel: string;
    result: "WIN" | "LOSS" | "DRAW";
    scoreFor: number;
    scoreAgainst: number;
    kills: number;
    deaths: number;
    assists: number;
    averageCombatScore: number | null;
    headshotPercentage: number | null;
    linkedAccountDisplayName: string | null;
    providerDisplayName: string;
    sourceKindLabel: string;
    latestImportRecord: {
      importedAt: Date;
      sourceCapturedAt: Date | null;
      sourceKindLabel: string;
    } | null;
    participantSnapshots: MatchParticipantSnapshot[];
  };
}

const resultBadgeStyles = {
  WIN: "border-success/40 bg-success/12 text-success-foreground",
  LOSS: "border-danger/40 bg-danger/12 text-danger-foreground",
  DRAW: "border-border/55 bg-panel-muted/80 text-muted",
} as const;

function formatDateTime(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

function formatHeadshotPercentage(value: number | null) {
  if (value == null) {
    return "Not recorded";
  }

  return `${Math.round(value)}%`;
}

export function MatchCard({ match }: MatchCardProps) {
  return (
    <details className="group rounded-[1.75rem] border border-border/55 bg-panel/84 p-5 shadow-panel transition open:shadow-glow">
      <summary className="list-none cursor-pointer">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={cn(
                  "inline-flex rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em]",
                  resultBadgeStyles[match.result],
                )}
              >
                {formatMatchResultLabel(match.result)}
              </span>
              <p className="text-sm font-medium text-muted">
                {match.queueTypeLabel}
              </p>
            </div>

            <div>
              <h3 className="font-display text-2xl font-semibold text-ink">
                {match.map}
              </h3>
              <p className="mt-1 text-sm leading-6 text-muted">
                {match.agent} • Scoreline {match.scoreFor}-{match.scoreAgainst}
              </p>
            </div>
          </div>

          <div className="text-left xl:text-right">
            <p className="text-sm font-medium text-ink">
              {formatDateTime(match.startedAt)}
            </p>
            <p className="mt-2 text-sm text-muted">
              {match.linkedAccountDisplayName ?? match.providerDisplayName}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <div className="theme-stat-tile">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
              K / D / A
            </p>
            <p className="mt-2 text-xl font-semibold text-ink">
              {match.kills}/{match.deaths}/{match.assists}
            </p>
          </div>
          <div className="theme-stat-tile">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
              ACS
            </p>
            <p className="mt-2 text-xl font-semibold text-ink">
              {match.averageCombatScore ?? "Not recorded"}
            </p>
          </div>
          <div className="theme-stat-tile">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
              HS%
            </p>
            <p className="mt-2 text-xl font-semibold text-ink">
              {formatHeadshotPercentage(match.headshotPercentage)}
            </p>
          </div>
          <div className="theme-stat-tile">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
              Source
            </p>
            <p className="mt-2 text-xl font-semibold text-ink">
              {match.sourceKindLabel}
            </p>
          </div>
          <div className="theme-stat-tile">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
              Details
            </p>
            <p className="mt-2 text-sm font-semibold text-ink">
              Expand for lineup context and import provenance
            </p>
          </div>
        </div>
      </summary>

      <div className="mt-6 space-y-5 border-t border-border/50 pt-6">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="theme-stat-tile">
            <p className="text-sm text-muted">Imported via</p>
            <p className="mt-2 text-sm font-semibold text-ink">
              {match.providerDisplayName}
            </p>
          </div>
          <div className="theme-stat-tile">
            <p className="text-sm text-muted">Linked account</p>
            <p className="mt-2 text-sm font-semibold text-ink">
              {match.linkedAccountDisplayName ?? "Not attached"}
            </p>
          </div>
          <div className="theme-stat-tile">
            <p className="text-sm text-muted">Imported at</p>
            <p className="mt-2 text-sm font-semibold text-ink">
              {match.latestImportRecord
                ? formatDateTime(match.latestImportRecord.importedAt)
                : "Not recorded"}
            </p>
          </div>
          <div className="theme-stat-tile">
            <p className="text-sm text-muted">Captured from source</p>
            <p className="mt-2 text-sm font-semibold text-ink">
              {match.latestImportRecord?.sourceCapturedAt
                ? formatDateTime(match.latestImportRecord.sourceCapturedAt)
                : "Not recorded"}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted">
              Participant snapshots
            </p>
            <p className="text-sm text-muted">
              {match.participantSnapshots.length} recorded
            </p>
          </div>

          {match.participantSnapshots.length === 0 ? (
            <div className="theme-empty-state px-4 py-4 text-sm leading-6 text-muted">
              No participant snapshots were imported for this match.
            </div>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {match.participantSnapshots.map((participant) => (
                <div
                  key={participant.id}
                  className="theme-panel-subtle px-4 py-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-ink">
                        {participant.playerHandle}
                      </p>
                      <p className="mt-1 text-sm text-muted">
                        {participant.teamLabel} • {participant.agent}
                        {participant.rankBand ? ` • ${participant.rankBand}` : ""}
                      </p>
                    </div>
                    {participant.isPremade ? (
                      <span className="rounded-full border border-border/50 bg-panel px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-muted">
                        Premade
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-700">
                    {participant.kills}/{participant.deaths}/{participant.assists}
                    {participant.averageCombatScore != null
                      ? ` • ${participant.averageCombatScore} ACS`
                      : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </details>
  );
}
