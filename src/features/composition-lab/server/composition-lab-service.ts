import { unstable_cache } from "next/cache";

import { prisma } from "@/server/db/client";

import { formatRoleLabel } from "@/features/profile/domain/profile-options";

import type {
  CompositionLabSearchParams,
  CuratedMapCompTemplate,
} from "../domain/composition-lab.schemas";
import {
  curatedMapCompTemplateSchema,
  parseCompositionLabSearchParams,
} from "../domain/composition-lab.schemas";
import {
  agentOptionsByRole,
  compPlaystyleOptions,
  formatCompPlaystyleLabel,
  formatQueueSizeLabel,
  queueSizeOptions,
  type CompPlaystyleValue,
} from "../domain/constants";
import {
  generateCompositionLabAnalysis,
  type CompositionLabAnalysis,
} from "../domain/recommendation-engine";

export class CompositionLabServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CompositionLabServiceError";
  }
}

export interface CompositionLabWorkspaceData {
  viewerSummary: {
    displayName: string;
    mainRoleLabel: string;
    preferredAgents: string[];
    recentMap: string | null;
  };
  filters: {
    values: {
      map: string;
      queueSize: (typeof queueSizeOptions)[number]["value"];
      playstyle?: CompPlaystyleValue | undefined;
      availableRoles: string[];
      preferredAgents: string[];
    };
    errors: string[];
    options: {
      maps: string[];
      queueSizes: typeof queueSizeOptions;
      playstyles: typeof compPlaystyleOptions;
      agentGroups: typeof agentOptionsByRole;
    };
  };
  selectionSummary: {
    map: string;
    queueSizeLabel: string;
    playstyleLabel: string;
    templateCountForMap: number;
  };
  recommendations: CompositionLabAnalysis;
  librarySummary: {
    templateCount: number;
    mapCount: number;
  };
}

function getViewerDisplayName(input: {
  email: string;
  profile: {
    displayName: string;
    mainRole: string;
    preferredAgents: string[];
  } | null;
}) {
  return input.profile?.displayName ?? input.email;
}

function validateTemplateRecords(
  templates: Array<{
    id: string;
    map: string;
    playstyle: string;
    title: string;
    recommendedAgents: string[];
    alternateAgents: string[];
    rationale: string;
    coverageNotes: string[];
  }>,
) {
  const parsedTemplates: CuratedMapCompTemplate[] = [];
  let invalidCount = 0;

  for (const template of templates) {
    const parsed = curatedMapCompTemplateSchema.safeParse(template);

    if (parsed.success) {
      parsedTemplates.push(parsed.data);
      continue;
    }

    invalidCount += 1;
  }

  return {
    parsedTemplates,
    invalidCount,
  };
}

function getSelectedMap(input: {
  requestedMap: string | undefined;
  recentMap: string | null;
  availableMaps: string[];
  errors: string[];
}) {
  if (input.requestedMap) {
    if (input.availableMaps.includes(input.requestedMap)) {
      return input.requestedMap;
    }

    input.errors.push("Selected map is not available in the current comp library.");
  }

  if (input.recentMap && input.availableMaps.includes(input.recentMap)) {
    return input.recentMap;
  }

  return input.availableMaps[0] ?? "";
}

function getPlaystyleLabel(value?: CompPlaystyleValue) {
  if (!value) {
    return "Any seeded style";
  }

  return formatCompPlaystyleLabel(value);
}

async function loadCompositionTemplateLibrary() {
  const rawTemplates = await prisma.mapCompTemplate.findMany({
    orderBy: [{ map: "asc" }, { playstyle: "asc" }, { title: "asc" }],
    select: {
      id: true,
      map: true,
      playstyle: true,
      title: true,
      recommendedAgents: true,
      alternateAgents: true,
      rationale: true,
      coverageNotes: true,
    },
  });

  return validateTemplateRecords(rawTemplates);
}

const getCachedCompositionTemplateLibrary = unstable_cache(
  async () => loadCompositionTemplateLibrary(),
  ["composition-lab-template-library"],
  {
    revalidate: 300,
  },
);

