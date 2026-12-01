import { describe, expect, it } from "vitest";
import { type Chorale, type Slice, P, parseKey, parseNumeral, frac } from "@plmmr/music-core";
import { check, candidateChords, PROFILE_GEURICKX_STRICT as STRICT, PROFILE_WEYTJENS_B1 as FLEX, RULES } from "@plmmr/rules";

/** Build a chorale from columns "S A T B" + optional numeral. */
function ch(key: string, cols: [string, string?][]): Chorale {
  const slices: Slice[] = cols.map(([satb, n], i) => {
    const [S, A, T, B] = satb.split(/\s+/).map((x) => (x === "_" ? null : P(x)));
    return { onset: frac(i, 2), duration: frac(1, 2), pitches: { S: S!, A: A!, T: T!, B: B! }, chord: n ? parseNumeral(n) : null };
  });
  return { key: parseKey(key), meter: { beats: 4, beatUnit: 4 }, slices };
}
const ids = (c: Chorale, p = STRICT, sev = ["error"]) => check(c, p).diagnostics.filter((d) => sev.includes(d.severity)).map((d) => d.ruleId);

describe("catalogue", () => {
  it("every rule has sources and bilingual text", () => {
    for (const r of RULES) {
      expect(r.sources.length).toBeGreaterThan(0);
      expect(r.name.en && r.name.nl && r.rationale.en && r.rationale.nl).toBeTruthy();
    }
  });
});

describe("worked scaffold from the proposal (C: I–IV–V–I)", () => {
  const scaffold = ch("C", [["E4 C4 G3 C3", "I"], ["F4 C4 A3 F2", "IV"], ["D4 B3 G3 G2", "V"], ["E4 C4 G3 C3", "I"]]);
  it("has no errors", () => {
    expect(ids(scaffold, STRICT)).toEqual([]);
    expect(ids(scaffold, FLEX)).toEqual([]);
  });
});

describe("parallels", () => {
  it("flags compound parallel fifths C3–G4 → F3–C5 (proposal example)", () => {
    const c = ch("C", [["G4 E4 C4 C3", "I"], ["C5 A4 F4 F3", "IV"]]);
    const d = check(c, STRICT).diagnostics.find((x) => x.ruleId === "motion.parallel-fifths-octaves" && x.voices.join() === "S,B");
    expect(d).toBeDefined();
    expect(d?.severity).toBe("error");
  });
  it("flags contrary octaves", () => {
    const c = ch("C", [["C5 G4 E4 C3", "I"], ["G4 G4 D4 G3", "V"]]);
    expect(ids(c)).toContain("motion.parallel-fifths-octaves");
  });
  it("does not flag a held common tone", () => {
    const c = ch("C", [["G4 E4 C4 C3", "I"], ["G4 D4 B3 G2", "V"]]);
    expect(ids(c)).not.toContain("motion.parallel-fifths-octaves");
  });
});

