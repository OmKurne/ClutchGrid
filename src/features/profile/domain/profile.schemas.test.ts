import {
  createOnboardingFormValues,
  extractOnboardingFormValues,
  normalizeMultiSelectValues,
  parseOnboardingFormData,
  toOnboardingDebugPayload,
} from "@/features/profile/domain/profile.schemas";

describe("onboarding form parsing", () => {
  it("deduplicates multi-select values while preserving order", () => {
    expect(
      normalizeMultiSelectValues(["Omen", "Viper", "Omen", "Viper"]),
    ).toEqual(["Omen", "Viper"]);
  });

  it("parses onboarding data into a clean payload", () => {
    const formData = new FormData();
    formData.set("displayName", "  ControllerMain  ");
    formData.set("region", "AP");
    formData.set("rankBand", "GOLD");
    formData.set("mainRole", "CONTROLLER");
    formData.append("preferredAgents", "Omen");
    formData.append("preferredAgents", "Omen");
    formData.append("preferredAgents", "Viper");
    formData.append("languages", "English");
    formData.append("languages", "English");
    formData.append("weeklyGoals", "Improve map pool discipline");
    formData.set("playStyleNotes", "  ");
    formData.set("scheduleSummary", " Tue and Thu evenings ");

    const parsed = parseOnboardingFormData(formData);

    expect(parsed.success).toBe(true);

    if (!parsed.success) {
      return;
    }

    expect(parsed.data.preferredAgents).toEqual(["Omen", "Viper"]);
    expect(parsed.data.languages).toEqual(["English"]);
    expect(parsed.data.playStyleNotes).toBeUndefined();
    expect(parsed.data.scheduleSummary).toBe("Tue and Thu evenings");
  });

  it("extracts raw onboarding values so failed submissions can be restored", () => {
    const formData = new FormData();
    formData.set("displayName", "  Entry Fragger  ");
    formData.set("region", "EU");
    formData.set("rankBand", "PLATINUM");
    formData.set("mainRole", "DUELIST");
    formData.append("preferredAgents", "Jett");
    formData.append("preferredAgents", "Raze");
    formData.append("languages", "English");
    formData.append("weeklyGoals", "Reduce first deaths");
    formData.set("playStyleNotes", "Aggressive entries");
    formData.set("scheduleSummary", "");

    expect(extractOnboardingFormValues(formData)).toEqual({
      displayName: "  Entry Fragger  ",
      region: "EU",
      rankBand: "PLATINUM",
      mainRole: "DUELIST",
      preferredAgents: ["Jett", "Raze"],
      languages: ["English"],
      weeklyGoals: ["Reduce first deaths"],
      playStyleNotes: "Aggressive entries",
      scheduleSummary: "",
    });
  });

  it("normalizes nullable profile input into safe form defaults", () => {
    expect(
      createOnboardingFormValues({
        displayName: "ControllerMain",
        playStyleNotes: null,
        scheduleSummary: null,
      }),
    ).toEqual({
      displayName: "ControllerMain",
      region: "",
      rankBand: "",
      mainRole: "",
      preferredAgents: [],
      languages: [],
      weeklyGoals: [],
      playStyleNotes: "",
      scheduleSummary: "",
    });
  });

  it("builds a safe debug payload without logging free-text notes", () => {
    expect(
      toOnboardingDebugPayload(
        createOnboardingFormValues({
          displayName: "IGL",
          region: "AP",
          preferredAgents: ["Omen", "Viper"],
          languages: ["English"],
          weeklyGoals: ["Improve communication clarity"],
          playStyleNotes: "defaults",
          scheduleSummary: "weekends",
        }),
      ),
    ).toMatchObject({
      displayName: "IGL",
      region: "AP",
      preferredAgentCount: 2,
      languageCount: 1,
      weeklyGoalCount: 1,
      playStyleNotesLength: 8,
      scheduleSummaryLength: 8,
    });
  });
});
