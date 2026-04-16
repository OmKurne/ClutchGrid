import Link from "next/link";

import { themeClasses } from "@/lib/theme";

interface MatchHistoryFilterValues {
  map?: string;
  agent?: string;
  queueType?: string;
  result?: string;
  from?: string;
  to?: string;
}

interface MatchHistoryFiltersProps {
  values: MatchHistoryFilterValues;
  errors: string[];
  hasActiveFilters: boolean;
  activeFilterCount: number;
  totalImportedMatches: number;
  totalFilteredMatches: number;
  visibleMatches: number;
  options: {
    maps: string[];
    agents: string[];
    queueTypes: Array<{
      value: string;
      label: string;
    }>;
    results: Array<{
      value: string;
      label: string;
    }>;
  };
}

export function MatchHistoryFilters({
  values,
  errors,
  hasActiveFilters,
  activeFilterCount,
  totalImportedMatches,
  totalFilteredMatches,
  visibleMatches,
  options,
}: MatchHistoryFiltersProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium text-ink">
            Showing {visibleMatches} of {totalFilteredMatches} filtered matches
          </p>
          <p className="text-sm leading-6 text-muted">
            {hasActiveFilters
              ? `${activeFilterCount} filter${activeFilterCount === 1 ? "" : "s"} active across ${totalImportedMatches} imported matches.`
              : `No filters applied across ${totalImportedMatches} imported matches.`}
          </p>
        </div>
        {hasActiveFilters ? (
          <Link
            href="/dashboard"
            className={themeClasses.buttonSecondary}
          >
            Clear filters
          </Link>
        ) : null}
      </div>

      {errors.length > 0 ? (
        <div className="rounded-2xl border border-warning/45 bg-warning/12 px-4 py-3 text-sm text-warning-foreground">
          <ul className="space-y-1">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <form action="/dashboard" method="get" className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
          <div className="space-y-2">
            <label htmlFor="dashboard-map" className="text-sm font-medium text-ink">
              Map
            </label>
            <select
              id="dashboard-map"
              name="map"
              defaultValue={values.map ?? ""}
              className={themeClasses.field}
            >
              <option value="">All maps</option>
              {options.maps.map((map) => (
                <option key={map} value={map}>
                  {map}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="dashboard-agent" className="text-sm font-medium text-ink">
              Agent
            </label>
            <select
              id="dashboard-agent"
              name="agent"
              defaultValue={values.agent ?? ""}
              className={themeClasses.field}
            >
              <option value="">All agents</option>
              {options.agents.map((agent) => (
                <option key={agent} value={agent}>
                  {agent}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="dashboard-queueType"
              className="text-sm font-medium text-ink"
            >
              Queue
            </label>
            <select
              id="dashboard-queueType"
              name="queueType"
              defaultValue={values.queueType ?? ""}
              className={themeClasses.field}
            >
              <option value="">All queues</option>
              {options.queueTypes.map((queue) => (
                <option key={queue.value} value={queue.value}>
                  {queue.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="dashboard-result"
              className="text-sm font-medium text-ink"
            >
              Result
            </label>
            <select
              id="dashboard-result"
              name="result"
              defaultValue={values.result ?? ""}
              className={themeClasses.field}
            >
              <option value="">All results</option>
              {options.results.map((result) => (
                <option key={result.value} value={result.value}>
                  {result.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="dashboard-from" className="text-sm font-medium text-ink">
              From
            </label>
            <input
              id="dashboard-from"
              name="from"
              type="date"
              defaultValue={values.from ?? ""}
              className={themeClasses.field}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="dashboard-to" className="text-sm font-medium text-ink">
              To
            </label>
            <input
              id="dashboard-to"
              name="to"
              type="date"
              defaultValue={values.to ?? ""}
              className={themeClasses.field}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className={themeClasses.buttonPrimary}>
            Apply filters
          </button>
          <p className="max-w-2xl text-sm leading-6 text-muted">
            Filters update both the match list and the summary widgets so your
            review context stays consistent.
          </p>
        </div>
      </form>
    </div>
  );
}
