import type {
  ConnectionRequestStatus,
  VisibilitySetting,
} from "@prisma/client";

import { cn } from "@/lib/utils";

const visibilityStyles: Record<VisibilitySetting, string> = {
  PUBLIC: "border-emerald-200 bg-emerald-50 text-emerald-700",
  CONNECTIONS_ONLY: "border-sky-200 bg-sky-50 text-sky-700",
  PRIVATE: "border-slate-200 bg-slate-50 text-slate-700",
};

const visibilityLabels: Record<VisibilitySetting, string> = {
  PUBLIC: "Public",
  CONNECTIONS_ONLY: "Connections only",
  PRIVATE: "Private",
};

const requestStatusStyles: Record<ConnectionRequestStatus, string> = {
  PENDING: "border-amber-200 bg-amber-50 text-amber-700",
  ACCEPTED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  DECLINED: "border-slate-200 bg-slate-50 text-slate-700",
  WITHDRAWN: "border-slate-200 bg-slate-50 text-slate-700",
};

const requestStatusLabels: Record<ConnectionRequestStatus, string> = {
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  WITHDRAWN: "Withdrawn",
};

const compatibilityStyles = {
  "High fit": "border-emerald-200 bg-emerald-50 text-emerald-700",
  "Solid fit": "border-sky-200 bg-sky-50 text-sky-700",
  "Stretch fit": "border-amber-200 bg-amber-50 text-amber-700",
} as const;

function Badge({
  label,
  className,
}: {
  label: string;
  className: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em]",
        className,
      )}
    >
      {label}
    </span>
  );
}

export function TeamFinderVisibilityBadge({
  visibility,
}: {
  visibility: VisibilitySetting;
}) {
  return (
    <Badge
      label={visibilityLabels[visibility]}
      className={visibilityStyles[visibility]}
    />
  );
}

export function ConnectionRequestStatusBadge({
  status,
}: {
  status: ConnectionRequestStatus;
}) {
  return (
    <Badge
      label={requestStatusLabels[status]}
      className={requestStatusStyles[status]}
    />
  );
}

export function CompatibilityBadge({
  score,
  label,
}: {
  score: number;
  label: "High fit" | "Solid fit" | "Stretch fit";
}) {
  return (
    <Badge
      label={`${score} • ${label}`}
      className={compatibilityStyles[label]}
    />
  );
}
