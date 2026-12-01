import { describe, expect, it } from "vitest";
import { type Chorale, type Slice, type Voice, P, parseKey, parseNumeral, frac, pitchToString } from "@plmbr/music-core";
import { lookahead, choiceSafety, PROFILE_GEURICKX_STRICT as STRICT } from "@plmbr/rules";

/** Columns "S A T B" with "_" for an empty voice. */
function ch(key: string, cols: [string, string?][]): Chorale {
  const slices: Slice[] = cols.map(([satb, n], i) => {
    const [S, A, T, B] = satb.split(/\s+/).map((x) => (x === "_" ? null : P(x)));
    return { onset: frac(i, 2), duration: frac(1, 2), pitches: { S: S ?? null, A: A ?? null, T: T ?? null, B: B ?? null }, chord: n ? parseNumeral(n) : null };
  });
  return { key: parseKey(key), meter: { beats: 4, beatUnit: 4 }, slices };
}
const bassGiven = (n: number): Record<Voice, boolean[]> => ({ S: Array(n).fill(false), A: Array(n).fill(false), T: Array(n).fill(false), B: Array(n).fill(true) });

describe("look-ahead (guided mode)", () => {
  // Teacher's example: bass F–G (IV–V) in C major, soprano A–B moves with the bass.
  const parallelSoprano = ch("C", [["E4 C4 G3 C3", "I"], ["A4 _ _ F2", "IV"], ["B4 _ _ G2", "V"], ["_ _ _ C3", "I"]]);
  const contrarySoprano = ch("C", [["E4 C4 G3 C3", "I"], ["A4 _ _ F2", "IV"], ["G4 _ _ G2", "V"], ["_ _ _ C3", "I"]]);

  it("level 0 is silent", () => {
    expect(lookahead(parallelSoprano, STRICT, { level: 0, given: bassGiven(4) })).toEqual([]);
  });

  it("level 1 flags soprano A–B over F–G before the inner voices are written", () => {
    const p = lookahead(parallelSoprano, STRICT, { level: 1, given: bassGiven(4) });
    const d = p.find((x) => x.kind === "dead-end" && x.slices.join() === "1,2");
    expect(d).toBeDefined();
    expect(d!.notes.every((nt) => nt.voice === "S")).toBe(true);
    expect(d!.message.en).toMatch(/chords 2–3/);
  });

  it("contrary motion in the soprano raises no prediction", () => {
    expect(lookahead(contrarySoprano, STRICT, { level: 3, given: bassGiven(4) }).filter((x) => x.kind !== "forced-warning")).toEqual([]);
  });

  it("choice safety marks B4 as a dead end and G4 as safe for the soprano over V", () => {
    const c = ch("C", [["E4 C4 G3 C3", "I"], ["A4 _ _ F2", "IV"], ["_ _ _ G2", "V"], ["_ _ _ C3", "I"]]);
    const opts = [P("B4"), P("G4")];
    const s = choiceSafety(c, STRICT, 2, "S", opts);
    expect(Object.fromEntries(opts.map((o, k) => [pitchToString(o), s[k]]))).toMatchObject({ B4: "dead-end", G4: "safe" });
  });

  it("level 2 finds a dead end the next-chord check cannot see", () => {
    // Soprano F4 over IV and C5 over the next I: each neighbouring pair can still be completed,
    // but no error-free route leads through the V in between.
    const cols: [string, string][] = [["_ _ _ C3", "I"], ["F4 _ _ F2", "IV"], ["_ _ _ G2", "V"], ["C5 _ _ C3", "I"], ["_ _ _ F2", "IV"], ["B4 _ _ G2", "V"], ["_ _ _ C3", "I"]];
    const c = ch("C", cols);
    expect(lookahead(c, STRICT, { level: 1, given: bassGiven(7) })).toEqual([]);
    const p = lookahead(c, STRICT, { level: 2, given: bassGiven(7) });
    expect(p.map((x) => x.kind)).toEqual(["dead-end-later"]);
    expect(p[0]!.notes.every((nt) => nt.voice === "S")).toBe(true);
  });
});
