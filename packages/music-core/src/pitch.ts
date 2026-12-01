/**
 * Spelled pitch model.
 *
 * Pitches keep their enharmonic spelling (step + alter) and octave; MIDI numbers are
 * derived, never stored. This is essential for harmony teaching: G♯ and A♭ are
 * different notes with different functions (leading tone vs. lowered sixth).
 * Octave numbers follow scientific pitch notation: C4 = middle C.
 */

export const STEPS = ["C", "D", "E", "F", "G", "A", "B"] as const;
export type Step = (typeof STEPS)[number];

/** Semitone offset of each natural step above C. */
const STEP_SEMITONES: Record<Step, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export interface PitchClass {
  step: Step;
  /** -2 = double flat, -1 = flat, 0 = natural, 1 = sharp, 2 = double sharp */
  alter: number;
}

export interface Pitch extends PitchClass {
  octave: number;
}

export function stepIndex(step: Step): number {
  return STEPS.indexOf(step);
}

/** Diatonic position counted in steps from C0 (C4 = 28). */
export function diatonicIndex(p: Pitch): number {
  return p.octave * 7 + stepIndex(p.step);
}

/** MIDI note number (C4 = 60). */
export function midi(p: Pitch): number {
  return 12 * (p.octave + 1) + STEP_SEMITONES[p.step] + p.alter;
}

/** Pitch-class integer 0–11 (enharmonic, used only for sound-related comparisons). */
export function chroma(pc: PitchClass): number {
  return (((STEP_SEMITONES[pc.step] + pc.alter) % 12) + 12) % 12;
}

export function samePitchClass(a: PitchClass, b: PitchClass): boolean {
  return a.step === b.step && a.alter === b.alter;
}

export function samePitch(a: Pitch, b: Pitch): boolean {
  return samePitchClass(a, b) && a.octave === b.octave;
}

const ACCIDENTAL_TEXT: Record<number, string> = { [-2]: "bb", [-1]: "b", 0: "", 1: "#", 2: "##" };
const ACCIDENTAL_SYMBOL: Record<number, string> = { [-2]: "𝄫", [-1]: "♭", 0: "", 1: "♯", 2: "𝄪" };

/** ASCII name, e.g. "F#4", "Bb3". */
export function pitchToString(p: Pitch): string {
  return `${p.step}${ACCIDENTAL_TEXT[p.alter] ?? ""}${p.octave}`;
}

/** Display name with proper accidentals, e.g. "F♯4". */
export function pitchLabel(p: Pitch): string {
  return `${p.step}${ACCIDENTAL_SYMBOL[p.alter] ?? ""}${p.octave}`;
}

export function pitchClassLabel(pc: PitchClass): string {
  return `${pc.step}${ACCIDENTAL_SYMBOL[pc.alter] ?? ""}`;
}

/** Dutch/solfège note names as used in Flemish harmony textbooks (do, re, mi …). */
const SOLFEGE: Record<Step, string> = { C: "do", D: "re", E: "mi", F: "fa", G: "sol", A: "la", B: "si" };
export function solfegeLabel(pc: PitchClass): string {
  const acc = pc.alter === 0 ? "" : pc.alter > 0 ? "#".repeat(pc.alter) : "b".repeat(-pc.alter);
  return `${SOLFEGE[pc.step]}${acc}`;
}

/** Parse "C4", "F#3", "Bb2", "Ebb5", "C##4". Throws on invalid input. */
export function parsePitch(s: string): Pitch {
  const m = /^([A-Ga-g])(##|#|bb|b|x)?(-?\d)$/.exec(s.trim());
  if (!m) throw new Error(`Invalid pitch: ${s}`);
  const step = m[1]!.toUpperCase() as Step;
  const accText = m[2] ?? "";
  const alter = accText === "#" ? 1 : accText === "##" || accText === "x" ? 2 : accText === "b" ? -1 : accText === "bb" ? -2 : 0;
  return { step, alter, octave: Number(m[3]) };
}

export const P = parsePitch;

/** Move a pitch by a number of diatonic steps, keeping the letter-based alter supplied by `alterFor`. */
export function transposeDiatonic(p: Pitch, steps: number, alterFor: (step: Step) => number): Pitch {
  const di = diatonicIndex(p) + steps;
  const octave = Math.floor(di / 7);
  const step = STEPS[((di % 7) + 7) % 7]!;
  return { step, alter: alterFor(step), octave };
}

export function comparePitch(a: Pitch, b: Pitch): number {
  return midi(a) - midi(b) || diatonicIndex(a) - diatonicIndex(b);
}
