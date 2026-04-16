import type { WeeklyPlanStep } from "@/features/weekly-plans/domain/weekly-plan";
import { themeClasses } from "@/lib/theme";

function formatConfidenceLabel(value: WeeklyPlanStep["confidenceLabel"]) {
  if (value === "exploratory") {
    return "Exploratory";
  }

  return `${value.charAt(0).toUpperCase()}${value.slice(1)} confidence`;
}

export function WeeklyPlanStepCard({ step }: { step: WeeklyPlanStep }) {
  return (
    <article className={`${themeClasses.panelStrong} p-6`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <p className={themeClasses.eyebrow}>{step.title}</p>
          <h3 className="text-xl font-semibold text-ink">{step.action}</h3>
        </div>
        <span className={`${themeClasses.statTile} px-3 py-1 text-xs font-semibold text-ink`}>
          {formatConfidenceLabel(step.confidenceLabel)}
        </span>
      </div>

      <p className="mt-4 text-sm leading-7 text-muted">{step.whyItMatters}</p>

      <div className="mt-5 grid gap-3 lg:grid-cols-2">
        {step.evidence.slice(0, 4).map((evidence) => (
          <div key={`${step.id}-${evidence.label}`} className={`${themeClasses.panelSubtle} px-4 py-4`}>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
              {evidence.label}
            </p>
            <p className="mt-2 text-sm leading-6 text-muted">{evidence.detail}</p>
          </div>
        ))}
      </div>
    </article>
  );
}
