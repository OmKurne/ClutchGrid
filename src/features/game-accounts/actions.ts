"use server";

import { revalidatePath } from "next/cache";

import {
  parseLinkedAccountSyncFormData,
  parseManualLinkedAccountFormData,
  parseMockRiotLinkFormData,
} from "@/features/game-accounts/domain/account.schemas";
import {
  parseManualImportPayload,
  parseManualImportTextFormData,
} from "@/features/game-accounts/domain/manual-import.schemas";
import {
  importManualMatches,
  linkManualImportAccount,
  linkMockRiotAccount,
  syncLinkedAccount,
} from "@/features/game-accounts/server/game-account-service";
import { GameAccountServiceError } from "@/features/game-accounts/server/errors";
import { requireOnboardedUser } from "@/features/auth/server/session";
import {
  createErrorState,
  createSuccessState,
  flattenFieldErrors,
  type FormActionState,
} from "@/lib/form-state";
import { logServerEvent } from "@/lib/observability/logger";
import { trackServerAnalyticsEvent } from "@/lib/observability/product-analytics";

type MockRiotFieldName = "gameName" | "tagLine" | "region";
type ManualAccountFieldName = "displayName" | "region";
type ManualImportFieldName = "linkedAccountId" | "payload";
type SyncAccountFieldName = "linkedAccountId" | "limit";

function refreshGameAccountRoutes() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/accounts");
}

function buildSyncStatusMessage(input: {
  reused: boolean;
  reuseReason: "completed" | "running" | null;
  accountDisplayName: string;
  importedMatchCount: number;
  alreadyImportedLabel: string;
  inProgressLabel: string;
  completedLabel: string;
}) {
  if (input.reuseReason === "running") {
    return input.inProgressLabel;
  }

  if (input.reuseReason === "completed" || input.reused) {
    return input.alreadyImportedLabel;
  }

  return input.completedLabel.replace(
    "{count}",
    String(input.importedMatchCount),
  );
}

export async function linkMockRiotAccountAction(
  _previousState: FormActionState<MockRiotFieldName>,
  formData: FormData,
): Promise<FormActionState<MockRiotFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/accounts");
  const parsed = parseMockRiotLinkFormData(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<MockRiotFieldName>(parsed.error),
    );
  }

  try {
    const linkedAccount = await linkMockRiotAccount(viewer.user.id, parsed.data);
    refreshGameAccountRoutes();
    trackServerAnalyticsEvent({
      name: "mock_provider_link_completed",
      category: "imports",
      outcome: "success",
      actorUserId: viewer.user.id,
      properties: {
        provider: "MOCK_RIOT",
        linkedAccountId: linkedAccount.accountId,
      },
    });

    return createSuccessState(
      `Mock Riot account "${linkedAccount.displayName}" is linked and ready to sync.`,
    );
  } catch (error: unknown) {
    if (error instanceof GameAccountServiceError) {
      trackServerAnalyticsEvent({
        name: "mock_provider_link_completed",
        category: "imports",
        outcome: "error",
        actorUserId: viewer.user.id,
        properties: {
          provider: "MOCK_RIOT",
          code: error.code,
        },
      });
      return createErrorState(error.message);
    }

    logServerEvent({
      level: "error",
      event: "game_accounts.mock_link.unexpected_error",
      message: "Unexpected error while linking a mock Riot account.",
      data: {
        actorUserId: viewer.user.id,
        errorName: error instanceof Error ? error.name : "UnknownError",
      },
    });
    throw error;
  }
}

export async function linkManualImportAccountAction(
  _previousState: FormActionState<ManualAccountFieldName>,
  formData: FormData,
): Promise<FormActionState<ManualAccountFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/accounts");
  const parsed = parseManualLinkedAccountFormData(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<ManualAccountFieldName>(parsed.error),
    );
  }

  try {
    const linkedAccount = await linkManualImportAccount(
      viewer.user.id,
      parsed.data,
    );
    refreshGameAccountRoutes();
    trackServerAnalyticsEvent({
      name: "manual_account_link_completed",
      category: "imports",
      outcome: "success",
      actorUserId: viewer.user.id,
      properties: {
        provider: "MANUAL_IMPORT",
        linkedAccountId: linkedAccount.accountId,
      },
    });

    return createSuccessState(
      `Manual import account "${linkedAccount.displayName}" is ready for JSON payloads.`,
    );
  } catch (error: unknown) {
    if (error instanceof GameAccountServiceError) {
      trackServerAnalyticsEvent({
        name: "manual_account_link_completed",
        category: "imports",
        outcome: "error",
        actorUserId: viewer.user.id,
        properties: {
          provider: "MANUAL_IMPORT",
          code: error.code,
        },
      });
      return createErrorState(error.message);
    }

    logServerEvent({
      level: "error",
      event: "game_accounts.manual_link.unexpected_error",
      message: "Unexpected error while linking a manual import account.",
      data: {
        actorUserId: viewer.user.id,
        errorName: error instanceof Error ? error.name : "UnknownError",
      },
    });
    throw error;
  }
}

