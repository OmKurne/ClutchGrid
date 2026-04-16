import { curatedMapCompTemplates } from "@/features/composition-lab/domain/knowledge-base";
import { generateCompositionLabAnalysis } from "@/features/composition-lab/domain/recommendation-engine";

describe("composition recommendation engine", () => {
  it("ranks the best matching map template first when comfort and playstyle align", () => {
    const ascentTemplates = curatedMapCompTemplates.filter(
      (template) => template.map === "Ascent",
    );

    const analysis = generateCompositionLabAnalysis(ascentTemplates, {
      map: "Ascent",
      playstyle: "DEFAULT_CONTROL",
      queueSize: "FIVE",
      availableRoles: ["CONTROLLER", "INITIATOR", "SENTINEL", "DUELIST"],
      preferredAgents: ["Omen", "Killjoy", "Jett"],
    });

    expect(analysis.primaryRecommendation?.title).toBe("Balanced Mid Control");
    expect(analysis.primaryRecommendation?.label).toBe("Best fit");
    expect(
      analysis.primaryRecommendation?.recommendedAgents.filter(
        (agent) => agent.isComfortPick,
      ).length,
    ).toBeGreaterThan(0);
    expect(analysis.alternateRecommendations[0]?.title).toBe(
      "Info Pressure Pick Comp",
    );
  });

  it("surfaces balance warnings when the selected pool lacks key roles or comfort overlap", () => {
    const bindTemplates = curatedMapCompTemplates.filter(
      (template) => template.map === "Bind",
    );

    const analysis = generateCompositionLabAnalysis(bindTemplates, {
      map: "Bind",
      playstyle: "FAST_SPACE",
      queueSize: "DUO",
      availableRoles: ["DUELIST"],
      preferredAgents: ["Jett", "Reyna"],
    });

    expect(analysis.globalWarnings[0]?.key).toBe("pool-missing-controller");
    expect(
      analysis.primaryRecommendation?.warnings.some(
        (warning) => warning.key === "Explosive Pocket Pressure-missing-role-pool",
      ),
    ).toBe(true);
    expect(
      analysis.primaryRecommendation?.warnings.some(
        (warning) => warning.key === "Explosive Pocket Pressure-comfort-gap",
      ),
    ).toBe(true);
  });
});
