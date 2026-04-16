import type { CompositionRecommendation } from "@/features/composition-lab/domain/recommendation-engine";
import { themeClasses } from "@/lib/theme";

import { CompositionWarningList } from "./composition-warning-list";

interface CompositionRecommendationCardProps {
  recommendation: CompositionRecommendation;
  emphasis?: "primary" | "alternate";
}

function getEmphasisStyles(emphasis: "primary" | "alternate") {
  if (emphasis === "primary") {
    return "theme-panel-strong border-accent/40";
  }

  return "theme-panel";
}

function getLabelStyles(label: CompositionRecommendation["label"]) {
  if (label === "Best fit") {
    return "border border-emerald-300 bg-emerald-100 text-emerald-900";
  }

  if (label === "Strong alternate") {
    return "border border-sky-200 bg-sky-100 text-sky-900";
  }

  return "border border-border/70 bg-panel-muted text-slate-700";
}

export function CompositionRecommendationCard({
  recommendation,
  emphasis = "alternate",
}: CompositionRecommendationCardProps) {
  return (
    <article
      className={`theme-compat rounded-[1.75rem] border p-6 shadow-soft ${getEmphasisStyles(emphasis)}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] ${getLabelStyles(recommendation.label)}`}
            >
              {recommendation.label}
            </span>
            <span className="rounded-full border border-border/65 bg-panel-muted px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-700">
              {recommendation.playstyleLabel}
            </span>
          </div>
          <div>
            <h3 className="text-2xl font-semibold text-ink">{recommendation.title}</h3>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              {recommendation.fitSummary}
            </p>
          </div>
        </div>

        <div className={`${themeClasses.statTile} text-right`}>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            Fit score
          </p>
          <p className="mt-2 text-3xl font-semibold text-ink">{recommendation.score}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-5">
          <div>
            <p className="text-sm font-semibold text-ink">Recommended five</p>
            <div className="mt-3 flex flex-wrap gap-3">
              {recommendation.recommendedAgents.map((agent) => (
                <div
                  key={agent.agent}
                  className={`rounded-2xl border px-4 py-3 ${
                    agent.isComfortPick
                      ? "border-emerald-200 bg-emerald-50"
                      : "border-border/65 bg-panel-muted/80"
                  }`}
                >
                  <p className="text-sm font-semibold text-ink">{agent.agent}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                    {agent.roleLabel}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className={`${themeClasses.panelSubtle} px-4 py-4`}>
            <p className="text-sm font-semibold text-ink">Why this comp works</p>
            <p className="mt-2 text-sm leading-7 text-slate-700">
              {recommendation.rationale}
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {recommendation.roleCoverage.map((item) => (
              <div
                key={item.role}
                className={`${themeClasses.statTile}`}
              >
                <p className="text-sm font-semibold text-ink">{item.roleLabel}</p>
                <p className="mt-2 text-sm text-slate-700">{item.agents.join(", ")}</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.summary}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <div className={`${themeClasses.panelSubtle} px-4 py-4`}>
            <p className="text-sm font-semibold text-ink">Next planning step</p>
            <p className="mt-2 text-sm leading-7 text-slate-700">
              {recommendation.recommendedAction}
            </p>
          </div>

          <div className={`${themeClasses.panelSubtle} px-4 py-4`}>
            <p className="text-sm font-semibold text-ink">Coverage notes</p>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-700">
              {recommendation.coverageNotes.map((note) => (
                <li key={note} className="rounded-xl bg-slate-50 px-3 py-2">
                  {note}
                </li>
              ))}
            </ul>
          </div>

          <div className={`${themeClasses.panelSubtle} px-4 py-4`}>
            <p className="text-sm font-semibold text-ink">Evidence</p>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-700">
              {recommendation.evidence.map((item) => (
                <li key={item} className="rounded-xl bg-slate-50 px-3 py-2">
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className={`${themeClasses.panelSubtle} px-4 py-4`}>
            <p className="text-sm font-semibold text-ink">Alternate agent swaps</p>
            {recommendation.alternateOptions.length === 0 ? (
              <p className="mt-2 text-sm leading-6 text-slate-600">
                No alternate swaps are curated for this template yet.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {recommendation.alternateOptions.map((option) => (
                  <div
                    key={`${option.agent}-${option.role}`}
                    className="rounded-xl bg-slate-50 px-3 py-3"
                  >
                    <p className="text-sm font-semibold text-ink">
                      {option.agent}
                      {option.replacesAgent ? ` for ${option.replacesAgent}` : ""}
                    </p>
                    <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                      {option.roleLabel}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-slate-700">
                      {option.summary}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6">
        <CompositionWarningList
          warnings={recommendation.warnings}
          title="Balance warnings"
        />
      </div>
    </article>
  );
}
