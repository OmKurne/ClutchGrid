import type { CompositionWarning } from "@/features/composition-lab/domain/recommendation-engine";

const warningStyles: Record<CompositionWarning["severity"], string> = {
  warning: "border-amber-300 bg-amber-50 text-amber-900",
  caution: "border-orange-300 bg-orange-50 text-orange-900",
  note: "border-border/65 bg-panel-muted/85 text-slate-700",
};

interface CompositionWarningListProps {
  warnings: CompositionWarning[];
  title?: string;
}

export function CompositionWarningList({
  warnings,
  title = "Warnings",
}: CompositionWarningListProps) {
  if (warnings.length === 0) {
    return null;
  }

  return (
    <div className="theme-compat space-y-3">
      <p className="text-sm font-semibold text-ink">{title}</p>
      <div className="space-y-3">
        {warnings.map((warning) => (
          <article
            key={warning.key}
            className={`rounded-2xl border px-4 py-4 ${warningStyles[warning.severity]}`}
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-white/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em]">
                {warning.severity}
              </span>
              <p className="text-sm font-semibold">{warning.title}</p>
            </div>
            <p className="mt-2 text-sm leading-6">{warning.description}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
