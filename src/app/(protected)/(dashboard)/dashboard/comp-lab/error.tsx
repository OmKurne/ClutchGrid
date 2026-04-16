"use client";

import { AppShell } from "@/components/layout/app-shell";
import { SectionCard } from "@/components/primitives/section-card";

interface CompLabErrorPageProps {
  error: Error;
  reset: () => void;
}

export default function CompLabErrorPage({
  error,
  reset,
}: CompLabErrorPageProps) {
  return (
    <AppShell
      title="Map-based composition lab"
      description="The comp planning workspace hit an error before it could finish ranking the current template set."
      eyebrow="Composition lab"
    >
      <SectionCard
        title="Could not load the composition lab"
        description="Try reloading the page. If the problem stays, check the seeded comp library and the template read model."
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-4 text-sm leading-6 text-red-700">
            {error.message}
          </div>
          <button
            type="button"
            onClick={reset}
            className="inline-flex rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Retry
          </button>
        </div>
      </SectionCard>
    </AppShell>
  );
}
