import {
  curatedMapCompTemplateSchema,
  parseCompositionLabSearchParams,
} from "@/features/composition-lab/domain/composition-lab.schemas";

describe("composition lab search parsing", () => {
  it("parses repeated role and agent filters with stable defaults", () => {
    const parsed = parseCompositionLabSearchParams({
      map: "Ascent",
      queueSize: "TRIO",
      playstyle: "FAST_SPACE",
      availableRoles: ["CONTROLLER", "INITIATOR"],
      preferredAgents: ["Omen", "Raze"],
    });

    expect(parsed).toEqual({
      map: "Ascent",
      queueSize: "TRIO",
      playstyle: "FAST_SPACE",
      availableRoles: ["CONTROLLER", "INITIATOR"],
      preferredAgents: ["Omen", "Raze"],
      errors: [],
    });
  });

  it("drops unsupported filter values and keeps the rest of the request usable", () => {
    const parsed = parseCompositionLabSearchParams({
      map: "Ascent",
      queueSize: "NOT_REAL",
      playstyle: "INVALID_STYLE",
      availableRoles: ["CONTROLLER", "NOT_A_ROLE"],
      preferredAgents: ["Omen", "Unknown"],
    });

    expect(parsed.queueSize).toBe("FIVE");
    expect(parsed.playstyle).toBeUndefined();
    expect(parsed.availableRoles).toEqual(["CONTROLLER"]);
    expect(parsed.preferredAgents).toEqual(["Omen"]);
    expect(parsed.errors).toEqual([
      "Ignored unsupported playstyle filter.",
      "Ignored unsupported queue size filter.",
      "Ignored unsupported role filter: NOT_A_ROLE.",
      "Ignored unsupported agent filter: Unknown.",
    ]);
  });

  it("rejects curated templates that use an unsupported playstyle label", () => {
    const parsed = curatedMapCompTemplateSchema.safeParse({
      map: "Ascent",
      playstyle: "Poke Heavy",
      title: "Bad template",
      recommendedAgents: ["Omen", "Sova", "KAY/O", "Killjoy", "Jett"],
      alternateAgents: ["Fade"],
      rationale: "This should fail because the playstyle is not curated.",
      coverageNotes: ["Reliable smokes"],
    });

    expect(parsed.success).toBe(false);
    expect(parsed.error?.flatten().fieldErrors.playstyle).toEqual([
      "Template playstyle must match one of the curated comp playstyles.",
    ]);
  });
});
