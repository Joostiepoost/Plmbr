import { type Pitch, diatonicIndex, midi } from "./pitch";

export type Quality = "dd" | "d" | "m" | "M" | "P" | "A" | "AA";

export interface Interval {
  /** Generic size, 1-based and possibly compound: 1 = unison, 5 = fifth, 8 = octave, 12 = compound fifth. */
  number: number;
  /** Semitone distance (always >= 0 for the absolute interval). */
  semitones: number;
  quality: Quality;
  /** +1 ascending, -1 descending, 0 unison/repeated. */
  direction: 1 | -1 | 0;
}

/** Semitones of the major/perfect form of each simple interval (index = number-1). */
const BASE_SEMITONES = [0, 2, 4, 5, 7, 9, 11];
const PERFECT_CLASS = new Set([1, 4, 5]);

/** Interval from `a` to `b` (direction from a to b). Quality is computed on the absolute distance. */
export function interval(a: Pitch, b: Pitch): Interval {
  const dDia = diatonicIndex(b) - diatonicIndex(a);
  const dSemi = midi(b) - midi(a);
  const direction: 1 | -1 | 0 = dDia > 0 ? 1 : dDia < 0 ? -1 : dSemi > 0 ? 1 : dSemi < 0 ? -1 : 0;
  const absDia = Math.abs(dDia);
  const absSemi = direction === -1 ? -dSemi : dSemi;
  const simple = absDia % 7; // 0..6
  const octaves = Math.floor(absDia / 7);
  const expected = BASE_SEMITONES[simple]! + 12 * octaves;
  const diff = absSemi - expected;
  const isPerfect = PERFECT_CLASS.has(simple + 1);
  let quality: Quality;
  if (isPerfect) {
    quality = diff === 0 ? "P" : diff === 1 ? "A" : diff === -1 ? "d" : diff >= 2 ? "AA" : "dd";
  } else {
    quality = diff === 0 ? "M" : diff === -1 ? "m" : diff === 1 ? "A" : diff === -2 ? "d" : diff >= 2 ? "AA" : "dd";
  }
  return { number: absDia + 1, semitones: Math.abs(dSemi), quality, direction };
}

/** Simple (within-octave) generic number 1–7, with octave/unison reduced to 1. */
export function simpleNumber(i: Interval): number {
  return ((i.number - 1) % 7) + 1;
}

/** True for perfect unisons, octaves and compound octaves. */
export function isPerfectOctaveOrUnison(i: Interval): boolean {
  return simpleNumber(i) === 1 && i.quality === "P";
}

/** True for perfect fifths and compound perfect fifths (not diminished/augmented). */
export function isPerfectFifth(i: Interval): boolean {
  return simpleNumber(i) === 5 && i.quality === "P";
}

export function isStep(i: Interval): boolean {
  return i.number === 2;
}

export function intervalName(i: Interval): string {
  return `${i.quality}${i.number}`;
}

const QUALITY_WORDS: Record<Quality, { en: string; nl: string }> = {
  dd: { en: "doubly diminished", nl: "dubbel verminderde" },
  d: { en: "diminished", nl: "verminderde" },
  m: { en: "minor", nl: "kleine" },
  M: { en: "major", nl: "grote" },
  P: { en: "perfect", nl: "reine" },
  A: { en: "augmented", nl: "overmatige" },
  AA: { en: "doubly augmented", nl: "dubbel overmatige" },
};
const NUMBER_WORDS: Record<number, { en: string; nl: string }> = {
  1: { en: "unison", nl: "prime" },
  2: { en: "second", nl: "secunde" },
  3: { en: "third", nl: "terts" },
  4: { en: "fourth", nl: "kwart" },
  5: { en: "fifth", nl: "kwint" },
  6: { en: "sixth", nl: "sext" },
  7: { en: "seventh", nl: "septiem" },
  8: { en: "octave", nl: "octaaf" },
};

export function describeInterval(i: Interval, lang: "en" | "nl"): string {
  const n = i.number <= 8 ? NUMBER_WORDS[i.number]! : { en: `${i.number}th`, nl: `${i.number}e` };
  return `${QUALITY_WORDS[i.quality][lang]} ${n[lang]}`;
}
