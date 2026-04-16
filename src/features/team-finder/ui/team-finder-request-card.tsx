import {
  formatRankBandLabel,
  formatRegionLabel,
  formatRoleLabel,
} from "@/features/profile/domain/profile-options";
import { formatAvailabilityLabel } from "@/features/team-finder/domain/team-finder-options";
import type { TeamFinderRequestWorkspaceItem } from "@/features/team-finder/server/team-finder-service";

import { ReportProfileForm } from "./report-profile-form";
import { RequestActionForm } from "./request-action-form";
import {
  CompatibilityBadge,
  ConnectionRequestStatusBadge,
} from "./status-badges";

function formatDateTime(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

export function TeamFinderRequestCard({
  item,
}: {
  item: TeamFinderRequestWorkspaceItem;
}) {
  const isIncoming = item.direction === "incoming";
  const isOutgoing = item.direction === "outgoing";

  return (
    <article className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-semibold text-ink">{item.otherPlayer.displayName}</p>
            <ConnectionRequestStatusBadge status={item.status} />
            <CompatibilityBadge
              score={item.compatibility.score}
              label={item.compatibility.label}
            />
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {formatRegionLabel(item.otherPlayer.region)} •{" "}
            {formatRankBandLabel(item.otherPlayer.rankBand)} •{" "}
            {formatRoleLabel(item.otherPlayer.mainRole)}
          </p>
        </div>
        <p className="text-sm text-slate-500">{formatDateTime(item.updatedAt)}</p>
      </div>

      <div className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
        <p>{item.otherPlayer.scheduleSummary ?? "No free-text schedule note added."}</p>
        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
          {formatAvailabilityLabel(item.otherPlayer.availability)}
        </p>
        <p>{item.compatibility.summary}</p>
        {item.message ? (
          <div className="rounded-2xl bg-slate-50 px-4 py-3 text-slate-700">
            {item.message}
          </div>
        ) : null}
      </div>

      <div className="mt-4 grid gap-3">
        {isIncoming ? (
          <RequestActionForm requestId={item.id} direction="incoming" />
        ) : null}
        {isOutgoing ? (
          <RequestActionForm requestId={item.id} direction="outgoing" />
        ) : null}
        {item.direction === "accepted" ? (
          <div className="rounded-2xl bg-emerald-50 px-4 py-4 text-sm leading-6 text-emerald-800">
            Accepted connection. This MVP stops at contact handoff, so the next step
            is to coordinate outside the app.
          </div>
        ) : null}
        <ReportProfileForm reportedUserId={item.otherPlayer.userId} />
      </div>
    </article>
  );
}
