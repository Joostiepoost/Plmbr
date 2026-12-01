import {
  type ChordSpec,
  type Chorale,
  type Pitch,
  type Slice,
  type Voice,
  VOICES,
  UPPER_VOICES,
  STEPS,
  chordMembers,
  midi,
  roleOf,
  samePitchClass,
  bassRole,
} from "@plmbr/music-core";
import { checkConnection, checkVertical, makeContext, newCollector, analyzeSlice } from "./engine";
import type { AnalysisContext, Profile, Severity } from "./types";

export interface SolveOptions {
  maxSolutions?: number;
  /** Abort after this many search nodes (keeps the UI responsive). */
  nodeLimit?: number;
  /** Treat warnings as forbidden too (search for "clean" textbook solutions). */
  forbidWarnings?: boolean;
}

export interface SolveResult {
  solutions: Chorale[];
  exhausted: boolean;
  nodes: number;
}

function pitchesInRange(pcs: { step: string; alter: number }[], low: Pitch, high: Pitch): Pitch[] {
  const out: Pitch[] = [];
  for (let oct = low.octave - 1; oct <= high.octave + 1; oct++) {
    for (const pc of pcs) {
      const p = { step: pc.step as (typeof STEPS)[number], alter: pc.alter, octave: oct };
      if (midi(p) >= midi(low) && midi(p) <= midi(high)) out.push(p);
    }
  }
  return out;
}

function vocabChords(profile: Profile): ChordSpec[] {
  const out: ChordSpec[] = [];
  for (const degree of profile.vocab.degrees) for (const inversion of profile.vocab.inversions) out.push({ degree, inversion, seventh: false });
  return out;
}

export const BLOCKING = (forbidWarnings: boolean): Set<Severity> => new Set(forbidWarnings ? ["error", "warning"] : ["error"]);

/**
 * Enumerate complete voicings for one slice that pass all vertical checks.
 * `suffix` (the slices after i) only matters for checks that depend on the position in the piece (final chord).
 */
export function sliceCandidates(
  base: Chorale,
  profile: Profile,
  i: number,
  prefix: Slice[],
  blocking: Set<Severity>,
  suffix: Slice[] = [],
): { slice: Slice; cost: number }[] {
  const given = base.slices[i]!;
  const key = base.key;
  const chords = given.chord ? [given.chord] : vocabChords(profile);
  const out: { slice: Slice; cost: number }[] = [];
  for (const chord of chords) {
    const members = chordMembers(key, chord);
    // Given notes must belong to the chord.
    if (VOICES.some((v) => given.pitches[v] && !roleOf(members, given.pitches[v]!))) continue;
    const bassPc = members.find((m) => m.role === bassRole(chord))!.pc;
    if (given.pitches.B && !samePitchClass(given.pitches.B, bassPc)) continue;
    const opts: Record<Voice, Pitch[]> = { S: [], A: [], T: [], B: [] };
    for (const v of VOICES) {
      const fixed = given.pitches[v];
      if (fixed) opts[v] = [fixed];
      else {
        const r = profile.ranges[v];
        opts[v] = pitchesInRange(v === "B" ? [bassPc] : members.map((m) => m.pc), r.low, r.high);
      }
    }
    for (const b of opts.B)
      for (const t of opts.T) {
        if (midi(t) < midi(b)) continue;
        for (const a of opts.A) {
          if (midi(a) < midi(t) || midi(a) - midi(t) > 12) continue;
          for (const s of opts.S) {
            if (midi(s) < midi(a) || midi(s) - midi(a) > 12) continue;
            const slice: Slice = { ...given, chord: given.chord ?? chord, pitches: { S: s, A: a, T: t, B: b } };
            const chorale: Chorale = { ...base, slices: [...prefix, slice, ...suffix] };
            const ctx: AnalysisContext = makeContext(chorale, profile);
            const col = newCollector(profile);
            checkVertical(ctx, i, col);
            if (col.out.some((d) => blocking.has(d.severity))) continue;
            const softCost = col.out.filter((d) => d.severity === "warning").length * 8 + col.out.filter((d) => d.severity === "suggestion").length * 2;
            out.push({ slice, cost: softCost });
          }
        }
      }
  }
  return out;
}

/**
 * Depth-first search for realizations of a chorale task (given voices fixed, other voices free).
 * Used to verify that every authored exercise is solvable and to offer "show a possible solution".
 * Absence of a solution within the node limit is NOT proof of impossibility (see `exhausted`).
 */
export function solve(task: Chorale, profile: Profile, opts: SolveOptions = {}): SolveResult {
  if (opts.forbidWarnings === undefined) {
    // Prefer clean textbook realizations; fall back to solutions that only avoid errors.
    const clean = solve(task, profile, { ...opts, forbidWarnings: true, nodeLimit: Math.floor((opts.nodeLimit ?? 200_000) / 2) });
    if (clean.solutions.length) return clean;
    const loose = solve(task, profile, { ...opts, forbidWarnings: false });
    return { ...loose, nodes: loose.nodes + clean.nodes };
  }
  const maxSolutions = opts.maxSolutions ?? 1;
  const nodeLimit = opts.nodeLimit ?? 200_000;
  const blocking = BLOCKING(!!opts.forbidWarnings);
  const solutions: Chorale[] = [];
  let nodes = 0;
  let aborted = false;
  const n = task.slices.length;

  const rec = (prefix: Slice[]): void => {
    if (solutions.length >= maxSolutions || aborted) return;
    const i = prefix.length;
    if (i === n) {
      solutions.push({ ...task, slices: prefix.map((s) => ({ ...s, pitches: { ...s.pitches } })) });
      return;
    }
    const cands = sliceCandidates(task, profile, i, prefix, blocking);
    const prev = prefix[i - 1];
    const scored = cands.map((c) => {
      let motion = 0;
      if (prev) for (const v of UPPER_VOICES) motion += Math.abs(midi(c.slice.pitches[v]!) - midi(prev.pitches[v]!));
      return { ...c, total: c.cost + motion };
    });
    scored.sort((a, b) => a.total - b.total);
    for (const cand of scored) {
      if (++nodes > nodeLimit) {
        aborted = true;
        return;
      }
      const next = [...prefix, cand.slice];
      if (i > 0) {
        const ctx = makeContext({ ...task, slices: next }, profile);
        // keep chords consistent with analysis of the prefix
        ctx.analysis[i] = analyzeSlice(task.key, profile, cand.slice);
        const col = newCollector(profile);
        checkConnection(ctx, i, col);
        if (col.out.some((d) => blocking.has(d.severity))) continue;
      }
      rec(next);
      if (solutions.length >= maxSolutions || aborted) return;
    }
  };
  rec([]);
  return { solutions, exhausted: !aborted, nodes };
}
