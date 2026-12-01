import { describe, expect, it } from "vitest";
import { P, interval, intervalName, midi, parseKey, degreePitchClass, chordMembers, parseNumeral, identifyChord, signatureCount, keySpec, numeralLabel } from "@plmmr/music-core";

describe("pitch", () => {
  it("computes MIDI with C4 = 60", () => {
    expect(midi(P("C4"))).toBe(60);
    expect(midi(P("A4"))).toBe(69);
    expect(midi(P("B#3"))).toBe(60);
    expect(midi(P("Cb4"))).toBe(59);
  });
});

describe("interval", () => {
  it("keeps enharmonic spelling", () => {
    expect(intervalName(interval(P("F4"), P("G#4")))).toBe("A2");
    expect(intervalName(interval(P("F4"), P("Ab4")))).toBe("m3");
    expect(intervalName(interval(P("F4"), P("B4")))).toBe("A4");
    expect(intervalName(interval(P("B3"), P("F4")))).toBe("d5");
    expect(intervalName(interval(P("C3"), P("G4")))).toBe("P12");
    expect(interval(P("G4"), P("C4")).direction).toBe(-1);
  });
});

describe("key & chords", () => {
  it("spells minor dominant with raised leading tone", () => {
    const am = parseKey("Am");
    expect(degreePitchClass(am, 7)).toEqual({ step: "G", alter: 1 });
    const v = chordMembers(am, parseNumeral("V"));
    expect(v.map((m) => m.pc.step + m.pc.alter)).toEqual(["E0", "G1", "B0"]);
    const iii = chordMembers(am, parseNumeral("III"));
    expect(iii.map((m) => m.pc.step + m.pc.alter)).toEqual(["C0", "E0", "G0"]);
  });
  it("counts key signatures", () => {
    expect(signatureCount(parseKey("D"))).toBe(2);
    expect(signatureCount(parseKey("Bb"))).toBe(-2);
    expect(signatureCount(parseKey("Dm"))).toBe(-1);
    expect(keySpec(parseKey("F#m"))).toBe("F#m");
  });
  it("identifies chords and inversions", () => {
    const c = parseKey("C");
    const ids = identifyChord(c, [P("E3"), P("G3"), P("C4"), P("C5")]);
    expect(ids.map(numeralLabel)).toEqual(["I6"]);
  });
  it("parses applied numerals", () => {
    const s = parseNumeral("V7/V");
    expect(s).toMatchObject({ degree: 5, seventh: true, applied: 5 });
    const members = chordMembers(parseKey("C"), s);
    expect(members.map((m) => m.pc.step + m.pc.alter)).toEqual(["D0", "F1", "A0", "C0"]);
  });
});
