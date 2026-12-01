import {
  type Chorale,
  type Fraction,
  type Pitch,
  type Slice,
  type Voice,
  VOICES,
  addFrac,
  frac,
  metricPosition,
  parseKey,
  parseNumeral,
  parsePitch,
} from "@plmmr/music-core";
import type { Exercise } from "./exercises";

export const DURATIONS: Record<string, Fraction> = {
  w: frac(1),
  "h.": frac(3, 4),
  h: frac(1, 2),
  "q.": frac(3, 8),
  q: frac(1, 4),
  e: frac(1, 8),
};

export type Realization = Record<Voice, (Pitch | null)[]>;

export function emptyRealization(ex: Exercise): Realization {
  return { S: ex.events.map(() => null), A: ex.events.map(() => null), T: ex.events.map(() => null), B: ex.events.map(() => null) };
}

export function givenMask(ex: Exercise): Record<Voice, boolean[]> {
  const m = {} as Record<Voice, boolean[]>;
  for (const v of VOICES) m[v] = ex.events.map((e) => !!e[v]);
  return m;
}

/** Merge the task's given notes with the student's realization into a checkable chorale. */
export function toChorale(ex: Exercise, real?: Realization, labels?: (string | null)[]): Chorale {
  const key = parseKey(ex.key);
  const meter = { beats: ex.meter[0], beatUnit: ex.meter[1] };
  let onset = frac(0);
  const slices: Slice[] = ex.events.map((e, i) => {
    const duration = DURATIONS[e.d];
    if (!duration) throw new Error(`Unknown duration ${e.d} in ${ex.id}`);
    const pitches = {} as Record<Voice, Pitch | null>;
    for (const v of VOICES) pitches[v] = e[v] ? parsePitch(e[v]!) : (real?.[v][i] ?? null);
    const slice: Slice = {
      onset,
      duration,
      pitches,
      chord: e.n ? parseNumeral(e.n) : null,
      accent: metricPosition(onset, meter).accent,
      phraseEnd: !!e.breath,
    };
    const lab = labels?.[i];
    if (ex.labelNumerals && lab) {
      try {
        slice.label = parseNumeral(lab);
      } catch {
        slice.label = null;
      }
    }
    onset = addFrac(onset, duration);
    return slice;
  });
  return { key, meter, slices };
}

/** The task alone (given notes only) — input for the solver. */
export function toTask(ex: Exercise): Chorale {
  return toChorale(ex);
}
