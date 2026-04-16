import type { Metadata } from "next";
import Link from "next/link";

import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/primitives/empty-state";
import { SectionCard } from "@/components/primitives/section-card";
import { requireOnboardedUser } from "@/features/auth/server/session";
import { SignOutForm } from "@/features/dashboard/ui/sign-out-form";
import {
  importManualMatchesAction,
  linkManualImportAccountAction,
  linkMockRiotAccountAction,
  syncLinkedAccountAction,
} from "@/features/game-accounts/actions";
import { manualImportSamplePayload } from "@/features/game-accounts/domain/manual-import.schemas";
import { getGameAccountWorkspaceData } from "@/features/game-accounts/server/game-account-workspace-service";
import { LinkManualImportAccountForm } from "@/features/game-accounts/ui/link-manual-import-account-form";
import { LinkMockRiotAccountForm } from "@/features/game-accounts/ui/link-mock-riot-account-form";
import { ManualImportForm } from "@/features/game-accounts/ui/manual-import-form";
import {
  LinkedAccountStatusBadge,
  ProviderAvailabilityBadge,
  SyncRunStatusBadge,
} from "@/features/game-accounts/ui/status-badges";
import { SyncLinkedAccountForm } from "@/features/game-accounts/ui/sync-linked-account-form";
import { createPageMetadata } from "@/lib/metadata";
import { themeClasses } from "@/lib/theme";
import { env } from "@/server/env";

export const metadata: Metadata = createPageMetadata({
  title: "VALORANT Match Imports and Account Linking",
  description:
    "Use Clutchgrid to link approved provider accounts, run mock syncs, or import VALORANT match history manually with traceable provenance and safe logging.",
  path: "/dashboard/accounts",
});

