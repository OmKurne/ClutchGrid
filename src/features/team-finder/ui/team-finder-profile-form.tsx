"use client";

import { useActionState } from "react";

import { SubmitButton } from "@/features/auth/ui/submit-button";
import {
  agentOptions,
  formatRankBandLabel,
  formatRegionLabel,
  formatRoleLabel,
  languageOptions,
  rankBandOptions,
  regionOptions,
  roleOptions,
} from "@/features/profile/domain/profile-options";
import {
  availabilityDayOptions,
  commsStyleOptions,
  formatAvailabilityDayLabel,
  formatSessionBlockLabel,
  sessionBlockOptions,
  teamFinderVisibilityOptions,
} from "@/features/team-finder/domain/team-finder-options";
import { upsertTeamFinderProfileAction } from "@/features/team-finder/actions";
import { initialFormState } from "@/lib/form-state";

import { FieldError } from "./field-error";
import { FormFeedback } from "./form-feedback";

interface TeamFinderProfileFormProps {
  initialValues: {
    displayName: string;
    region: (typeof regionOptions)[number]["value"];
    rankBand: (typeof rankBandOptions)[number]["value"];
    mainRole: (typeof roleOptions)[number]["value"];
    preferredRoles: Array<(typeof roleOptions)[number]["value"]>;
    preferredAgents: string[];
    languages: string[];
    scheduleSummary: string;
    availabilityDays: Array<(typeof availabilityDayOptions)[number]["value"]>;
    availabilitySessionBlocks: Array<
      (typeof sessionBlockOptions)[number]["value"]
    >;
    commsStyle: (typeof commsStyleOptions)[number];
    visibility: (typeof teamFinderVisibilityOptions)[number]["value"];
    bio: string;
  };
}

