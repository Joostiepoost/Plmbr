import type { Pitch } from "./pitch";
import type { Key } from "./key";
import type { ChordSpec } from "./chord";

/** Rational time in whole notes (1/4 = quarter). Avoids floating-point drift in onsets. */
export interface Fraction {
  n: number;
  d: number;
}

function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}
export function frac(n: number, d = 1): Fraction {
  const g = gcd(n, d) || 1;
  return { n: n / g, d: d / g };
}
export function addFrac(a: Fraction, b: Fraction): Fraction {
  return frac(a.n * b.d + b.n * a.d, a.d * b.d);
}
export function fracToNumber(f: Fraction): number {
  return f.n / f.d;
}
export function compareFrac(a: Fraction, b: Fraction): number {
  return a.n * b.d - b.n * a.d;
}

export const VOICES = ["S", "A", "T", "B"] as const;
export type Voice = (typeof VOICES)[number];
export const UPPER_VOICES: Voice[] = ["S", "A", "T"];

/**
 * One simultaneity of a four-part (chorale-style) texture.
 * This is the "structural" layer the rule engine checks. Elaborated surfaces
 * (ornaments, piano figuration, vocal line) are separate layers linked to slices
 * by onset, so the same checks are never applied blindly to an arpeggio.
 */
export interface Slice {
  onset: Fraction;
  duration: Fraction;
  pitches: Record<Voice, Pitch | null>;
  /** The chord the task asserts (given numeral), if any. */
  chord?: ChordSpec | null;
  /** The student's own Roman-numeral label, when the task asks for analysis. */
  label?: ChordSpec | null;
  /** Metric weight: 2 = downbeat, 1 = secondary strong beat, 0 = weak. Used by rhythm/harmony checks. */
  accent?: number;
  /** Phrase-ending slice (breath mark / fermata in the task). */
  phraseEnd?: boolean;
}

export interface Meter {
  beats: number;
  beatUnit: number;
}

export interface Chorale {
  key: Key;
  meter: Meter;
  slices: Slice[];
}

/** Compute measure number (0-based) and beat accent for an onset in a meter. */
export function metricPosition(onset: Fraction, meter: Meter): { measure: number; beat: number; accent: number } {
  const measureLen = meter.beats / meter.beatUnit;
  const pos = fracToNumber(onset);
  const measure = Math.floor(pos / measureLen + 1e-9);
  const within = pos - measure * measureLen;
  const beat = Math.round((within * meter.beatUnit) * 1000) / 1000;
  let accent = 0;
  if (Math.abs(within) < 1e-9) accent = 2;
  else if (meter.beats === 4 && Math.abs(beat - 2) < 1e-9) accent = 1;
  else if (meter.beats === 2 && meter.beatUnit === 2 && Math.abs(beat - 1) < 1e-9) accent = 0;
  return { measure, beat, accent };
}
