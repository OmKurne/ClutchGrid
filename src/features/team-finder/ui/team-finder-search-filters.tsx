import Link from "next/link";
import type { Route } from "next";

import {
  formatAvailabilityDayLabel,
  formatSessionBlockLabel,
  type AvailabilityDayValue,
  type SessionBlockValue,
} from "@/features/team-finder/domain/team-finder-options";

interface TeamFinderSearchFiltersProps {
  values: {
    query?: string;
    region?: string;
    rankBand?: string;
    role?: string;
    language?: string;
    agent?: string;
    day?: AvailabilityDayValue;
    sessionBlock?: SessionBlockValue;
    commsStyle?: string;
  };
  errors: string[];
  hasActiveFilters: boolean;
  activeFilterCount: number;
  visibleCandidates: number;
  candidatePool: number;
  options: {
    regionOptions: ReadonlyArray<{ value: string; label: string }>;
    rankBandOptions: ReadonlyArray<{ value: string; label: string }>;
    roleOptions: ReadonlyArray<{ value: string; label: string }>;
    languageOptions: ReadonlyArray<string>;
    agentOptions: ReadonlyArray<string>;
    commsStyleOptions: ReadonlyArray<string>;
    availabilityDayOptions: ReadonlyArray<{ value: string; label: string }>;
    sessionBlockOptions: ReadonlyArray<{ value: string; label: string }>;
  };
}

export function TeamFinderSearchFilters({
  values,
  errors,
  hasActiveFilters,
  activeFilterCount,
  visibleCandidates,
  candidatePool,
  options,
}: TeamFinderSearchFiltersProps) {
  return (
    <form method="get" className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="space-y-2 xl:col-span-3">
          <label htmlFor="team-finder-query" className="text-sm font-medium text-ink">
            Search text
          </label>
          <input
            id="team-finder-query"
            name="query"
            defaultValue={values.query}
            placeholder="Search by name, bio, agent, role, or language"
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="team-finder-filter-region" className="text-sm font-medium text-ink">
            Region
          </label>
          <select
            id="team-finder-filter-region"
            name="region"
            defaultValue={values.region ?? ""}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          >
            <option value="">All regions</option>
            {options.regionOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label htmlFor="team-finder-filter-rank" className="text-sm font-medium text-ink">
            Rank band
          </label>
          <select
            id="team-finder-filter-rank"
            name="rankBand"
            defaultValue={values.rankBand ?? ""}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          >
            <option value="">All ranks</option>
            {options.rankBandOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label htmlFor="team-finder-filter-role" className="text-sm font-medium text-ink">
            Role
          </label>
          <select
            id="team-finder-filter-role"
            name="role"
            defaultValue={values.role ?? ""}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          >
            <option value="">Any role</option>
            {options.roleOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label htmlFor="team-finder-filter-language" className="text-sm font-medium text-ink">
            Language
          </label>
          <select
            id="team-finder-filter-language"
            name="language"
            defaultValue={values.language ?? ""}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          >
            <option value="">Any language</option>
            {options.languageOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label htmlFor="team-finder-filter-agent" className="text-sm font-medium text-ink">
            Agent
          </label>
          <select
            id="team-finder-filter-agent"
            name="agent"
            defaultValue={values.agent ?? ""}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          >
            <option value="">Any agent</option>
            {options.agentOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label htmlFor="team-finder-filter-day" className="text-sm font-medium text-ink">
            Day
          </label>
          <select
            id="team-finder-filter-day"
            name="day"
            defaultValue={values.day ?? ""}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          >
            <option value="">Any day</option>
            {options.availabilityDayOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="team-finder-filter-sessionBlock"
            className="text-sm font-medium text-ink"
          >
            Session block
          </label>
          <select
            id="team-finder-filter-sessionBlock"
            name="sessionBlock"
            defaultValue={values.sessionBlock ?? ""}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          >
            <option value="">Any session</option>
            {options.sessionBlockOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="team-finder-filter-commsStyle"
            className="text-sm font-medium text-ink"
          >
            Comms style
          </label>
          <select
            id="team-finder-filter-commsStyle"
            name="commsStyle"
            defaultValue={values.commsStyle ?? ""}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          >
            <option value="">Any comms style</option>
            {options.commsStyleOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>

      {errors.length > 0 ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errors.join(" ")}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          Apply filters
        </button>
        {hasActiveFilters ? (
          <Link
            href={"/dashboard/team-finder" as Route}
            className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Clear {activeFilterCount} filter{activeFilterCount === 1 ? "" : "s"}
          </Link>
        ) : null}
        <p className="text-sm leading-6 text-slate-600">
          Showing {visibleCandidates} of {candidatePool} visible player
          {candidatePool === 1 ? "" : "s"}.
          {values.day ? ` Day filter: ${formatAvailabilityDayLabel(values.day)}.` : ""}
          {values.sessionBlock
            ? ` Session filter: ${formatSessionBlockLabel(values.sessionBlock)}.`
            : ""}
        </p>
      </div>
    </form>
  );
}
