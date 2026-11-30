import { type PitchClass, type Step, STEPS, stepIndex, chroma } from "./pitch";

export type Mode = "major" | "minor";

export interface Key {
  tonic: PitchClass;
  mode: Mode;
}

const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];
const NATURAL_MINOR_STEPS = [0, 2, 3, 5, 7, 8, 10];

/**
 * Pitch class of a scale degree (1–7).
 * In minor, degree 7 is the raised leading tone by default (harmonic minor),
 * which is what V and VII use. Pass `{ natural7: true }` for the subtonic,
 * `{ raised6: true }` for the ascending melodic-minor sixth.
 */
export function degreePitchClass(key: Key, degree: number, opts: { natural7?: boolean; raised6?: boolean } = {}): PitchClass {
  const d = ((((degree - 1) % 7) + 7) % 7);
  const step = STEPS[(stepIndex(key.tonic.step) + d) % 7]!;
  let semis = (key.mode === "major" ? MAJOR_STEPS : NATURAL_MINOR_STEPS)[d]!;
  if (key.mode === "minor") {
    if (d === 6 && !opts.natural7) semis += 1;
    if (d === 5 && opts.raised6) semis += 1;
  }
  const target = (chroma(key.tonic) + semis) % 12;
  const natural = chroma({ step, alter: 0 });
  let alter = target - natural;
  if (alter > 6) alter -= 12;
  if (alter < -6) alter += 12;
  return { step, alter };
}

/** Key signature alteration for a given letter (natural minor for minor keys). */
export function signatureAlter(key: Key, step: Step): number {
  for (let d = 1; d <= 7; d++) {
    const pc = degreePitchClass(key, d, { natural7: true });
    if (pc.step === step) return pc.alter;
  }
  return 0;
}

/** Number of sharps (positive) or flats (negative) in the key signature. */
export function signatureCount(key: Key): number {
  let n = 0;
  for (const s of STEPS) n += signatureAlter(key, s);
  return n;
}

/** Scale degree (1–7) of a pitch class in this key, regardless of alteration, or null if the letter is foreign (never for diatonic letters). */
export function degreeOfStep(key: Key, step: Step): number {
  return ((stepIndex(step) - stepIndex(key.tonic.step) + 7) % 7) + 1;
}

const MAJOR_NAMES_SHARP = ["C", "G", "D", "A", "E", "B", "F#", "C#"];
const MAJOR_NAMES_FLAT = ["C", "F", "Bb", "Eb", "Ab", "Db", "Gb", "Cb"];

/** VexFlow-compatible key signature spec, e.g. "G", "Bb", "F#m". */
export function keySpec(key: Key): string {
  const acc = key.tonic.alter === 1 ? "#" : key.tonic.alter === -1 ? "b" : "";
  return `${key.tonic.step}${acc}${key.mode === "minor" ? "m" : ""}`;
}

export function keyLabel(key: Key, lang: "en" | "nl"): string {
  const accEn = key.tonic.alter === 1 ? "♯" : key.tonic.alter === -1 ? "♭" : "";
  if (lang === "en") return `${key.tonic.step}${accEn} ${key.mode}`;
  const sol: Record<Step, string> = { C: "do", D: "re", E: "mi", F: "fa", G: "sol", A: "la", B: "si" };
  const accNl = key.tonic.alter === 1 ? " kruis" : key.tonic.alter === -1 ? " mol" : "";
  return `${sol[key.tonic.step]}${accNl} ${key.mode === "major" ? "groot" : "klein"}`;
}

export function parseKey(s: string): Key {
  const m = /^([A-Ga-g])(#|b)?\s*(m|min|minor|maj|major)?$/.exec(s.trim());
  if (!m) throw new Error(`Invalid key: ${s}`);
  const step = m[1]!.toUpperCase() as Step;
  const alter = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0;
  const minor = m[3] === "m" || m[3] === "min" || m[3] === "minor" || /^[a-g]/.test(m[1]!);
  return { tonic: { step, alter }, mode: minor ? "minor" : "major" };
}

export { MAJOR_NAMES_SHARP, MAJOR_NAMES_FLAT };