function formatDateTime(value: Date | null | undefined) {
  if (!value) {
    return "Not yet";
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

export default async function GameAccountsPage() {
  const viewer = await requireOnboardedUser("/dashboard/accounts");
  const workspace = await getGameAccountWorkspaceData(viewer.user.id);

  return (
    <AppShell
      title="Match imports and account linking"
      description="Connect provider-backed accounts behind a clean abstraction, or use the first-class manual import path while approved live provider access remains pending."
      eyebrow="Import workspace"
      actions={<SignOutForm />}
    >
      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.85fr]">
        <div className="space-y-6">
          <SectionCard
            title="Provider workspace"
            eyebrow="Integration boundary"
            description="Every provider stays isolated behind a shared contract, so Clutchgrid only sees linked accounts, sync jobs, and imported match history."
          >
            <div className="grid gap-4 xl:grid-cols-3">
              {workspace.providerDefinitions.map((provider) => (
                <article
                  key={provider.key}
                  className="rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold text-ink">
                        {provider.displayName}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        {provider.description}
                      </p>
                    </div>
                    <ProviderAvailabilityBadge availability={provider.availability} />
                  </div>

                  <div className="mt-4 space-y-2 text-sm text-slate-600">
                    <p>
                      Interactive link:{" "}
                      <span className="font-medium text-ink">
                        {provider.supportsInteractiveLink ? "Yes" : "Not in this mode"}
                      </span>
                    </p>
                    <p>
                      Payload import:{" "}
                      <span className="font-medium text-ink">
                        {provider.supportsPayloadImport ? "Supported" : "No"}
                      </span>
                    </p>
                    <p>
                      Background-safe sync shape:{" "}
                      <span className="font-medium text-ink">
                        {provider.supportsBackgroundSync ? "Ready" : "Manual only"}
                      </span>
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            title="Create linked accounts"
            eyebrow="Account setup"
            description="Use the mock Riot adapter for local development or create manual import accounts that can accept pasted JSON payloads right now."
          >
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h3 className="text-lg font-semibold text-ink">
                    Mock Riot provider
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Local-only adapter that mirrors a provider-authenticated account
                    so sync flows, token handling, and provenance storage can be
                    tested without a live production integration.
                  </p>
                <div className="mt-5">
                  <LinkMockRiotAccountForm action={linkMockRiotAccountAction} />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h3 className="text-lg font-semibold text-ink">
                    Manual import account
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    First-class fallback path for uploads or trusted exports while
                    keeping future approved provider integration fully swappable.
                  </p>
                <div className="mt-5">
                  <LinkManualImportAccountForm
                    action={linkManualImportAccountAction}
                  />
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Linked accounts"
            eyebrow="Current state"
            description="Each account tracks status, credential posture, latest sync activity, and the number of imported matches it has produced."
          >
            {workspace.linkedAccounts.length === 0 ? (
              <EmptyState
                title="No linked accounts yet"
                description="Create a mock Riot account or a manual import account above. The fallback manual path is intentionally not hidden behind the live provider timeline."
              />
            ) : (
              <div className="space-y-4">
                {workspace.linkedAccounts.map((account) => (
                  <article
                    key={account.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <h3 className="text-lg font-semibold text-ink">
                            {account.displayName}
                          </h3>
                          <LinkedAccountStatusBadge status={account.status} />
                        </div>
                        <div className="grid gap-3 text-sm text-slate-600 md:grid-cols-2 xl:grid-cols-4">
                          <p>
                            Provider
                            <br />
                            <span className="font-medium text-ink">
                              {account.providerDisplayName}
                            </span>
                          </p>
                          <p>
                            Account id
                            <br />
                            <span className="font-medium text-ink">
                              {account.providerAccountId}
                            </span>
                          </p>
                          <p>
                            Credential
                            <br />
                            <span className="font-medium text-ink">
                              {account.credential
                                ? `Protected ${account.credential.tokenPreview ?? ""}`.trim()
                                : "None stored"}
                            </span>
                          </p>
                          <p>
                            Last sync
                            <br />
                            <span className="font-medium text-ink">
                              {formatDateTime(account.lastSyncedAt)}
                            </span>
                          </p>
                        </div>
                        <div className="grid gap-3 md:grid-cols-3">
                          <div className="rounded-2xl bg-slate-50 px-4 py-4">
                            <p className="text-sm text-slate-500">Imported matches</p>
                            <p className="mt-2 text-2xl font-semibold text-ink">
                              {account.matchCount}
                            </p>
                          </div>
                          <div className="rounded-2xl bg-slate-50 px-4 py-4">
                            <p className="text-sm text-slate-500">Sync jobs</p>
                            <p className="mt-2 text-2xl font-semibold text-ink">
                              {account.syncRunCount}
                            </p>
                          </div>
                          <div className="rounded-2xl bg-slate-50 px-4 py-4">
                            <p className="text-sm text-slate-500">Import records</p>
                            <p className="mt-2 text-2xl font-semibold text-ink">
                              {account.importRecordCount}
                            </p>
                          </div>
                        </div>
                        {account.latestSyncRun ? (
                          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
                            <div className="flex flex-wrap items-center gap-3">
                              <p className="text-sm font-medium text-ink">
                                Latest sync job
                              </p>
                              <SyncRunStatusBadge
                                status={account.latestSyncRun.status}
                              />
                            </div>
                            <p className="mt-2 text-sm leading-6 text-slate-600">
                              Started {formatDateTime(account.latestSyncRun.startedAt)}.
                              Imported {account.latestSyncRun.importedMatchCount} matches.
                            </p>
                          </div>
                        ) : null}
                      </div>

                      <div className="min-w-[220px]">
                        {account.providerKey === "manual-import" ? (
                          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm leading-6 text-slate-600">
                            Use the manual payload form below for this account.
                          </div>
                        ) : (
                          <SyncLinkedAccountForm
                            linkedAccountId={account.id}
                            action={syncLinkedAccountAction}
                          />
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Manual import payload"
            eyebrow="Fallback path"
            description="Manual imports create real sync runs, safe logs, and provenance records, so this path stays operationally credible instead of feeling bolted on."
          >
            {workspace.manualImportAccounts.length === 0 ? (
              <EmptyState
                title="Create a manual import account first"
                description="Once a manual import account exists, you can paste validated JSON here and Clutchgrid will store the matches with traceable provenance."
              />
            ) : (
              <div className="space-y-5">
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4">
                  <p className="text-sm leading-6 text-slate-600">
                    Local development helper: in development mode the sample
                    payload is prefilled so the manual import path can be exercised
                    immediately.
                  </p>
                </div>
                <ManualImportForm
                  action={importManualMatchesAction}
                  accounts={workspace.manualImportAccounts}
                  defaultPayload={
                    env.NODE_ENV === "development"
                      ? manualImportSamplePayload
                      : undefined
                  }
                />
              </div>
            )}
          </SectionCard>
        </div>

        <div className="space-y-6">
          {workspace.summary.importedMatches > 0 ? (
            <SectionCard
              title="Turn imported matches into a weekly objective"
              eyebrow="Post-import next step"
              description="What do you want to improve in your gameplay? Save one to three focus areas and Clutchgrid will use them the next time it builds your weekly plan."
            >
              <div className="space-y-4">
                <div className={`${themeClasses.panelSubtle} px-4 py-4 text-sm leading-6 text-muted`}>
                  Imported matches are ready. Head into Weekly Plans to pick a clear
                  improvement focus like aim consistency, utility usage, map
                  discipline, or communication before you generate the next plan.
                </div>
                <Link href="/dashboard/plans" className={themeClasses.buttonPrimary}>
                  Set weekly focus
                </Link>
              </div>
            </SectionCard>
          ) : null}

          <SectionCard
            title="Operational posture"
            eyebrow="Data readiness"
            description="This workspace keeps imports auditable and production-minded, even while live provider access stays intentionally unimplemented."
          >
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-5">
                <p className="text-sm text-slate-500">Linked accounts</p>
                <p className="mt-3 text-3xl font-semibold text-ink">
                  {workspace.summary.linkedAccounts}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-5">
                <p className="text-sm text-slate-500">Manual import accounts</p>
                <p className="mt-3 text-3xl font-semibold text-ink">
                  {workspace.summary.manualImportAccounts}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-5">
                <p className="text-sm text-slate-500">Imported matches</p>
                <p className="mt-3 text-3xl font-semibold text-ink">
                  {workspace.summary.importedMatches}
                </p>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Recent sync jobs"
            eyebrow="Audit trail"
            description="Safe logs show sync outcomes without leaking tokens, credentials, or raw provider payloads."
          >
            {workspace.recentSyncRuns.length === 0 ? (
              <EmptyState
                title="No sync jobs yet"
                description="Sync jobs will appear here after you import a manual payload or run a mock provider sync."
              />
            ) : (
              <div className="space-y-3">
                {workspace.recentSyncRuns.map((run) => (
                  <article
                    key={run.id}
                    className="rounded-2xl border border-slate-200 bg-white px-4 py-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-ink">
                          {run.linkedAccountDisplayName}
                        </p>
                        <p className="text-sm text-slate-600">
                          {run.providerDisplayName} • {formatDateTime(run.startedAt)}
                        </p>
                      </div>
                      <SyncRunStatusBadge status={run.status} />
                    </div>
                    <p className="mt-3 text-sm leading-6 text-slate-600">
                      Imported {run.importedMatchCount} matches.
                      {run.errorMessage ? ` ${run.errorMessage}` : ""}
                    </p>
                    {run.logs[0] ? (
                      <div className="mt-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                        {run.logs[0].message}
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Recent imports"
            eyebrow="Provenance view"
            description="Every imported match records the source account, import timing, and source kind so later analytics and weekly plans stay explainable."
          >
            {workspace.recentImports.length === 0 ? (
              <EmptyState
                title="No imports recorded yet"
                description="Imported matches will appear here once a manual payload or mock sync stores data."
                action={
                  <Link
                    href="/dashboard"
                    className="inline-flex rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink ring-1 ring-slate-300 transition hover:bg-slate-100"
                  >
                    Back to dashboard
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {workspace.recentImports.map((record) => (
                  <article
                    key={record.id}
                    className="rounded-2xl border border-slate-200 bg-white px-4 py-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-ink">
                          {record.match.map} • {record.match.agent}
                        </p>
                        <p className="text-sm text-slate-600">
                          {record.linkedAccountDisplayName} • {record.providerDisplayName}
                        </p>
                      </div>
                      <p className="text-sm font-medium text-ink">
                        {record.match.result}
                      </p>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-slate-600">
                      Match started {formatDateTime(record.match.startedAt)} and
                      was imported {formatDateTime(record.importedAt)}.
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      Scoreline {record.match.scoreFor}-{record.match.scoreAgainst} •{" "}
                      {record.sourceKind}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </AppShell>
  );
}
