import { calculateProfileCompletion } from "@/features/profile/server/profile-service";

describe("profile completion calculation", () => {
  it("returns a full completion score when the onboarding profile is filled", () => {
    expect(
      calculateProfileCompletion({
        displayName: "ControllerMain",
        preferredAgents: ["Omen", "Viper"],
        languages: ["English"],
        weeklyGoals: ["Improve map pool discipline"],
        playStyleNotes: "Calm defaults with structured utility.",
        scheduleSummary: "Weeknights 8-10 PM IST",
      }),
    ).toEqual({
      completedFields: 6,
      totalFields: 6,
      completionPercent: 100,
    });
  });

  it("handles sparse profiles without crashing", () => {
    expect(
      calculateProfileCompletion({
        displayName: "NewUser",
        preferredAgents: [],
        languages: [],
        weeklyGoals: [],
        playStyleNotes: null,
        scheduleSummary: null,
      }),
    ).toEqual({
      completedFields: 1,
      totalFields: 6,
      completionPercent: 17,
    });
  });
});

