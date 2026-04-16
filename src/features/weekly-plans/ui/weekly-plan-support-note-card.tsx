import type { WeeklyPlanSupportNote } from "@/features/weekly-plans/domain/weekly-plan";
import { themeClasses } from "@/lib/theme";

function formatConfidenceLabel(value: WeeklyPlanSupportNote["confidenceLabel"]) {
  return value === "exploratory"
    ? "Exploratory"
    : `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

export function WeeklyPlanSupportNoteCard({
  note,
}: {
  note: WeeklyPlanSupportNote;
}) {
  return (
    <article className={`${themeClasses.panel} p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <p className={themeClasses.eyebrow}>{note.type} note</p>
          <h3 className="text-lg font-semibold text-ink">{note.title}</h3>
        </div>
        <span className={`${themeClasses.statTile} px-3 py-1 text-xs font-semibold text-ink`}>
          {formatConfidenceLabel(note.confidenceLabel)}
        </span>
      </div>
      <p className="mt-4 text-sm leading-6 text-ink/90">{note.guidance}</p>
      <div className="mt-4 space-y-2">
        {note.evidence.map((evidence) => (
          <div key={`${note.title}-${evidence.label}`} className={`${themeClasses.panelSubtle} px-4 py-3`}>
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
