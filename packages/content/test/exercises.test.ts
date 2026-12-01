import { describe, expect, it } from "vitest";
import { EXERCISES, toTask, toChorale, UNITS } from "@plmbr/content";
import { PROFILES_BY_ID, solve, check } from "@plmbr/rules";

describe("exercises", () => {
  for (const ex of EXERCISES) {
    it(`${ex.id} is solvable under its profile without errors`, () => {
      const profile = PROFILES_BY_ID[ex.profile]!;
      expect(profile).toBeDefined();
      const res = solve(toTask(ex), profile, { maxSolutions: 1, nodeLimit: 400_000 });
      expect(res.solutions.length).toBe(1);
      const sol = res.solutions[0]!;
      const errs = check(sol, profile).diagnostics.filter((d) => d.severity === "error");
      expect(errs).toEqual([]);
    });
  }
  it("unit references exist", () => {
    const unitIds = new Set(UNITS.map((u) => u.id));
    for (const ex of EXERCISES) expect(unitIds.has(ex.unit)).toBe(true);
  });
  it("given notes survive the round trip", () => {
    const ex = EXERCISES[0]!;
    const c = toChorale(ex);
    expect(c.slices[0]!.pitches.S).toMatchObject({ step: "E", octave: 4 });
    expect(c.slices[1]!.pitches.S).toBeNull();
  });
});