export function TeamFinderProfileForm({
  initialValues,
}: TeamFinderProfileFormProps) {
  const [state, formAction] = useActionState(
    upsertTeamFinderProfileAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="space-y-8">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <label
            htmlFor="team-finder-displayName"
            className="text-sm font-medium text-ink"
          >
            Display name
          </label>
          <input
            id="team-finder-displayName"
            name="displayName"
            defaultValue={initialValues.displayName}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          />
          <FieldError message={state.fieldErrors?.displayName?.[0]} />
        </div>

        <div className="space-y-2">
          <label htmlFor="team-finder-region" className="text-sm font-medium text-ink">
            Region
          </label>
          <select
            id="team-finder-region"
            name="region"
            defaultValue={initialValues.region}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          >
            {regionOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-500">
            Current baseline: {formatRegionLabel(initialValues.region)}
          </p>
          <FieldError message={state.fieldErrors?.region?.[0]} />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="team-finder-rankBand"
            className="text-sm font-medium text-ink"
          >
            Rank band
          </label>
          <select
            id="team-finder-rankBand"
            name="rankBand"
            defaultValue={initialValues.rankBand}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          >
            {rankBandOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-500">
            Current baseline: {formatRankBandLabel(initialValues.rankBand)}
          </p>
          <FieldError message={state.fieldErrors?.rankBand?.[0]} />
        </div>

        <div className="space-y-2 md:col-span-2">
          <label
            htmlFor="team-finder-mainRole"
            className="text-sm font-medium text-ink"
          >
            Main role
          </label>
          <select
            id="team-finder-mainRole"
            name="mainRole"
            defaultValue={initialValues.mainRole}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          >
            {roleOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-500">
            Current baseline: {formatRoleLabel(initialValues.mainRole)}
          </p>
          <FieldError message={state.fieldErrors?.mainRole?.[0]} />
        </div>
      </div>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium text-ink">Preferred roles</legend>
        <p className="text-sm leading-6 text-slate-600">
          Pick the roles you want to queue around. Include your own main role so the
          compatibility logic has a stable baseline.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {roleOptions.map((role) => (
            <label
              key={role.value}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700"
            >
              <input
                type="checkbox"
                name="preferredRoles"
                value={role.value}
                defaultChecked={initialValues.preferredRoles.includes(role.value)}
                className="h-4 w-4 rounded border-slate-300 text-ink focus:ring-ink"
              />
              {role.label}
            </label>
          ))}
        </div>
        <FieldError message={state.fieldErrors?.preferredRoles?.[0]} />
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium text-ink">Preferred agents</legend>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {agentOptions.map((agent) => (
            <label
              key={agent}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700"
            >
              <input
                type="checkbox"
                name="preferredAgents"
                value={agent}
                defaultChecked={initialValues.preferredAgents.includes(agent)}
                className="h-4 w-4 rounded border-slate-300 text-ink focus:ring-ink"
              />
              {agent}
            </label>
          ))}
        </div>
        <FieldError message={state.fieldErrors?.preferredAgents?.[0]} />
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium text-ink">Languages</legend>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {languageOptions.map((language) => (
            <label
              key={language}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700"
            >
              <input
                type="checkbox"
                name="languages"
                value={language}
                defaultChecked={initialValues.languages.includes(language)}
                className="h-4 w-4 rounded border-slate-300 text-ink focus:ring-ink"
              />
              {language}
            </label>
          ))}
        </div>
        <FieldError message={state.fieldErrors?.languages?.[0]} />
      </fieldset>

      <div className="grid gap-5 xl:grid-cols-2">
        <div className="space-y-2">
          <label
            htmlFor="team-finder-scheduleSummary"
            className="text-sm font-medium text-ink"
          >
            Schedule summary
          </label>
          <textarea
            id="team-finder-scheduleSummary"
            name="scheduleSummary"
            rows={4}
            defaultValue={initialValues.scheduleSummary}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
            placeholder="Example: Tue/Thu ranked blocks, Sunday review session."
          />
          <FieldError message={state.fieldErrors?.scheduleSummary?.[0]} />
        </div>

        <div className="space-y-2">
          <label htmlFor="team-finder-bio" className="text-sm font-medium text-ink">
            Bio
          </label>
          <textarea
            id="team-finder-bio"
            name="bio"
            rows={4}
            defaultValue={initialValues.bio}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
            placeholder="Example: controller main looking for calm duo sessions and quick post-set reviews."
          />
          <FieldError message={state.fieldErrors?.bio?.[0]} />
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <fieldset className="space-y-3 rounded-[1.5rem] border border-slate-200 bg-slate-50 p-4">
          <legend className="px-2 text-sm font-medium text-ink">
            Available days
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {availabilityDayOptions.map((day) => (
              <label
                key={day.value}
                className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm text-slate-700"
              >
                <input
                  type="checkbox"
                  name="availabilityDays"
                  value={day.value}
                  defaultChecked={initialValues.availabilityDays.includes(day.value)}
                  className="h-4 w-4 rounded border-slate-300 text-ink focus:ring-ink"
                />
                {day.label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-3 rounded-[1.5rem] border border-slate-200 bg-slate-50 p-4">
          <legend className="px-2 text-sm font-medium text-ink">
            Session blocks
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {sessionBlockOptions.map((block) => (
              <label
                key={block.value}
                className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm text-slate-700"
              >
                <input
                  type="checkbox"
                  name="availabilitySessionBlocks"
                  value={block.value}
                  defaultChecked={initialValues.availabilitySessionBlocks.includes(
                    block.value,
                  )}
                  className="h-4 w-4 rounded border-slate-300 text-ink focus:ring-ink"
                />
                {block.label}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <FieldError message={state.fieldErrors?.availability?.[0]} />

      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <label
            htmlFor="team-finder-commsStyle"
            className="text-sm font-medium text-ink"
          >
            Comms style
          </label>
          <select
            id="team-finder-commsStyle"
            name="commsStyle"
            defaultValue={initialValues.commsStyle}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          >
            {commsStyleOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <FieldError message={state.fieldErrors?.commsStyle?.[0]} />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="team-finder-visibility"
            className="text-sm font-medium text-ink"
          >
            Visibility
          </label>
          <select
            id="team-finder-visibility"
            name="visibility"
            defaultValue={initialValues.visibility}
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-ink"
          >
            {teamFinderVisibilityOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <FieldError message={state.fieldErrors?.visibility?.[0]} />
        </div>
      </div>

      <div className="rounded-[1.75rem] bg-slate-50 px-5 py-5 text-sm leading-6 text-slate-600">
        Saving this form also updates your shared player baseline for region, rank,
        main role, agents, languages, and schedule. Availability is stored as
        structured day and session-block data for predictable matching.
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          {initialValues.availabilityDays.map((day) => (
            <span key={day}>{formatAvailabilityDayLabel(day)}</span>
          ))}
          {initialValues.availabilitySessionBlocks.map((block) => (
            <span key={block}>{formatSessionBlockLabel(block)}</span>
          ))}
        </div>
      </div>

      <FormFeedback state={state} />

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton
          idleLabel="Save team-finder profile"
          pendingLabel="Saving profile..."
        />
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Keep the profile specific enough for matchmaking, but lightweight enough to
          update whenever your queue habits change.
        </p>
      </div>
    </form>
  );
}