async function getCompositionTemplateLibrary() {
  try {
    return await getCachedCompositionTemplateLibrary();
  } catch (error: unknown) {
    if (
      error instanceof Error &&
      error.message.includes("incrementalCache missing")
    ) {
      return loadCompositionTemplateLibrary();
    }

    throw error;
  }
}

export async function getCompositionLabWorkspaceData(
  userId: string,
  searchParams: CompositionLabSearchParams,
): Promise<CompositionLabWorkspaceData> {
  const [viewer, recentMatch, cachedTemplateLibrary] = await Promise.all([
    prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        email: true,
        profile: {
          select: {
            displayName: true,
            mainRole: true,
            preferredAgents: true,
          },
        },
      },
    }),
    prisma.match.findFirst({
      where: {
        userId,
      },
      orderBy: {
        startedAt: "desc",
      },
      select: {
        map: true,
      },
    }),
    getCompositionTemplateLibrary(),
  ]);

  if (!viewer?.profile) {
    throw new CompositionLabServiceError(
      "Complete onboarding before using the composition lab.",
    );
  }

  const parsedFilters = parseCompositionLabSearchParams(searchParams);
  const { parsedTemplates: validatedTemplates, invalidCount } =
    cachedTemplateLibrary;
  const availableMaps = [...new Set(validatedTemplates.map((template) => template.map))];
  const errors = [...parsedFilters.errors];

  if (invalidCount > 0) {
    errors.push(
      `Ignored ${invalidCount} invalid comp template${invalidCount === 1 ? "" : "s"} in the current library.`,
    );
  }

  const selectedMap = getSelectedMap({
    requestedMap: parsedFilters.map,
    recentMap: recentMatch?.map ?? null,
    availableMaps,
    errors,
  });
  const templatesForSelectedMap = validatedTemplates.filter(
    (template) => template.map === selectedMap,
  );
  const hasExactPlaystyleTemplate =
    parsedFilters.playstyle == null
      ? true
      : templatesForSelectedMap.some(
          (template) =>
            template.playstyle ===
            compPlaystyleOptions.find(
              (option) => option.value === parsedFilters.playstyle,
            )?.templateLabel,
        );

  if (parsedFilters.playstyle && !hasExactPlaystyleTemplate && selectedMap) {
    errors.push(
      "No exact template matches that playstyle on the selected map yet. Showing the closest seeded options instead.",
    );
  }

  const recommendations = generateCompositionLabAnalysis(templatesForSelectedMap, {
    map: selectedMap,
    queueSize: parsedFilters.queueSize,
    ...(parsedFilters.playstyle ? { playstyle: parsedFilters.playstyle } : {}),
    availableRoles: parsedFilters.availableRoles,
    preferredAgents: parsedFilters.preferredAgents,
  });

  return {
    viewerSummary: {
      displayName: getViewerDisplayName(viewer),
      mainRoleLabel: formatRoleLabel(viewer.profile.mainRole),
      preferredAgents: viewer.profile.preferredAgents,
      recentMap: recentMatch?.map ?? null,
    },
    filters: {
      values: {
        map: selectedMap,
        queueSize: parsedFilters.queueSize,
        ...(parsedFilters.playstyle ? { playstyle: parsedFilters.playstyle } : {}),
        availableRoles: parsedFilters.availableRoles,
        preferredAgents: parsedFilters.preferredAgents,
      },
      errors,
      options: {
        maps: availableMaps,
        queueSizes: queueSizeOptions,
        playstyles: compPlaystyleOptions,
        agentGroups: agentOptionsByRole,
      },
    },
    selectionSummary: {
      map: selectedMap,
      queueSizeLabel: formatQueueSizeLabel(parsedFilters.queueSize),
      playstyleLabel: getPlaystyleLabel(parsedFilters.playstyle),
      templateCountForMap: templatesForSelectedMap.length,
    },
    recommendations,
    librarySummary: {
      templateCount: validatedTemplates.length,
      mapCount: availableMaps.length,
    },
  };
}
