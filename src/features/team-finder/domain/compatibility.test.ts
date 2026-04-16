import { calculateCompatibilityScore } from "@/features/team-finder/domain/compatibility";

describe("team-finder compatibility", () => {
  it("rewards complementary roles, close rank bands, schedule overlap, and shared language", () => {
    const result = calculateCompatibilityScore(
      {
        userId: "viewer",
        region: "AP",
        rankBand: "GOLD",
        mainRole: "CONTROLLER",
        preferredRoles: ["CONTROLLER", "INITIATOR"],
        languages: ["English", "Hindi"],
        availability: {
          days: ["TUE", "THU", "SAT"],
          sessionBlocks: ["EVENING"],
        },
      },
      {
        userId: "candidate",
        region: "AP",
        rankBand: "GOLD",
        mainRole: "DUELIST",
        preferredRoles: ["DUELIST"],
        languages: ["English"],
        availability: {
          days: ["THU", "SAT"],
          sessionBlocks: ["EVENING", "LATE_NIGHT"],
        },
      },
    );

    expect(result.score).toBeGreaterThanOrEqual(80);
    expect(result.label).toBe("High fit");
    expect(result.breakdown.find((item) => item.key === "role")?.points).toBe(40);
    expect(result.breakdown.find((item) => item.key === "rank")?.points).toBe(25);
    expect(result.breakdown.find((item) => item.key === "language")?.points).toBe(10);
  });

  it("drops to a stretch fit when core compatibility signals are missing", () => {
    const result = calculateCompatibilityScore(
      {
        userId: "viewer",
        region: "AP",
        rankBand: "GOLD",
        mainRole: "CONTROLLER",
        preferredRoles: ["CONTROLLER"],
        languages: ["English"],
        availability: {
          days: ["TUE"],
          sessionBlocks: ["EVENING"],
        },
      },
      {
        userId: "candidate",
        region: "EU",
        rankBand: "ASCENDANT",
        mainRole: "CONTROLLER",
        preferredRoles: ["CONTROLLER"],
        languages: ["Spanish"],
        availability: {
          days: ["SUN"],
          sessionBlocks: ["MORNING"],
        },
      },
    );

    expect(result.label).toBe("Stretch fit");
    expect(result.breakdown.find((item) => item.key === "role")?.points).toBe(14);
    expect(result.breakdown.find((item) => item.key === "schedule")?.points).toBe(0);
    expect(result.breakdown.find((item) => item.key === "language")?.points).toBe(0);
  });
});
