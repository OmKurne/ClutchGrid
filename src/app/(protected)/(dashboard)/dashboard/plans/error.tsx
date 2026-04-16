"use client";

import { themeClasses } from "@/lib/theme";

interface WeeklyPlansErrorProps {
  error: Error;
  reset: () => void;
}

function getFriendlyMessage(error: Error) {
  if (
    /does not exist in the current database|table .* does not exist|column .* does not exist/i.test(
      error.message,
    )
  ) {
    return "Your local database schema is behind the current weekly-plan workspace. Run `npm run db:push`, then `npm run db:backfill`, and reload this page.";
  }

  return error.message;
}

export default function WeeklyPlansError({
  error,
  reset,
}: WeeklyPlansErrorProps) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <div className={`${themeClasses.panelStrong} p-8`}>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-danger">
          Weekly plan error
        </p>
        <h1 className="mt-4 font-display text-3xl font-semibold text-ink">
          The weekly plan workspace could not load.
        </h1>
        <p className="mt-4 text-sm leading-6 text-muted">
          {getFriendlyMessage(error)}
        </p>
        <button
          type="button"
          onClick={reset}
          className={`${themeClasses.buttonPrimary} mt-6`}
        >
          Retry
        </button>
      </div>
    </main>
  );
}
