"use client";

interface ReviewDetailErrorProps {
  error: Error;
  reset: () => void;
}

export default function ReviewDetailError({
  error,
  reset,
}: ReviewDetailErrorProps) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <div className="rounded-[2rem] border border-red-200 bg-white p-8 shadow-soft">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-red-600">
          Review detail error
        </p>
        <h1 className="mt-4 font-display text-3xl font-semibold text-ink">
          The review timeline could not load.
        </h1>
        <p className="mt-4 text-sm leading-6 text-slate-600">{error.message}</p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          Retry
        </button>
      </div>
    </main>
  );
}
