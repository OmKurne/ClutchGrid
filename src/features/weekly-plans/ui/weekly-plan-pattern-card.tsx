import type { WeeklyPlanPattern } from "@/features/weekly-plans/domain/weekly-plan";
import { themeClasses } from "@/lib/theme";

function formatConfidenceLabel(value: WeeklyPlanPattern["confidenceLabel"]) {
  return value === "exploratory"
    ? "Exploratory"
    : `${value.charAt(0).toUpperCase()}${value.slice(1)} confidence`;
}

export function WeeklyPlanPatternCard({
  pattern,
  index,
}: {
  pattern: WeeklyPlanPattern;
  index: number;
}) {
  return (
    <article className={`${themeClasses.panel} p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <p className={themeClasses.eyebrow}>Pattern {index + 1}</p>
          <h3 className="text-lg font-semibold text-ink">{pattern.title}</h3>
        </div>
        <span className={`${themeClasses.statTile} px-3 py-1 text-xs font-semibold text-ink`}>
          {formatConfidenceLabel(pattern.confidenceLabel)}
        </span>
      </div>

      <p className="mt-4 text-sm leading-6 text-ink/90">{pattern.summary}</p>
      <div className="mt-4 space-y-2">
        {pattern.evidence.slice(0, 2).map((evidence) => (
          <div key={`${pattern.title}-${evidence.label}`} className={`${themeClasses.panelSubtle} px-4 py-3`}>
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
