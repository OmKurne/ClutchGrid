import Link from "next/link";
import type { Route } from "next";

import { EmptyState } from "@/components/primitives/empty-state";
import { roleOptions } from "@/features/profile/domain/profile-options";
import {
  type CompPlaystyleValue,
  type QueueSizeValue,
} from "@/features/composition-lab/domain/constants";
import { themeClasses } from "@/lib/theme";

interface CompositionLabFiltersProps {
  values: {
    map: string;
    queueSize: QueueSizeValue;
    playstyle?: CompPlaystyleValue | undefined;
    availableRoles: string[];
    preferredAgents: string[];
  };
  errors: string[];
  options: {
    maps: string[];
    queueSizes: ReadonlyArray<{
      value: QueueSizeValue;
      label: string;
      helper: string;
    }>;
    playstyles: ReadonlyArray<{
      value: CompPlaystyleValue;
      label: string;
      helper: string;
    }>;
    agentGroups: ReadonlyArray<{
      role: string;
      roleLabel: string;
      agents: readonly string[];
    }>;
  };
  viewerSummary: {
    mainRoleLabel: string;
    preferredAgents: string[];
    recentMap: string | null;
  };
}

function FilterCheckbox(input: {
  name: string;
  value: string;
  label: string;
  checked: boolean;
  helper?: string;
}) {
  return (
    <label className={`${themeClasses.panelSubtle} block px-4 py-3 transition hover:border-accent/50`}>
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          name={input.name}
          value={input.value}
          defaultChecked={input.checked}
          className="mt-1 h-4 w-4 rounded border-border/70 bg-panel-muted text-accent focus:ring-accent/30"
        />
        <div>
          <p className="text-sm font-semibold text-ink">{input.label}</p>
          {input.helper ? (
            <p className="mt-1 text-xs leading-5 text-slate-500">{input.helper}</p>
          ) : null}
        </div>
      </div>
    </label>
  );
}

export function CompositionLabFilters({
  values,
  errors,
  options,
  viewerSummary,
}: CompositionLabFiltersProps) {
  if (options.maps.length === 0) {
    return (
      <div className="space-y-6">
        {errors.length > 0 ? (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-4 text-sm leading-6 text-amber-900">
            {errors.join(" ")}
          </div>
        ) : null}

        <EmptyState
          title="No curated map templates available"
          description="Add valid comp templates to the library before exploring this planner."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <div className={themeClasses.statTile}>
          <p className="text-sm text-slate-500">Main role</p>
          <p className="mt-2 text-lg font-semibold text-ink">
            {viewerSummary.mainRoleLabel}
          </p>
        </div>
        <div className={themeClasses.statTile}>
          <p className="text-sm text-slate-500">Profile comfort pool</p>
          <p className="mt-2 text-sm font-semibold leading-6 text-ink">
            {viewerSummary.preferredAgents.join(", ") || "Not set yet"}
          </p>
        </div>
        <div className={themeClasses.statTile}>
          <p className="text-sm text-slate-500">Recent map</p>
          <p className="mt-2 text-lg font-semibold text-ink">
            {viewerSummary.recentMap ?? "No match history yet"}
          </p>
        </div>
      </div>

      {errors.length > 0 ? (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-4 text-sm leading-6 text-amber-900">
          {errors.join(" ")}
        </div>
      ) : null}

      <form action="/dashboard/comp-lab" className="space-y-6">
        <div className="grid gap-5 md:grid-cols-3">
          <div className="space-y-2">
            <label htmlFor="comp-map" className="text-sm font-medium text-ink">
              Map
            </label>
            <select
              id="comp-map"
              name="map"
              defaultValue={values.map}
              className={themeClasses.field}
            >
              {options.maps.map((map) => (
                <option key={map} value={map}>
                  {map}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="comp-queueSize" className="text-sm font-medium text-ink">
              Queue size
            </label>
            <select
              id="comp-queueSize"
              name="queueSize"
              defaultValue={values.queueSize}
              className={themeClasses.field}
            >
              {options.queueSizes.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <p className="text-xs leading-5 text-slate-500">
              {
                options.queueSizes.find((option) => option.value === values.queueSize)
                  ?.helper
              }
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="comp-playstyle" className="text-sm font-medium text-ink">
              Desired playstyle
            </label>
            <select
              id="comp-playstyle"
              name="playstyle"
              defaultValue={values.playstyle ?? ""}
              className={themeClasses.field}
            >
              <option value="">Any seeded style</option>
              {options.playstyles.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <p className="text-xs leading-5 text-slate-500">
              {values.playstyle
                ? options.playstyles.find((option) => option.value === values.playstyle)
                    ?.helper
                : "Leave this open if you want the best current map fit, not one specific style."}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-ink">Available roles</p>
          <p className="text-sm leading-6 text-slate-600">
            Optional. Check the roles your current squad can actually cover.
          </p>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {roleOptions.map((role) => (
                <FilterCheckbox
                  key={role.value}
                  name="availableRoles"
                  value={role.value}
                  label={role.label}
                  checked={values.availableRoles.includes(role.value)}
                />
              ))}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-sm font-semibold text-ink">Preferred agents</p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Optional. The engine will reward comfort overlap, but it will still
              show alternates when the cleanest map template points elsewhere.
            </p>
          </div>

          <div className="space-y-4">
            {options.agentGroups.map((group) => (
              <div key={group.role} className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                  {group.roleLabel}
                </p>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {group.agents.map((agent) => (
                    <FilterCheckbox
                      key={agent}
                      name="preferredAgents"
                      value={agent}
                      label={agent}
                      checked={values.preferredAgents.includes(agent)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className={themeClasses.buttonPrimary}
          >
            Explore compositions
          </button>
          <Link
            href={"/dashboard/comp-lab" as Route}
            className={themeClasses.buttonSecondary}
          >
            Reset filters
          </Link>
        </div>
      </form>
    </div>
  );
}
