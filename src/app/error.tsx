"use client";

import { siteConfig } from "@/lib/site";

interface GlobalErrorProps {
  error: Error;
  reset: () => void;
}

export default function GlobalError({
  error,
  reset,
}: GlobalErrorProps) {
  return (
    <html lang="en">
      <body className="bg-canvas px-6 py-16 text-ink">
        <main className="theme-panel mx-auto max-w-2xl p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-red-600">
            Runtime issue
          </p>
          <h1 className="mt-4 font-display text-3xl font-semibold">
            {siteConfig.name} hit an unexpected runtime issue.
          </h1>
          <p className="mt-4 text-sm leading-6 text-muted">
            {error.message}
          </p>
          <button
            type="button"
            onClick={reset}
            className="theme-button-primary mt-6"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
