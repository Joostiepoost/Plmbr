import { type Chorale, type Pitch, type Slice, type Voice, VOICES, UPPER_VOICES, midi } from "@plmmr/music-core";
import { checkConnection, makeContext, newCollector } from "./engine";
import { BLOCKING, sliceCandidates, solve } from "./solver";
import { RULES_BY_ID } from "./catalogue";
import { type L10n, type Profile, t } from "./types";

/**
 * Predictive ("look-ahead") feedback for guided mode: does what the student has written so far still allow a
 * completion without rule violations? Nothing here is a rule violation yet; predictions point at notes that make
 * one unavoidable.
 *
 *  0 — off
 *  1 — next chord: every way to complete the two neighbouring chords breaks a rule (errors only)
 *  2 — whole exercise: also when the exercise as a whole can no longer be finished without errors
 *  3 — also warnings: completions exist only with a warning; plus per-note safety for the click targets
 */
export type LookaheadLevel = 0 | 1 | 2 | 3;

export type PredictionKind = "dead-end" | "dead-end-later" | "forced-warning";

export interface Prediction {
  kind: PredictionKind;
  /** The chords where the problem will appear. */
  slices: number[];
  /** The student's notes that cause it (removing any one of them would reopen a clean completion). */
  notes: { slice: number; voice: Voice }[];
  /** Rules that block the completions, most frequent first. */
  ruleIds: string[];
  message: L10n;
}

export interface LookaheadOptions {
  level: LookaheadLevel;
  /** Notes fixed by the exercise; only the other notes can be blamed. */
  given: Record<Voice, boolean[]>;
  /** Search budget for the whole-exercise check (level ≥ 2). */
  nodeLimit?: number;
}

interface WindowStatus {
  ok: boolean;
  /** Rule ids that blocked candidate completions, with counts. */
  blockers: Map<string, number>;
  /** No complete chord fits the written notes of this column (vertical dead end). */
  noChordAt?: number;
}

const filled = (s: Slice) => VOICES.every((v) => !!s.pitches[v]);

/** Can chords i and i+1 be completed (empty voices filled) without a blocking finding? */
function windowStatus(ch: Chorale, profile: Profile, i: number, forbidWarnings: boolean): WindowStatus {
  const blocking = BLOCKING(forbidWarnings);
  const n = ch.slices.length;
  const blockers = new Map<string, number>();
  const candA = sliceCandidates(ch, profile, i, ch.slices.slice(0, i), blocking, ch.slices.slice(i + 1));
  if (!candA.length) return { ok: false, blockers, noChordAt: i };
  if (i + 1 >= n) return { ok: true, blockers };
  const candB = sliceCandidates(ch, profile, i + 1, ch.slices.slice(0, i + 1), blocking, ch.slices.slice(i + 2));
  if (!candB.length) return { ok: false, blockers, noChordAt: i + 1 };
  const tail = i + 2 < n ? [ch.slices[i + 2]!] : [];
  // Smooth voice-leading first: the usual completion is found after a handful of tries.
  const motion = (a: Slice, b: Slice) => UPPER_VOICES.reduce((m, v) => m + Math.abs(midi(a.pitches[v]!) - midi(b.pitches[v]!)), 0);
  const pairs: [Slice, Slice, number][] = [];
  for (const a of candA) for (const b of candB) pairs.push([a.slice, b.slice, a.cost + b.cost + motion(a.slice, b.slice)]);
  pairs.sort((x, y) => x[2] - y[2]);
  for (const [a, b] of pairs) {
    const ctx = makeContext({ ...ch, slices: [a, b, ...tail] }, profile);
    const col = newCollector(profile);
    checkConnection(ctx, 1, col);
    const bad = col.out.filter((d) => blocking.has(d.severity));
    if (!bad.length) return { ok: true, blockers };
    for (const d of new Set(bad.map((x) => x.ruleId))) blockers.set(d, (blockers.get(d) ?? 0) + 1);
  }
  return { ok: false, blockers };
}

function without(ch: Chorale, slice: number, voice: Voice): Chorale {
  return { ...ch, slices: ch.slices.map((s, k) => (k === slice ? { ...s, pitches: { ...s.pitches, [voice]: null } } : s)) };
}

function studentNotes(ch: Chorale, given: Record<Voice, boolean[]>, cols: number[]) {
  const out: { slice: number; voice: Voice }[] = [];
  for (const k of cols) for (const v of VOICES) if (ch.slices[k]?.pitches[v] && !given[v][k]) out.push({ slice: k, voice: v });
  return out;
}

/** The written notes whose removal alone reopens the window; all of them if no single one does. */
function blame(ch: Chorale, profile: Profile, given: Record<Voice, boolean[]>, cols: number[], test: (c: Chorale) => boolean) {
  const cand = studentNotes(ch, given, cols);
  const single = cand.filter((nt) => test(without(ch, nt.slice, nt.voice)));
  return single.length ? single : cand;
}

function ruleNames(ids: string[], lang: "en" | "nl"): string {
  return ids.map((id) => RULES_BY_ID[id]?.name[lang] ?? id).join(", ");
}

function sortedBlockers(b: Map<string, number>): string[] {
  return [...b.entries()].sort((x, y) => y[1] - x[1]).slice(0, 2).map(([id]) => id);
}

