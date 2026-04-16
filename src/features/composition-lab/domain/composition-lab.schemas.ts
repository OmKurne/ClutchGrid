import { z } from "zod";

import {
  agentOptions,
  roleValues,
  type AgentValue,
  type RoleValue,
} from "@/features/profile/domain/profile-options";

import {
  compTemplatePlaystyleLabels,
  compPlaystyleValues,
  queueSizeValues,
  type CompPlaystyleValue,
  type QueueSizeValue,
} from "./constants";

type SearchParamValue = string | string[] | undefined;

function getFirstSearchParamValue(value: SearchParamValue) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function getSearchParamValues(value: SearchParamValue) {
  const values = Array.isArray(value) ? value : value ? [value] : [];

  return values
    .flatMap((entry) => entry.split(","))
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

function uniqueValues<TValue extends string>(values: TValue[]) {
  return [...new Set(values)];
}

const queueSizeSchema = z.enum(queueSizeValues);
const roleSchema = z.enum(roleValues);
const agentSchema = z.enum(agentOptions);
const compPlaystyleSchema = z.enum(compPlaystyleValues);

export const curatedMapCompTemplateSchema = z.object({
  map: z.string().trim().min(1, "Template map is required."),
  playstyle: z.enum(compTemplatePlaystyleLabels, {
    errorMap: () => ({
      message: "Template playstyle must match one of the curated comp playstyles.",
    }),
  }),
  title: z.string().trim().min(3, "Template title is required."),
  recommendedAgents: z
    .array(agentSchema)
    .length(5, "A curated comp template must include five recommended agents."),
  alternateAgents: z
    .array(agentSchema)
    .max(3, "Keep alternate picks focused for MVP clarity."),
  rationale: z.string().trim().min(12, "Template rationale should explain why the comp works."),
  coverageNotes: z
    .array(z.string().trim().min(3, "Coverage notes must be readable."))
    .min(1, "At least one coverage note is required.")
    .max(5, "Keep coverage notes concise for MVP readability."),
});

export type CuratedMapCompTemplate = z.infer<typeof curatedMapCompTemplateSchema>;

export interface CompositionLabSearchParams {
  map?: SearchParamValue;
  playstyle?: SearchParamValue;
  queueSize?: SearchParamValue;
  availableRoles?: SearchParamValue;
  preferredAgents?: SearchParamValue;
}

export interface ParsedCompositionLabSearchParams {
  map?: string;
  playstyle?: CompPlaystyleValue;
  queueSize: QueueSizeValue;
  availableRoles: RoleValue[];
  preferredAgents: AgentValue[];
  errors: string[];
}

function parseEnumList<TValue extends string>(input: {
  values: string[];
  schema: z.ZodEnum<[TValue, ...TValue[]]>;
  label: string;
}) {
  const parsedValues: TValue[] = [];
  const errors: string[] = [];

  for (const value of uniqueValues(input.values)) {
    const parsed = input.schema.safeParse(value);

    if (parsed.success) {
      parsedValues.push(parsed.data);
      continue;
    }

    errors.push(`Ignored unsupported ${input.label}: ${value}.`);
  }

  return {
    values: parsedValues,
    errors,
  };
}

export function parseCompositionLabSearchParams(
  input: CompositionLabSearchParams,
): ParsedCompositionLabSearchParams {
  const errors: string[] = [];

  const rawMap = getFirstSearchParamValue(input.map);
  const map = rawMap?.trim() ? rawMap.trim() : undefined;

  const rawPlaystyle = getFirstSearchParamValue(input.playstyle);
  const parsedPlaystyle = rawPlaystyle
    ? compPlaystyleSchema.safeParse(rawPlaystyle)
    : undefined;
  const playstyle =
    parsedPlaystyle && parsedPlaystyle.success ? parsedPlaystyle.data : undefined;

  if (parsedPlaystyle && !parsedPlaystyle.success) {
    errors.push("Ignored unsupported playstyle filter.");
  }

  const rawQueueSize = getFirstSearchParamValue(input.queueSize);
  const parsedQueueSize = rawQueueSize
    ? queueSizeSchema.safeParse(rawQueueSize)
    : undefined;
  const queueSize =
    parsedQueueSize && parsedQueueSize.success ? parsedQueueSize.data : "FIVE";

  if (parsedQueueSize && !parsedQueueSize.success) {
    errors.push("Ignored unsupported queue size filter.");
  }

  const parsedAvailableRoles = parseEnumList({
    values: getSearchParamValues(input.availableRoles),
    schema: roleSchema,
    label: "role filter",
  });

  const parsedPreferredAgents = parseEnumList({
    values: getSearchParamValues(input.preferredAgents),
    schema: agentSchema,
    label: "agent filter",
  });

  errors.push(...parsedAvailableRoles.errors, ...parsedPreferredAgents.errors);

  return {
    ...(map ? { map } : {}),
    ...(playstyle ? { playstyle } : {}),
    queueSize,
    availableRoles: parsedAvailableRoles.values,
    preferredAgents: parsedPreferredAgents.values,
    errors,
  };
}
