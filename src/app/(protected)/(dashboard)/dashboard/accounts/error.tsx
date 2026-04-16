"use client";

interface DashboardAccountsErrorProps {
  error: Error;
  reset: () => void;
}

export default function DashboardAccountsError({
  error,
  reset,
}: DashboardAccountsErrorProps) {
  return (
    <div className="rounded-3xl border border-rose-200 bg-rose-50 px-6 py-8">
      <p className="text-sm font-semibold uppercase tracking-[0.24em] text-rose-700">
        Account workspace error
      </p>
      <h2 className="mt-3 text-2xl font-semibold text-ink">
        We could not load the account linking workspace.
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-rose-700">
        {error.message}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
      >
        Try again
      </button>
    </div>
  );
}