export async function syncLinkedAccountAction(
  _previousState: FormActionState<SyncAccountFieldName>,
  formData: FormData,
): Promise<FormActionState<SyncAccountFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/accounts");
  const parsed = parseLinkedAccountSyncFormData(formData);

  if (!parsed.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<SyncAccountFieldName>(parsed.error),
    );
  }

  try {
    const syncResult = await syncLinkedAccount(viewer.user.id, parsed.data);
    refreshGameAccountRoutes();
    trackServerAnalyticsEvent({
      name: "linked_account_sync_completed",
      category: "imports",
      outcome: syncResult.reused ? "reused" : "success",
      actorUserId: viewer.user.id,
      properties: {
        linkedAccountId: parsed.data.linkedAccountId,
        importedMatchCount: syncResult.importedMatchCount,
        reuseReason: syncResult.reuseReason,
      },
    });

    return createSuccessState(
      buildSyncStatusMessage({
        reused: syncResult.reused,
        reuseReason: syncResult.reuseReason,
        accountDisplayName: syncResult.accountDisplayName,
        importedMatchCount: syncResult.importedMatchCount,
        alreadyImportedLabel: `The latest sync for "${syncResult.accountDisplayName}" was already recorded.`,
        inProgressLabel: `A sync for "${syncResult.accountDisplayName}" is already running.`,
        completedLabel:
          'Imported {count} matches for "' +
          syncResult.accountDisplayName +
          '".',
      }),
    );
  } catch (error: unknown) {
    if (error instanceof GameAccountServiceError) {
      trackServerAnalyticsEvent({
        name: "linked_account_sync_completed",
        category: "imports",
        outcome: "error",
        actorUserId: viewer.user.id,
        properties: {
          linkedAccountId: parsed.data.linkedAccountId,
          code: error.code,
        },
      });
      return createErrorState(error.message);
    }

    logServerEvent({
      level: "error",
      event: "game_accounts.sync.unexpected_error",
      message: "Unexpected error while syncing a linked account.",
      data: {
        actorUserId: viewer.user.id,
        linkedAccountId: parsed.data.linkedAccountId,
        errorName: error instanceof Error ? error.name : "UnknownError",
      },
    });
    throw error;
  }
}

export async function importManualMatchesAction(
  _previousState: FormActionState<ManualImportFieldName>,
  formData: FormData,
): Promise<FormActionState<ManualImportFieldName>> {
  const viewer = await requireOnboardedUser("/dashboard/accounts");
  const parsedTextInput = parseManualImportTextFormData(formData);

  if (!parsedTextInput.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<ManualImportFieldName>(parsedTextInput.error),
    );
  }

  const parsedPayload = parseManualImportPayload(parsedTextInput.data.payload);

  if (!parsedPayload.success) {
    return createErrorState(
      "Please fix the highlighted fields.",
      flattenFieldErrors<ManualImportFieldName>(parsedPayload.error),
    );
  }

  try {
    const importResult = await importManualMatches(viewer.user.id, {
      linkedAccountId: parsedTextInput.data.linkedAccountId,
      batch: parsedPayload.data,
      rawPayload: parsedTextInput.data.payload,
    });
    refreshGameAccountRoutes();
    trackServerAnalyticsEvent({
      name: "manual_import_completed",
      category: "imports",
      outcome: importResult.reused ? "reused" : "success",
      actorUserId: viewer.user.id,
      properties: {
        linkedAccountId: parsedTextInput.data.linkedAccountId,
        importedMatchCount: importResult.importedMatchCount,
        reuseReason: importResult.reuseReason,
      },
    });

    return createSuccessState(
      buildSyncStatusMessage({
        reused: importResult.reused,
        reuseReason: importResult.reuseReason,
        accountDisplayName: importResult.accountDisplayName,
        importedMatchCount: importResult.importedMatchCount,
        alreadyImportedLabel: `That manual payload was already imported for "${importResult.accountDisplayName}".`,
        inProgressLabel: `That manual payload is already being imported for "${importResult.accountDisplayName}".`,
        completedLabel:
          'Imported {count} matches into "' +
          importResult.accountDisplayName +
          '".',
      }),
    );
  } catch (error: unknown) {
    if (error instanceof GameAccountServiceError) {
      trackServerAnalyticsEvent({
        name: "manual_import_completed",
        category: "imports",
        outcome: "error",
        actorUserId: viewer.user.id,
        properties: {
          linkedAccountId: parsedTextInput.data.linkedAccountId,
          code: error.code,
        },
      });
      return createErrorState(error.message);
    }

    logServerEvent({
      level: "error",
      event: "game_accounts.manual_import.unexpected_error",
      message: "Unexpected error while importing manual matches.",
      data: {
        actorUserId: viewer.user.id,
        linkedAccountId: parsedTextInput.data.linkedAccountId,
        errorName: error instanceof Error ? error.name : "UnknownError",
      },
    });
    throw error;
  }
}
