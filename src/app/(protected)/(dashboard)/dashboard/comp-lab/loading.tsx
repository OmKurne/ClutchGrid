import { AppShell } from "@/components/layout/app-shell";
import { SectionCard } from "@/components/primitives/section-card";

export default function CompLabLoading() {
  return (
    <AppShell
      title="Map-based composition lab"
      description="Loading the curated comp library and ranking the current planning inputs."
      eyebrow="Composition lab"
    >
      <div className="grid gap-6 xl:grid-cols-[0.94fr_1.06fr]">
        <SectionCard
          title="Planning inputs"
          description="Preparing map, role, and agent filters."
        >
          <div className="grid gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={`comp-lab-loading-input-${index}`}
                className="h-24 animate-pulse rounded-2xl bg-slate-100"
              />
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Recommended comp"
          description="Scoring curated templates against the current planning filters."
        >
          <div className="h-[32rem] animate-pulse rounded-[1.75rem] bg-slate-100" />
        </SectionCard>
      </div>
    </AppShell>
  );
}
