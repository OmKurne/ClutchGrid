const {
  userFindUniqueMock,
  matchFindFirstMock,
  mapCompTemplateFindManyMock,
} = vi.hoisted(() => ({
  userFindUniqueMock: vi.fn(),
  matchFindFirstMock: vi.fn(),
  mapCompTemplateFindManyMock: vi.fn(),
}));

vi.mock("@/server/db/client", () => ({
  prisma: {
    user: {
      findUnique: userFindUniqueMock,
    },
    match: {
      findFirst: matchFindFirstMock,
    },
    mapCompTemplate: {
      findMany: mapCompTemplateFindManyMock,
    },
  },
}));

import { getCompositionLabWorkspaceData } from "@/features/composition-lab/server/composition-lab-service";

describe("composition lab service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("builds a workspace with a recent-map default and ranked recommendations", async () => {
    userFindUniqueMock.mockResolvedValue({
      email: "demo@valo.local",
      profile: {
        displayName: "Demo Controller",
        mainRole: "CONTROLLER",
        preferredAgents: ["Omen", "Viper"],
      },
    });
    matchFindFirstMock.mockResolvedValue({
      map: "Lotus",
    });
    mapCompTemplateFindManyMock.mockResolvedValue([
      {
        id: "template-1",
        map: "Ascent",
        playstyle: "Default Control",
        title: "Balanced Mid Control",
        recommendedAgents: ["Omen", "Sova", "KAY/O", "Killjoy", "Jett"],
        alternateAgents: ["Fade", "Cypher"],
        rationale: "Stable default comp for Ascent planning sessions.",
        coverageNotes: ["Reliable smokes", "Good info", "Clear anchor"],
      },
      {
        id: "template-2",
        map: "Lotus",
        playstyle: "Fast Space",
        title: "Triple Threat Rotate Pressure",
        recommendedAgents: ["Omen", "Fade", "Raze", "Killjoy", "Viper"],
        alternateAgents: ["Breach", "Cypher"],
        rationale: "Fast Lotus planning comp for rotate-heavy rounds.",
        coverageNotes: ["Double controller", "Entry pressure", "Simple rotate cues"],
      },
      {
        id: "template-3",
        map: "Lotus",
        playstyle: "Double Controller",
        title: "Controlled Space Lock",
        recommendedAgents: ["Omen", "Viper", "Fade", "Killjoy", "Raze"],
        alternateAgents: ["Breach", "Cypher"],
        rationale: "Calmer Lotus comp for layered control.",
        coverageNotes: ["Safer re-clears", "Stable post-plants", "Cleaner pivots"],
      },
    ]);

    const workspace = await getCompositionLabWorkspaceData("user-1", {});

    expect(workspace.selectionSummary.map).toBe("Lotus");
    expect(workspace.filters.values.map).toBe("Lotus");
    expect(workspace.recommendations.primaryRecommendation?.map).toBe("Lotus");
    expect(workspace.recommendations.alternateRecommendations).toHaveLength(1);
    expect(workspace.librarySummary).toEqual({
      templateCount: 3,
      mapCount: 2,
    });
  });

  it("warns when invalid templates are ignored and still uses valid library rows", async () => {
    userFindUniqueMock.mockResolvedValue({
      email: "demo@valo.local",
      profile: {
        displayName: "Demo Controller",
        mainRole: "CONTROLLER",
        preferredAgents: ["Omen", "Viper"],
      },
    });
    matchFindFirstMock.mockResolvedValue({
      map: "Ascent",
    });
    mapCompTemplateFindManyMock.mockResolvedValue([
      {
        id: "template-1",
        map: "Ascent",
        playstyle: "Default Control",
        title: "Balanced Mid Control",
        recommendedAgents: ["Omen", "Sova", "KAY/O", "Killjoy", "Jett"],
        alternateAgents: ["Fade", "Cypher"],
        rationale: "Stable default comp for Ascent planning sessions.",
        coverageNotes: ["Reliable smokes", "Good info", "Clear anchor"],
      },
      {
        id: "template-2",
        map: "Ascent",
        playstyle: "Unsupported Style",
        title: "Broken Template",
        recommendedAgents: ["Omen", "Sova", "KAY/O", "Killjoy", "Jett"],
        alternateAgents: ["Fade"],
        rationale: "This record should be ignored by the service.",
        coverageNotes: ["Reliable smokes"],
      },
    ]);

    const workspace = await getCompositionLabWorkspaceData("user-1", {});

    expect(workspace.librarySummary).toEqual({
      templateCount: 1,
      mapCount: 1,
    });
    expect(workspace.filters.errors).toContain(
      "Ignored 1 invalid comp template in the current library.",
    );
    expect(workspace.recommendations.primaryRecommendation?.title).toBe(
      "Balanced Mid Control",
    );
  });
});
