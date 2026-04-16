import {
  formatRankBandLabel,
  formatRegionLabel,
  formatRoleLabel,
} from "@/features/profile/domain/profile-options";
import { formatAvailabilityLabel } from "@/features/team-finder/domain/team-finder-options";
import type { TeamFinderCandidateCardData } from "@/features/team-finder/server/team-finder-service";

import { ReportProfileForm } from "./report-profile-form";
import { RequestActionForm } from "./request-action-form";
import { SendConnectionRequestForm } from "./send-connection-request-form";
import {
  CompatibilityBadge,
  TeamFinderVisibilityBadge,
} from "./status-badges";

function RelationshipPanel({
  candidate,
}: {
  candidate: TeamFinderCandidateCardData;
}) {
  if (candidate.relationship.state === "connected") {
    return (
      <div className="rounded-2xl bg-emerald-50 px-4 py-4 text-sm leading-6 text-emerald-800">
        <p className="font-semibold">Connected</p>
        <p className="mt-2">
          This player is already in your team-finder network.
          {candidate.relationship.message
            ? ` Latest note: ${candidate.relationship.message}`
            : " Contact handoff is still manual in the MVP."}
        </p>
      </div>
    );
  }

  if (candidate.relationship.state === "incoming_pending") {
    return (
      <div className="space-y-3 rounded-2xl bg-sky-50 px-4 py-4">
        <div className="text-sm leading-6 text-sky-800">
          <p className="font-semibold">Incoming request</p>
          <p className="mt-2">
            {candidate.relationship.message ??
              "This player already reached out. Accept or decline from here."}
          </p>
        </div>
        <RequestActionForm
          requestId={candidate.relationship.requestId ?? ""}
          direction="incoming"
        />
      </div>
    );
  }

  if (candidate.relationship.state === "outgoing_pending") {
    return (
      <div className="space-y-3 rounded-2xl bg-amber-50 px-4 py-4">
        <div className="text-sm leading-6 text-amber-800">
          <p className="font-semibold">Request pending</p>
          <p className="mt-2">
            {candidate.relationship.message ??
              "Your request is still pending. Withdraw it if your queue plans changed."}
          </p>
        </div>
        <RequestActionForm
          requestId={candidate.relationship.requestId ?? ""}
          direction="outgoing"
        />
      </div>
    );
  }

  return <SendConnectionRequestForm recipientUserId={candidate.userId} />;
}

export function TeamFinderCandidateCard({
  candidate,
}: {
  candidate: TeamFinderCandidateCardData;
}) {
  return (
    <article className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-soft">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-xl font-semibold text-ink">{candidate.displayName}</h3>
            <CompatibilityBadge
              score={candidate.compatibility.score}
              label={candidate.compatibility.label}
            />
            <TeamFinderVisibilityBadge visibility={candidate.visibility} />
          </div>

          <p className="text-sm leading-6 text-slate-600">
            {formatRegionLabel(candidate.region)} • {formatRankBandLabel(candidate.rankBand)} •{" "}
            {formatRoleLabel(candidate.mainRole)}
          </p>

          {candidate.bio ? (
            <p className="max-w-3xl text-sm leading-6 text-slate-700">{candidate.bio}</p>
          ) : null}
        </div>

        <div className="min-w-[240px] rounded-2xl bg-slate-50 px-4 py-4">
          <p className="text-sm font-semibold text-ink">Why this score</p>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {candidate.compatibility.summary}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-slate-50 px-4 py-4">
          <p className="text-sm font-medium text-ink">Preferred roles</p>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {candidate.preferredRoles.map(formatRoleLabel).join(", ")}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-50 px-4 py-4">
          <p className="text-sm font-medium text-ink">Preferred agents</p>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {candidate.preferredAgents.join(", ")}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-50 px-4 py-4">
          <p className="text-sm font-medium text-ink">Languages and comms</p>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {candidate.languages.join(", ")}
            {candidate.commsStyle ? ` • ${candidate.commsStyle}` : ""}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-50 px-4 py-4">
          <p className="text-sm font-medium text-ink">Schedule</p>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {candidate.scheduleSummary ?? "No free-text schedule note added."}
          </p>
          <p className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-500">
            {formatAvailabilityLabel(candidate.availability)}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 xl:grid-cols-4">
        {candidate.compatibility.breakdown.map((item) => (
          <div
            key={item.key}
            className="rounded-2xl border border-slate-200 px-4 py-4"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-ink">{item.label}</p>
              <p className="text-sm font-semibold text-slate-700">
                {item.points}/{item.maxPoints}
              </p>
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600">{item.summary}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <RelationshipPanel candidate={candidate} />
        <ReportProfileForm reportedUserId={candidate.userId} />
      </div>
    </article>
  );
}