export function lookahead(ch: Chorale, profile: Profile, opts: LookaheadOptions): Prediction[] {
  const { level, given } = opts;
  if (level === 0) return [];
  const n = ch.slices.length;
  const out: Prediction[] = [];
  const hasStudent = (cols: number[]) => studentNotes(ch, given, cols).length > 0;
  const windows: number[] = [];
  for (let i = 0; i < Math.max(1, n - 1); i++) {
    const cols = n === 1 ? [0] : [i, i + 1];
    if (cols.every((k) => filled(ch.slices[k]!))) continue; // complete: the ordinary checks report it
    if (!hasStudent(cols)) continue;
    windows.push(i);
  }

  // Level 1+: the next chord cannot be completed without an error.
  const dead = new Set<number>();
  for (const i of windows) {
    const cols = n === 1 ? [0] : [i, i + 1];
    const st = windowStatus(ch, profile, i, false);
    if (st.ok) continue;
    dead.add(i);
    const notes = blame(ch, profile, given, cols, (c) => windowStatus(c, profile, i, false).ok);
    const ids = sortedBlockers(st.blockers);
    const a = i + 1;
    const b = Math.min(i + 2, n);
    const message =
      st.noChordAt !== undefined
        ? t(
            `No complete chord ${st.noChordAt + 1} fits these notes within the ranges and spacing rules.`,
            `Geen volledig akkoord ${st.noChordAt + 1} past bij deze noten binnen de ligging- en afstandsregels.`,
          )
        : t(
            `Every way to complete chords ${a}–${b} breaks a rule${ids.length ? ` (${ruleNames(ids, "en")})` : ""}. Change this note now, before writing the other voices.`,
            `Elke manier om akkoord ${a}–${b} af te werken breekt een regel${ids.length ? ` (${ruleNames(ids, "nl")})` : ""}. Verander deze noot nu, vóór je de andere stemmen schrijft.`,
          );
    out.push({ kind: "dead-end", slices: cols, notes, ruleIds: ids, message });
  }

  // Level 2+: the exercise as a whole can no longer be finished without errors.
  if (level >= 2 && !dead.size && ch.slices.some((s) => !filled(s)) && hasStudent([...Array(n).keys()])) {
    const limit = opts.nodeLimit ?? 40_000;
    const whole = solve(ch, profile, { forbidWarnings: false, nodeLimit: limit });
    if (!whole.solutions.length && whole.exhausted) {
      // First chord where a prefix stops being completable.
      let k = 1;
      for (; k < n; k++) {
        const pre = solve({ ...ch, slices: ch.slices.slice(0, k + 1) }, profile, { forbidWarnings: false, nodeLimit: limit });
        if (!pre.solutions.length) break;
      }
      k = Math.min(k, n - 1);
      const cols = [Math.max(0, k - 1), k];
      const prefixOk = (c: Chorale) => solve({ ...c, slices: c.slices.slice(0, k + 1) }, profile, { forbidWarnings: false, nodeLimit: limit }).solutions.length > 0;
      const notes = blame(ch, profile, given, [...Array(k + 1).keys()], prefixOk);
      out.push({
        kind: "dead-end-later",
        slices: cols,
        notes,
        ruleIds: [],
        message: t(
          `The next chord still works, but from here the exercise cannot be finished without an error: it breaks at chords ${cols[0]! + 1}–${cols[1]! + 1}.`,
          `Het volgende akkoord lukt nog, maar vanaf hier kan de oefening niet foutloos af: het loopt mis bij akkoord ${cols[0]! + 1}–${cols[1]! + 1}.`,
        ),
      });
    }
  }

  // Level 3: completions exist, but only with a warning.
  if (level >= 3) {
    for (const i of windows) {
      if (dead.has(i)) continue;
      const cols = n === 1 ? [0] : [i, i + 1];
      const st = windowStatus(ch, profile, i, true);
      if (st.ok) continue;
      const ids = sortedBlockers(st.blockers);
      const notes = blame(ch, profile, given, cols, (c) => windowStatus(c, profile, i, true).ok);
      out.push({
        kind: "forced-warning",
        slices: cols,
        notes,
        ruleIds: ids,
        message: t(
          `Chords ${i + 1}–${Math.min(i + 2, n)} can still be completed, but only with a weaker connection${ids.length ? ` (${ruleNames(ids, "en")})` : ""}.`,
          `Akkoord ${i + 1}–${Math.min(i + 2, n)} kan nog af, maar enkel met een zwakkere verbinding${ids.length ? ` (${ruleNames(ids, "nl")})` : ""}.`,
        ),
      });
    }
  }
  return out;
}

export type ChoiceSafety = "safe" | "warning" | "dead-end";

/**
 * Level 3 helper for note entry: for each candidate note of voice v in chord i, would writing it keep the
 * neighbouring chords completable? "warning" = only with a warning, "dead-end" = only with an error.
 */
export function choiceSafety(ch: Chorale, profile: Profile, i: number, v: Voice, options: Pitch[]): ChoiceSafety[] {
  const n = ch.slices.length;
  const wins = n === 1 ? [0] : [i - 1, i].filter((w) => w >= 0 && w < n - 1);
  return options.map((p) => {
    const c: Chorale = { ...ch, slices: ch.slices.map((s, k) => (k === i ? { ...s, pitches: { ...s.pitches, [v]: p } } : s)) };
    if (wins.some((w) => !windowStatus(c, profile, w, false).ok)) return "dead-end";
    if (wins.some((w) => !windowStatus(c, profile, w, true).ok)) return "warning";
    return "safe";
  });
}
