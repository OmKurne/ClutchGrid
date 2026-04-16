import {
  TournamentMatchStatus,
  TournamentStatus,
} from "@prisma/client";

import { cn } from "@/lib/utils";

interface BadgeProps {
  className?: string;
}

const tournamentStatusStyles: Record<TournamentStatus, string> = {
  DRAFT: "border-border/60 bg-panel-muted/82 text-slate-700",
  REGISTRATION_OPEN: "border-sky-200 bg-sky-50 text-sky-700",
  IN_PROGRESS: "border-amber-200 bg-amber-50 text-amber-700",
  COMPLETED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  CANCELLED: "border-rose-200 bg-rose-50 text-rose-700",
};

const tournamentMatchStatusStyles: Record<TournamentMatchStatus, string> = {
  SCHEDULED: "border-border/60 bg-panel-muted/82 text-slate-700",
  REPORTED: "border-sky-200 bg-sky-50 text-sky-700",
  CONFIRMED: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

function formatTournamentStatusLabel(status: TournamentStatus) {
  switch (status) {
    case TournamentStatus.DRAFT:
      return "Draft";
    case TournamentStatus.REGISTRATION_OPEN:
      return "Registration open";
    case TournamentStatus.IN_PROGRESS:
      return "In progress";
    case TournamentStatus.COMPLETED:
      return "Completed";
    case TournamentStatus.CANCELLED:
      return "Cancelled";
    default:
      return status;
  }
}

function formatTournamentMatchStatusLabel(status: TournamentMatchStatus) {
  switch (status) {
    case TournamentMatchStatus.SCHEDULED:
      return "Scheduled";
    case TournamentMatchStatus.REPORTED:
      return "Reported";
    case TournamentMatchStatus.CONFIRMED:
      return "Confirmed";
    default:
      return status;
  }
}

export function TournamentStatusBadge({
  status,
  className,
}: BadgeProps & { status: TournamentStatus }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em]",
        tournamentStatusStyles[status],
        className,
      )}
    >
      {formatTournamentStatusLabel(status)}
    </span>
  );
}

export function TournamentMatchStatusBadge({
  status,
  className,
}: BadgeProps & { status: TournamentMatchStatus }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em]",
        tournamentMatchStatusStyles[status],
        className,
      )}
    >
      {formatTournamentMatchStatusLabel(status)}
    </span>
  );
}
