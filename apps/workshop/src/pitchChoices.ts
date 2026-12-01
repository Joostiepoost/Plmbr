import { type Key, type Pitch, type PitchClass, type Voice, STEPS, midi, signatureAlter, degreePitchClass } from "@plmmr/music-core";
import type { Profile } from "@plmmr/rules";

/** All octaves of the given pitch classes in and slightly around a voice's range, high to low. */
export function pitchesOf(pcs: PitchClass[], profile: Profile, v: Voice): Pitch[] {
  const { low, high } = profile.ranges[v];
  const lo = midi(low) - 4;
  const hi = midi(high) + 4;
  const out: Pitch[] = [];
  for (let oct = 1; oct <= 6; oct++)
    for (const pc of pcs) {
      const p = { ...pc, octave: oct };
      if (midi(p) >= lo && midi(p) <= hi) out.push(p);
    }
  return out.sort((a, b) => midi(b) - midi(a));
}

/** Diatonic choices for a voice (plus raised 6/7 in minor) in and slightly around its range, high to low. */
export function pitchOptions(key: Key, profile: Profile, v: Voice): Pitch[] {
  const { low, high } = profile.ranges[v];
  const lo = midi(low) - 4;
  const hi = midi(high) + 4;
  const out: Pitch[] = [];
  for (let oct = 1; oct <= 6; oct++) {
    for (const step of STEPS) {
      const base: Pitch = { step, alter: signatureAlter(key, step), octave: oct };
      const cands = [base];
      if (key.mode === "minor") {
        const lt = degreePitchClass(key, 7);
        const r6 = degreePitchClass(key, 6, { raised6: true });
        if (lt.step === step) cands.push({ ...lt, octave: oct });
        if (r6.step === step) cands.push({ ...r6, octave: oct });
      }
      for (const c of cands) if (midi(c) >= lo && midi(c) <= hi) out.push(c);
    }
  }
  return out.sort((a, b) => midi(b) - midi(a));
}

/** The choices for one voice in one column: chord tones when known, otherwise the scale. */
export function choicesFor(key: Key, profile: Profile, v: Voice, chordTones: PitchClass[] | undefined): Pitch[] {
  return chordTones && chordTones.length ? pitchesOf(chordTones, profile, v) : pitchOptions(key, profile, v);
}

/** Next choice above (dir = 1) or below (dir = -1) the current pitch; from the middle of the range if empty. */
export function stepChoice(choices: Pitch[], current: Pitch | null, dir: 1 | -1, profile: Profile, v: Voice): Pitch | null {
  if (!choices.length) return null;
  const asc = [...choices].sort((a, b) => midi(a) - midi(b));
  if (!current) {
    const mid = (midi(profile.ranges[v].low) + midi(profile.ranges[v].high)) / 2;
    return asc.reduce((best, p) => (Math.abs(midi(p) - mid) < Math.abs(midi(best) - mid) ? p : best), asc[0]!);
  }
  const m = midi(current);
  if (dir === 1) return asc.find((p) => midi(p) > m) ?? asc[asc.length - 1]!;
  return [...asc].reverse().find((p) => midi(p) < m) ?? asc[0]!;
}
