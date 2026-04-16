import type {
  LinkedAccountStatusValue,
  ProviderAvailability,
  SyncRunStatusValue,
} from "@/features/game-accounts/domain/provider";
import { cn } from "@/lib/utils";

const linkedAccountStatusLabel: Record<LinkedAccountStatusValue, string> = {
  PENDING: "Pending",
  LINKED: "Linked",
  REQUIRES_REAUTH: "Needs reauth",
  DISCONNECTED: "Disconnected",
};

const linkedAccountStatusStyles: Record<LinkedAccountStatusValue, string> = {
  PENDING: "border-amber-200 bg-amber-50 text-amber-700",
  LINKED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  REQUIRES_REAUTH: "border-rose-200 bg-rose-50 text-rose-700",
  DISCONNECTED: "border-slate-200 bg-slate-50 text-slate-700",
};

const syncRunStatusLabel: Record<SyncRunStatusValue, string> = {
  PENDING: "Pending",
  RUNNING: "Running",
  SUCCEEDED: "Succeeded",
  FAILED: "Failed",
};

const syncRunStatusStyles: Record<SyncRunStatusValue, string> = {
  PENDING: "border-slate-200 bg-slate-50 text-slate-700",
  RUNNING: "border-sky-200 bg-sky-50 text-sky-700",
  SUCCEEDED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  FAILED: "border-rose-200 bg-rose-50 text-rose-700",
};

const providerAvailabilityLabel: Record<ProviderAvailability, string> = {
  available: "Available",
  "approval-required": "Approval required",
  "local-development": "Local dev",
};

const providerAvailabilityStyles: Record<ProviderAvailability, string> = {
  available: "border-emerald-200 bg-emerald-50 text-emerald-700",
  "approval-required": "border-amber-200 bg-amber-50 text-amber-700",
  "local-development": "border-sky-200 bg-sky-50 text-sky-700",
};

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

export function LinkedAccountStatusBadge({
  status,
}: {
  status: LinkedAccountStatusValue;
}) {
  return (
    <Badge
      label={linkedAccountStatusLabel[status]}
      className={linkedAccountStatusStyles[status]}
    />
  );
}

export function SyncRunStatusBadge({
  status,
}: {
  status: SyncRunStatusValue;
}) {
  return (
    <Badge
      label={syncRunStatusLabel[status]}
      className={syncRunStatusStyles[status]}
    />
  );
}

export function ProviderAvailabilityBadge({
  availability,
}: {
  availability: ProviderAvailability;
}) {
  return (
    <Badge
      label={providerAvailabilityLabel[availability]}
      className={providerAvailabilityStyles[availability]}
    />
  );
}