describe("progressions and connections", () => {
  it("forbids V–IV", () => {
    const c = ch("C", [["D5 B4 G4 G3", "V"], ["C5 A4 F4 F3", "IV"]]);
    expect(ids(c)).toContain("progression.v-iv");
  });
  it("requires contrary motion in IV–V", () => {
    const good = ch("C", [["C5 A4 F4 F3", "IV"], ["B4 G4 D4 G3", "V"]]);
    expect(ids(good)).not.toContain("connection.second");
    const bad = ch("C", [["A4 F4 C4 F3", "IV"], ["B4 G4 D4 G3", "V"]]);
    expect(ids(bad)).toContain("connection.second");
  });
  it("accepts contrary-motion fifth connection as an alternative in the flexible profile", () => {
    // I–V with bass rising a fifth, upper voices all descending (no common tone held)
    const c = ch("C", [["E5 C5 G4 C3", "I"], ["D5 B4 G4 G3", "V"]]);
    const flex = check(c, FLEX).diagnostics.filter((d) => d.ruleId === "connection.fifth");
    expect(flex.every((d) => d.severity !== "error")).toBe(true);
  });
  it("leading tone must rise in the soprano", () => {
    const c = ch("C", [["B4 G4 D4 G3", "V"], ["G4 E4 C4 C3", "I"]]);
    expect(ids(c)).toContain("melodic.leading-tone");
  });
  it("inner leading tone: error in strict, alternative in flexible", () => {
    // not the final chord, so R-001 does not apply
    const c = ch("C", [["D5 G4 B3 G2", "V"], ["C5 G4 G3 C3", "I"], ["C5 A4 F3 F2", "IV"]]);
    expect(ids(c, STRICT)).toContain("melodic.leading-tone");
    expect(ids(c, FLEX)).not.toContain("melodic.leading-tone");
  });
  it("R-001: final chord — inner leading tone may fall to the fifth of I (all profiles)", () => {
    const c = ch("C", [["E5 C5 G4 C3", "I"], ["D5 B4 G4 G3", "V"], ["C5 G4 E4 C3", "I"]]);
    for (const p of [STRICT, FLEX]) {
      const lt = check(c, p).diagnostics.filter((d) => d.ruleId === "melodic.leading-tone");
      expect(lt.map((d) => d.severity)).toEqual(["alternative"]);
      expect(ids(c, p)).toEqual([]);
    }
  });
  it("R-001: also in the tenor (teacher confirmation, 30 Nov 2026)", () => {
    const c = ch("C", [["E5 G4 C4 C3", "I"], ["D5 G4 B3 G2", "V"], ["C5 E4 G3 C3", "I"]]);
    for (const p of [STRICT, FLEX]) {
      const lt = check(c, p).diagnostics.filter((d) => d.ruleId === "melodic.leading-tone");
      expect(lt.map((d) => [d.severity, d.voices])).toEqual([["alternative", ["T"]]]);
      expect(ids(c, p)).toEqual([]);
    }
  });
  it("R-001 does not apply before the final chord or to the soprano", () => {
    const mid = ch("C", [["D5 B4 G4 G3", "V"], ["C5 G4 E4 C3", "I"], ["C5 A4 F4 F3", "IV"]]);
    expect(ids(mid, STRICT)).toContain("melodic.leading-tone");
    const sop = ch("C", [["B4 G4 D4 G3", "V"], ["G4 E4 C4 C3", "I"]]);
    expect(ids(sop, FLEX)).toContain("melodic.leading-tone");
  });
  it("V–VI: leading tone rises, VI doubles the third", () => {
    const c = ch("C", [["D5 B4 G4 G3", "V"], ["C5 C5 E4 A3", "VI"]]);
    const res = check(c, FLEX).diagnostics;
    expect(res.filter((d) => d.severity === "error").map((d) => d.ruleId)).toEqual([]);
    expect(res.some((d) => d.ruleId === "chord.doubling" && d.severity === "alternative")).toBe(true);
  });
});

describe("minor", () => {
  it("flags V without raised leading tone", () => {
    const c = ch("Am", [["B4 G4 E4 E3", "V"]]);
    expect(ids(c)).toContain("chord.minor-leading-tone");
  });
  it("flags augmented second F–G#", () => {
    const c = ch("Am", [["A4 F4 D4 D3", "IV"], ["B4 G#4 E4 E3", "V"]]);
    expect(ids(c)).toContain("melodic.augmented");
  });
});

describe("vertical", () => {
  it("flags spacing, crossing and range", () => {
    expect(ids(ch("C", [["E5 C4 G3 C3", "I"]]))).toContain("voice.spacing");
    expect(ids(ch("C", [["C4 E4 G3 C3", "I"]]))).toContain("voice.crossing");
    expect(ids(ch("C", [["E4 C4 G3 C2", "I"]]))).toContain("voice.range");
  });
  it("flags doubled leading tone in V", () => {
    expect(ids(ch("C", [["B4 G4 B3 G2", "V"]]))).toContain("chord.leading-tone-doubled");
  });
  it("infers chords from a given bass when no numeral is supplied", () => {
    const r = check(ch("G", [["B4 G4 D4 G2"], ["C5 G4 E4 C3"]]), STRICT);
    expect(r.analysis.map((a) => a.chord?.degree)).toEqual([1, 4]);
  });
});

describe("candidate chords (menu filtering)", () => {
  it("a root-position bass fixes the chord; the soprano alone leaves options", () => {
    const key = parseKey("C");
    const sl = (S: string | null, B: string | null) => ({ onset: frac(0), duration: frac(1, 2), pitches: { S: S ? P(S) : null, A: null, T: null, B: B ? P(B) : null } });
    expect(candidateChords(key, STRICT, sl(null, "F2")).map((c) => c.degree)).toEqual([4]);
    expect(candidateChords(key, STRICT, sl("G4", null)).map((c) => c.degree).sort()).toEqual([1, 5]);
    expect(candidateChords(key, STRICT, sl("G4", "C3"), "S").map((c) => c.degree)).toEqual([1]);
    expect(candidateChords(key, STRICT, sl("B4", "C3"))).toEqual([]);
  });
});
