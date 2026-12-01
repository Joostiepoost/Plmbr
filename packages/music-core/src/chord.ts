import { type Key, degreePitchClass } from "./key";
import { type Pitch, type PitchClass, samePitchClass, stepIndex } from "./pitch";

export type ChordRole = "root" | "third" | "fifth" | "seventh";
export type Inversion = 0 | 1 | 2 | 3;

/**
 * A functional chord in a key: scale degree + inversion + optional seventh.
 * `applied` marks a secondary (applied) dominant, e.g. V7/V = { degree: 5, seventh: true, applied: 5 }.
 * Flemish usage (Geeurickx, Weytjens): "DD" / "TD" (tussendominant).
 */
export interface ChordSpec {
  degree: number; // 1..7
  inversion: Inversion;
  seventh: boolean;
  applied?: number; // degree of the tonicised chord
}

export interface ChordMember {
  pc: PitchClass;
  role: ChordRole;
}

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];

/** Chord tones spelled in the key. Minor: V and VII use the raised leading tone; other degrees use natural minor. */
export function chordMembers(key: Key, spec: ChordSpec): ChordMember[] {
  if (spec.applied) {
    // Applied dominant: build V(7) of the tonicised degree as a temporary major key.
    const tonic = degreePitchClass(key, spec.applied);
    const local: Key = { tonic, mode: "major" };
    return chordMembers(local, { degree: 5, inversion: spec.inversion, seventh: spec.seventh });
  }
  const dominantFunction = spec.degree === 5 || spec.degree === 7;
  const opts = { natural7: !dominantFunction };
  const tone = (offset: number) => degreePitchClass(key, spec.degree + offset, opts);
  const members: ChordMember[] = [
    { pc: tone(0), role: "root" },
    { pc: tone(2), role: "third" },
    { pc: tone(4), role: "fifth" },
  ];
  if (spec.seventh) members.push({ pc: tone(6), role: "seventh" });
  return members;
}

export function roleOf(members: ChordMember[], pc: PitchClass): ChordRole | null {
  return members.find((m) => samePitchClass(m.pc, pc))?.role ?? null;
}

export function bassRole(spec: ChordSpec): ChordRole {
  return (["root", "third", "fifth", "seventh"] as const)[spec.inversion]!;
}

/** Figure suffix as used in Flemish/German school practice: 6, 64 (kwart-sext), 7, 65, 43, 2. */
export function figureSuffix(spec: ChordSpec): string {
  if (!spec.seventh) return ["", "6", "64", ""][spec.inversion]!;
  return ["7", "65", "43", "2"][spec.inversion]!;
}

export function numeralLabel(spec: ChordSpec): string {
  const base = `${ROMAN[spec.degree - 1]}${figureSuffix(spec)}`;
  if (spec.applied) return `${spec.seventh ? "V" + figureSuffix(spec) : "V"}/${ROMAN[spec.applied - 1]}`;
  return base;
}

/** Parse "I", "IV6", "V7", "V65", "II6", "VI", "V64", "V/V", "V7/IV". Case-insensitive numerals. */
export function parseNumeral(s: string): ChordSpec {
  const m = /^([ivIV]+)(64|6|7|65|43|42|2)?(?:\/([ivIV]+))?$/.exec(s.trim());
  if (!m) throw new Error(`Invalid numeral: ${s}`);
  const deg = ROMAN.indexOf(m[1]!.toUpperCase()) + 1;
  if (deg < 1) throw new Error(`Invalid numeral: ${s}`);
  const fig = m[2] ?? "";
  const seventh = ["7", "65", "43", "42", "2"].includes(fig);
  const inversion = ({ "": 0, "6": 1, "64": 2, "7": 0, "65": 1, "43": 2, "42": 3, "2": 3 } as Record<string, Inversion>)[fig]!;
  const spec: ChordSpec = { degree: deg, inversion, seventh };
  if (m[3]) {
    const applied = ROMAN.indexOf(m[3].toUpperCase()) + 1;
    if (applied < 1) throw new Error(`Invalid numeral: ${s}`);
    return { degree: 5, inversion, seventh, applied };
  }
  return spec;
}

/**
 * Identify a diatonic triad/seventh from sounding pitches, given the key.
 * Returns all candidate specs whose tones contain every sounding pitch class.
 */
export function identifyChord(key: Key, pitches: Pitch[], allowSevenths = false): ChordSpec[] {
  const sorted = [...pitches].sort((a, b) => a.octave * 7 + stepIndex(a.step) - (b.octave * 7 + stepIndex(b.step)));
  const bass = sorted[0];
  if (!bass) return [];
  const out: ChordSpec[] = [];
  for (let degree = 1; degree <= 7; degree++) {
    for (const seventh of allowSevenths ? [false, true] : [false]) {
      const base: ChordSpec = { degree, inversion: 0, seventh };
      const members = chordMembers(key, base);
      if (!pitches.every((p) => roleOf(members, p) !== null)) continue;
      const role = roleOf(members, bass)!;
      const inversion = (["root", "third", "fifth", "seventh"] as const).indexOf(role) as Inversion;
      out.push({ ...base, inversion });
    }
  }
  return out;
}

export function sameChord(a: ChordSpec, b: ChordSpec): boolean {
  return a.degree === b.degree && a.seventh === b.seventh && (a.applied ?? 0) === (b.applied ?? 0);
}
