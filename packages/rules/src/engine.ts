import {
  type ChordSpec,
  type Chorale,
  type Key,
  type Pitch,
  type Slice,
  type Voice,
  VOICES,
  UPPER_VOICES,
  chordMembers,
  degreePitchClass,
  identifyChord,
  interval,
  isPerfectFifth,
  isPerfectOctaveOrUnison,
  midi,
  numeralLabel,
  pitchLabel,
  roleOf,
  samePitch,
  samePitchClass,
  sameChord,
  simpleNumber,
  describeInterval,
} from "@plmmr/music-core";
import { RULES_BY_ID } from "./catalogue";
import {
  type AnalysisContext,
  type CheckResult,
  type Diagnostic,
  type L10n,
  type Profile,
  type Severity,
  type SliceAnalysis,
  SEVERITY_ORDER,
  t,
} from "./types";

const VOICE_NAMES: Record<Voice, L10n> = {
  S: t("soprano", "sopraan"),
  A: t("alto", "alt"),
  T: t("tenor", "tenor"),
  B: t("bass", "bas"),
};
const vn = (v: Voice): L10n => VOICE_NAMES[v];
const pair = (a: Voice, b: Voice): L10n => t(`${vn(a).en}–${vn(b).en}`, `${vn(a).nl}–${vn(b).nl}`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------------------------------------
// Analysis

function presentPitches(slice: Slice): Pitch[] {
  return VOICES.map((v) => slice.pitches[v]).filter((p): p is Pitch => !!p);
}

function inVocab(profile: Profile, spec: ChordSpec): boolean {
  return (
    profile.vocab.degrees.includes(spec.degree) &&
    profile.vocab.inversions.includes(spec.inversion) &&
    (profile.vocab.sevenths || !spec.seventh) &&
    (profile.vocab.applied || !spec.applied)
  );
}

export function analyzeSlice(key: Key, profile: Profile, slice: Slice): SliceAnalysis {
  const pitches = presentPitches(slice);
  let candidates: ChordSpec[];
  if (slice.chord) {
    candidates = [slice.chord];
  } else if (pitches.length === 0) {
    candidates = [];
  } else {
    const all = identifyChord(key, pitches, profile.vocab.sevenths);
    const allowed = all.filter((c) => inVocab(profile, c));
    candidates = allowed.length ? allowed : all;
    // With an incomplete chord, the bass of a root-position-only profile pins the root.
    if (candidates.length > 1 && slice.pitches.B && profile.vocab.inversions.length === 1) {
      const pinned = candidates.filter((c) => c.inversion === 0);
      if (pinned.length) candidates = pinned;
    }
  }
  const chord = candidates.length === 1 ? candidates[0]! : null;
  const roles: SliceAnalysis["roles"] = {};
  if (chord) {
    const members = chordMembers(key, chord);
    for (const v of VOICES) {
      const p = slice.pitches[v];
      roles[v] = p ? roleOf(members, p) : null;
    }
  }
  return { chord, candidates, roles, complete: VOICES.every((v) => !!slice.pitches[v]) };
}

/**
 * Chords a slice can still be, given the task's numeral, the student's label and the notes present.
 * `ignore` leaves one voice out, so a cell's own note never locks its menu. Returns [] when the notes
 * present fit no chord of the profile (callers then fall back to an unrestricted menu).
 */
export function candidateChords(key: Key, profile: Profile, slice: Slice, ignore?: Voice): ChordSpec[] {
  if (slice.chord) return [slice.chord];
  const present = VOICES.filter((v) => v !== ignore && slice.pitches[v]);
  const out: ChordSpec[] = [];
  for (const degree of profile.vocab.degrees)
    for (const inversion of profile.vocab.inversions) {
      const spec: ChordSpec = { degree, inversion, seventh: false };
      const members = chordMembers(key, spec);
      if (!present.every((v) => roleOf(members, slice.pitches[v]!) !== null)) continue;
      if (present.includes("B")) {
        const role = roleOf(members, slice.pitches.B!);
        if (role !== (["root", "third", "fifth", "seventh"] as const)[inversion]) continue;
      }
      out.push(spec);
    }
  if (slice.label) {
    const lab = out.filter((c) => sameChord(c, slice.label!) && c.inversion === slice.label!.inversion);
    if (lab.length) return lab;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Helpers

class Collector {
  out: Diagnostic[] = [];
  constructor(private profile: Profile) {}
  add(ruleId: string, severity: Severity, slices: number[], voices: Voice[], message: L10n, hint?: L10n) {
    const o = this.profile.overrides[ruleId];
    if (o === "off") return;
    if (!RULES_BY_ID[ruleId]) throw new Error(`Unknown rule ${ruleId}`);
    this.out.push({ ruleId, severity: o ?? severity, slices, voices, message, ...(hint ? { hint } : {}) });
  }
}

function leadingTone(key: Key) {
  return degreePitchClass(key, 7);
}

function isDominant(c: ChordSpec | null): boolean {
  return !!c && !c.applied && (c.degree === 5 || c.degree === 7);
}

function motionDir(a: Pitch | null, b: Pitch | null): number {
  if (!a || !b) return 0;
  return Math.sign(midi(b) - midi(a));
}

function rootRelation(a: ChordSpec, b: ChordSpec): "same" | "second" | "third" | "fifth" {
  const d = (((b.degree - a.degree) % 7) + 7) % 7;
  if (d === 0) return "same";
  if (d === 1 || d === 6) return "second";
  if (d === 2 || d === 5) return "third";
  return "fifth";
}

function doubledThird(an: SliceAnalysis): boolean {
  return VOICES.filter((v) => an.roles[v] === "third").length >= 2;
}

// ---------------------------------------------------------------------------------------------
// Vertical checks (one slice)

export function checkVertical(ctx: AnalysisContext, i: number, c: Collector): void {
  const { key, profile } = ctx;
  const slice = ctx.chorale.slices[i]!;
  const an = ctx.analysis[i]!;
  const isLast = i === ctx.chorale.slices.length - 1;
  const p = slice.pitches;

  const missing = VOICES.filter((v) => !p[v]);
  if (missing.length) {
    c.add(
      "task.complete",
      "error",
      [i],
      missing,
      t(`Chord ${i + 1}: ${missing.map((v) => vn(v).en).join(", ")} still empty.`, `Akkoord ${i + 1}: ${missing.map((v) => vn(v).nl).join(", ")} nog leeg.`),
    );
  }

  // Ranges
  for (const v of VOICES) {
    const pitch = p[v];
    if (!pitch) continue;
    const { low, high } = profile.ranges[v];
    const below = midi(low) - midi(pitch);
    const above = midi(pitch) - midi(high);
    const excess = Math.max(below, above);
    if (excess > 0) {
      const sev: Severity = excess <= profile.rangeTolerance ? "warning" : "error";
      c.add(
        "voice.range",
        sev,
        [i],
        [v],
        t(
          `${cap(vn(v).en)} ${pitchLabel(pitch)} lies outside its range (${pitchLabel(low)}–${pitchLabel(high)}).`,
          `${cap(vn(v).nl)} ${pitchLabel(pitch)} ligt buiten de omvang (${pitchLabel(low)}–${pitchLabel(high)}).`,
        ),
      );
    }
  }

  // Crossing and spacing
  const order: Voice[] = ["S", "A", "T", "B"];
  for (let k = 0; k < 3; k++) {
    const hi = order[k]!;
    const lo = order[k + 1]!;
    const a = p[hi];
    const b = p[lo];
    if (!a || !b) continue;
    if (midi(a) < midi(b)) {
      c.add(
        "voice.crossing",
        "error",
        [i],
        [hi, lo],
        t(`${cap(vn(hi).en)} is below the ${vn(lo).en}.`, `${cap(vn(hi).nl)} ligt onder de ${vn(lo).nl}.`),
        t("Swap the two notes or choose another chord tone.", "Wissel de twee noten of kies een andere akkoordnoot."),
      );
    }
    if (lo !== "B" && midi(a) - midi(b) > 12) {
      c.add(
        "voice.spacing",
        "error",
        [i],
        [hi, lo],
        t(`More than an octave between ${pair(hi, lo).en}.`, `Meer dan een octaaf tussen ${pair(hi, lo).nl}.`),
        t("Bring the inner voice closer to its upper neighbour.", "Breng de binnenstem dichter bij de bovenste buur."),
      );
    }
  }

  if (!an.chord) {
    const pitches = presentPitches(slice);
    if (pitches.length >= 3 && an.candidates.length === 0) {
      c.add(
        "chord.membership",
        "error",
        [i],
        VOICES.filter((v) => !!p[v]),
        t(`Chord ${i + 1} is not a diatonic triad in this key.`, `Akkoord ${i + 1} is geen drieklank uit deze toonaard.`),
        t("Check which notes belong to the chord on the bass note.", "Kijk welke noten tot het akkoord op de basnoot behoren."),
      );
    }
    return;
  }

  const chord = an.chord;
  const members = chordMembers(key, chord);

  // Vocabulary
  if (!inVocab(profile, chord)) {
    c.add(
      "vocab.profile",
      "error",
      [i],
      [],
      t(`${numeralLabel(chord)} is not part of this task's vocabulary.`, `${numeralLabel(chord)} hoort niet bij de woordenschat van deze opgave.`),
    );
  }

  // Membership
  for (const v of VOICES) {
    const pitch = p[v];
    if (!pitch || an.roles[v]) continue;
    const lt = leadingTone(key);
    if (key.mode === "minor" && isDominant(chord) && pitch.step === lt.step && pitch.alter < lt.alter) {
      c.add(
        "chord.minor-leading-tone",
        "error",
        [i],
        [v],
        t(
          `${cap(vn(v).en)}: in minor, ${numeralLabel(chord)} uses the raised leading tone ${pitchLabel({ ...lt, octave: pitch.octave }).slice(0, -1)}.`,
          `${cap(vn(v).nl)}: in mineur gebruikt ${numeralLabel(chord)} de verhoogde leidtoon ${pitchLabel({ ...lt, octave: pitch.octave }).slice(0, -1)}.`,
        ),
      );
    } else {
      c.add(
        "chord.membership",
        "error",
        [i],
        [v],
        t(`${cap(vn(v).en)} ${pitchLabel(pitch)} is not in ${numeralLabel(chord)}.`, `${cap(vn(v).nl)} ${pitchLabel(pitch)} hoort niet bij ${numeralLabel(chord)}.`),
      );
    }
  }

  // Student's numeral label
  if (slice.label !== undefined && slice.label !== null && !sameChord(slice.label, chord)) {
    c.add(
      "analysis.numeral",
      "error",
      [i],
      [],
      t(`Label ${numeralLabel(slice.label)} does not match the chord written (${numeralLabel(chord)}).`, `Cijfer ${numeralLabel(slice.label)} klopt niet met het geschreven akkoord (${numeralLabel(chord)}).`),
    );
  }

  // Bass must carry the inversion's chord member
  if (p.B && an.roles.B && chord.inversion === 0 && an.roles.B !== "root" && slice.chord) {
    c.add(
      "chord.membership",
      "error",
      [i],
      ["B"],
      t(`The bass of ${numeralLabel(chord)} must be the root.`, `De bas van ${numeralLabel(chord)} moet de grondnoot zijn.`),
    );
  }

  if (!an.complete || VOICES.some((v) => !an.roles[v])) return;

  // Completeness and doubling
  const count = { root: 0, third: 0, fifth: 0, seventh: 0 };
  for (const v of VOICES) count[an.roles[v]!]++;
  const prevAn = i > 0 ? ctx.analysis[i - 1] : undefined;
  const afterV = !!prevAn?.chord && isDominant(prevAn.chord) && prevAn.chord.degree === 5;

  if (count.third === 0) {
    c.add("chord.complete", "error", [i], [], t(`Chord ${i + 1} has no third.`, `Akkoord ${i + 1} heeft geen terts.`));
  } else if (count.fifth === 0 && !chord.seventh) {
    if (isLast && count.root === 3) {
      c.add(
        "chord.complete",
        profile.connections === "strict" ? "warning" : "alternative",
        [i],
        [],
        t("Final chord without fifth (tripled root): allowed for a melodic close.", "Slotakkoord zonder kwint (verdrievoudigde grondnoot): toegelaten voor een melodisch slot."),
      );
    } else {
      c.add("chord.complete", "warning", [i], [], t(`Chord ${i + 1} has no fifth.`, `Akkoord ${i + 1} heeft geen kwint.`));
    }
  }

  // Leading tone doubled (only meaningful in dominant-function chords)
  const lt = leadingTone(key);
  const ltVoices = VOICES.filter((v) => samePitchClass(p[v]!, lt));
  if (ltVoices.length >= 2 && isDominant(chord)) {
    c.add(
      "chord.leading-tone-doubled",
      "error",
      [i],
      ltVoices,
      t("The leading tone is doubled.", "De leidtoon is verdubbeld."),
      t("Double a tonal note (usually the root) instead.", "Verdubbel liever een tonale noot (meestal de grondnoot)."),
    );
  } else if (!chord.seventh) {
    if (chord.inversion === 0) {
      if (count.third >= 2) {
        if (chord.degree === 6 && afterV) {
          // Required by V–VI; explained so the student sees why it is correct.
          c.add(
            "chord.doubling",
            "alternative",
            [i],
            VOICES.filter((v) => an.roles[v] === "third"),
            t("VI after V with doubled third (= tonic): correct.", "VI na V met verdubbelde terts (= tonica): correct."),
          );
        } else if (count.root < 2) {
          c.add(
            "chord.doubling",
            "warning",
            [i],
            VOICES.filter((v) => an.roles[v] === "third"),
            t(`${numeralLabel(chord)} in root position: double the root, not the third.`, `${numeralLabel(chord)} in grondligging: verdubbel de grondnoot, niet de terts.`),
          );
        }
      } else if (count.fifth >= 2) {
        c.add(
          "chord.doubling",
          "warning",
          [i],
          VOICES.filter((v) => an.roles[v] === "fifth"),
          t(`${numeralLabel(chord)}: double the root rather than the fifth.`, `${numeralLabel(chord)}: verdubbel liever de grondnoot dan de kwint.`),
        );
      }
    } else if (chord.inversion === 1) {
      // Sixth chords: avoid doubling modal degrees III, VI, VII (Weytjens 6 ch.1; Geeurickx p. 47).
      const bassDegree = ((chord.degree - 1 + 2) % 7) + 1;
      const bassDoubled = VOICES.filter((v) => an.roles[v] === "third").length >= 2;
      if (bassDoubled && [3, 6, 7].includes(bassDegree)) {
        c.add(
          "chord.doubling",
          "warning",
          [i],
          VOICES.filter((v) => an.roles[v] === "third"),
          t(
            `${numeralLabel(chord)}: the bass is a modal degree; double the root or fifth instead.`,
            `${numeralLabel(chord)}: de bas is een modale noot; verdubbel liever grondnoot of kwint.`,
          ),
        );
      }
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Connection checks (slice i-1 → i)

export function checkConnection(ctx: AnalysisContext, i: number, c: Collector): void {
  const { key, profile } = ctx;
  const prev = ctx.chorale.slices[i - 1]!;
  const cur = ctx.chorale.slices[i]!;
  const next = ctx.chorale.slices[i + 1];
  const a0 = ctx.analysis[i - 1]!;
  const a1 = ctx.analysis[i]!;
  const isLastConn = i === ctx.chorale.slices.length - 1;
  const idx = [i - 1, i];
  const strict = profile.connections === "strict";

  // Melodic intervals per voice
  for (const v of VOICES) {
    const x = prev.pitches[v];
    const y = cur.pitches[v];
    if (!x || !y || samePitch(x, y)) continue;
    const iv = interval(x, y);
    if (iv.quality === "A" || iv.quality === "AA") {
      c.add(
        "melodic.augmented",
        "error",
        idx,
        [v],
        t(`${cap(vn(v).en)}: ${describeInterval(iv, "en")} (${pitchLabel(x)}–${pitchLabel(y)}).`, `${cap(vn(v).nl)}: ${describeInterval(iv, "nl")} (${pitchLabel(x)}–${pitchLabel(y)}).`),
        t("Look for a different chord tone or another voicing of the next chord.", "Zoek een andere akkoordnoot of ligging van het volgende akkoord."),
      );
    } else if (iv.quality === "d" || iv.quality === "dd") {
      const z = next?.pitches[v];
      const resolves = iv.direction === -1 && !!z && interval(y, z).number === 2 && motionDir(y, z) === 1;
      if (!resolves && iv.number !== 8) {
        c.add(
          "melodic.diminished",
          "warning",
          idx,
          [v],
          t(`${cap(vn(v).en)}: ${describeInterval(iv, "en")} should descend and then rise by step.`, `${cap(vn(v).nl)}: ${describeInterval(iv, "nl")} best dalend, gevolgd door een stijgende secunde.`),
        );
      }
    }
    if (iv.number === 7 || iv.number > 8) {
      c.add(
        "melodic.large-leap",
        "error",
        idx,
        [v],
        t(`${cap(vn(v).en)}: leap of a ${describeInterval(iv, "en")}.`, `${cap(vn(v).nl)}: sprong van een ${describeInterval(iv, "nl")}.`),
      );
    } else if ((v === "A" || v === "T") && iv.number >= 5) {
      c.add(
        "melodic.inner-smooth",
        "suggestion",
        idx,
        [v],
        t(`${cap(vn(v).en)} leaps a ${describeInterval(iv, "en")}; inner voices are usually smoother.`, `${cap(vn(v).nl)} springt een ${describeInterval(iv, "nl")}; binnenstemmen bewegen liefst vloeiend.`),
      );
    }
  }

  const sameHarmony = !!a0.chord && !!a1.chord && sameChord(a0.chord, a1.chord);
  const bassStatic = !!prev.pitches.B && !!cur.pitches.B && samePitch(prev.pitches.B, cur.pitches.B);

  // Parallel and contrary fifths/octaves for every voice pair
  for (let x = 0; x < 4; x++) {
    for (let y = x + 1; y < 4; y++) {
      const hi = VOICES[x]!;
      const lo = VOICES[y]!;
      const h0 = prev.pitches[hi], h1 = cur.pitches[hi], l0 = prev.pitches[lo], l1 = cur.pitches[lo];
      if (!h0 || !h1 || !l0 || !l1) continue;
      const hMoves = !samePitch(h0, h1);
      const lMoves = !samePitch(l0, l1);
      if (!hMoves || !lMoves) continue;
      const i0 = interval(l0, h0);
      const i1 = interval(l1, h1);
      const fifths = isPerfectFifth(i0) && isPerfectFifth(i1);
      const octaves = isPerfectOctaveOrUnison(i0) && isPerfectOctaveOrUnison(i1);
      if (fifths || octaves) {
        const contrary = motionDir(h0, h1) !== motionDir(l0, l1);
        const kind = fifths ? t("fifths", "kwinten") : t("octaves", "octaven");
        const how = contrary ? t("contrary", "tegengestelde") : t("consecutive", "parallelle");
        const sev: Severity = sameHarmony && bassStatic ? "suggestion" : "error";
        c.add(
          "motion.parallel-fifths-octaves",
          sev,
          idx,
          [hi, lo],
          sev === "suggestion"
            ? t(
                `${cap(how.en)} ${kind.en} ${pair(hi, lo).en} within a change of position: tolerated for now (bass stays).`,
                `${cap(how.nl)} ${kind.nl} ${pair(hi, lo).nl} bij positiewijziging: voorlopig toegelaten (bas blijft liggen).`,
              )
            : t(`${cap(how.en)} ${kind.en} between ${pair(hi, lo).en}.`, `${cap(how.nl)} ${kind.nl} tussen ${pair(hi, lo).nl}.`),
          t(`Inspect the interval between the ${pair(hi, lo).en} in both chords.`, `Bekijk het interval tussen ${pair(hi, lo).nl} in beide akkoorden.`),
        );
      } else if (simpleNumber(i0) === 5 && i0.quality === "d" && isPerfectFifth(i1)) {
        c.add(
          "motion.unequal-fifths",
          strict ? "warning" : "suggestion",
          idx,
          [hi, lo],
          t(`Diminished to perfect fifth between ${pair(hi, lo).en}.`, `Verminderde naar reine kwint tussen ${pair(hi, lo).nl}.`),
        );
      }
    }
  }

  // Hidden fifths/octaves in the outer voices
  {
    const s0 = prev.pitches.S, s1 = cur.pitches.S, b0 = prev.pitches.B, b1 = cur.pitches.B;
    if (s0 && s1 && b0 && b1) {
      const ds = motionDir(s0, s1), db = motionDir(b0, b1);
      const iv1 = interval(b1, s1);
      const target = isPerfectFifth(iv1) || isPerfectOctaveOrUnison(iv1);
      const iv0 = interval(b0, s0);
      const alreadyPerfect = (isPerfectFifth(iv0) && isPerfectFifth(iv1)) || (isPerfectOctaveOrUnison(iv0) && isPerfectOctaveOrUnison(iv1));
      if (ds !== 0 && ds === db && target && !alreadyPerfect && interval(s0, s1).number > 2) {
        c.add(
          "motion.hidden-outer",
          "warning",
          idx,
          ["S", "B"],
          t(
            `Hidden ${isPerfectFifth(iv1) ? "fifth" : "octave"} between soprano and bass (similar motion, leap in the soprano).`,
            `Bedekte ${isPerfectFifth(iv1) ? "kwint" : "octaaf"} tussen sopraan en bas (gelijke beweging, sprong in de sopraan).`,
          ),
        );
      }
    }
  }

  // All voices in the same direction
  {
    const dirs = VOICES.map((v) => motionDir(prev.pitches[v] ?? null, cur.pitches[v] ?? null));
    const allMoved = VOICES.every((v) => prev.pitches[v] && cur.pitches[v]);
    const finalCadence = isLastConn && a0.chord?.degree === 5 && a1.chord?.degree === 1;
    if (allMoved && dirs[0] !== 0 && dirs.every((d) => d === dirs[0]) && !finalCadence) {
      c.add(
        "motion.all-similar",
        "warning",
        idx,
        [...VOICES],
        t("All four voices move in the same direction.", "Alle vier stemmen bewegen in dezelfde richting."),
        t("Let at least one upper voice move against the bass.", "Laat minstens één bovenstem tegen de bas in bewegen."),
      );
    }
  }

  // Overlap
  {
    const order: Voice[] = ["S", "A", "T", "B"];
    for (let k = 0; k < 3; k++) {
      const hi = order[k]!, lo = order[k + 1]!;
      const h0 = prev.pitches[hi], h1 = cur.pitches[hi], l0 = prev.pitches[lo], l1 = cur.pitches[lo];
      if (!h0 || !h1 || !l0 || !l1) continue;
      if (midi(h1) < midi(l0) || midi(l1) > midi(h0)) {
        c.add(
          "voice.overlap",
          "warning",
          idx,
          [hi, lo],
          t(`Overlap between ${pair(hi, lo).en}.`, `Overlapping tussen ${pair(hi, lo).nl}.`),
        );
      }
    }
  }

  if (!a0.chord || !a1.chord) return;
  const c0 = a0.chord, c1 = a1.chord;

  // V → IV
  if (c0.degree === 5 && c1.degree === 4 && !c0.applied && c0.inversion === 0 && c1.inversion === 0) {
    c.add("progression.v-iv", "error", idx, [], t("V–IV: the dominant does not resolve into the subdominant.", "V–IV: de dominant lost niet op in de subdominant."));
  }

  // Leading-tone resolution
  if (isDominant(c0) && (c1.degree === 1 || c1.degree === 6) && !c1.applied) {
    const lt = leadingTone(key);
    for (const v of VOICES) {
      const x = prev.pitches[v], y = cur.pitches[v];
      if (!x || !y || !samePitchClass(x, lt)) continue;
      const rises = interval(x, y).number === 2 && motionDir(x, y) === 1;
      if (rises) continue;
      const outer = v === "S" || v === "B";
      // Final chord: an inner-voice leading tone may fall a third to the fifth of I, completing the
      // tonic chord (teacher rule R-001, 30 Nov 2026; cf. Kemme sheet 11, Bach chorale endings).
      const fallsToFifth =
        isLastConn && c1.degree === 1 && !outer && motionDir(x, y) === -1 && interval(x, y).number === 3 && a1.roles[v] === "fifth";
      if (fallsToFifth) {
        c.add(
          "melodic.leading-tone",
          "alternative",
          idx,
          [v],
          t(
            `${cap(vn(v).en)}: in the final chord the leading tone ${pitchLabel(x)} may fall to the fifth ${pitchLabel(y)} to complete the tonic chord.`,
            `${cap(vn(v).nl)}: in het slotakkoord mag de leidtoon ${pitchLabel(x)} naar de kwint ${pitchLabel(y)} dalen om het tonica-akkoord te vervolledigen.`,
          ),
        );
        continue;
      }
      if (outer || c1.degree === 6) {
        c.add(
          "melodic.leading-tone",
          "error",
          idx,
          [v],
          t(`${cap(vn(v).en)}: the leading tone ${pitchLabel(x)} must rise to the tonic.`, `${cap(vn(v).nl)}: de leidtoon ${pitchLabel(x)} moet naar de tonica stijgen.`),
        );
      } else if (profile.innerLeadingTone === "must-rise") {
        c.add(
          "melodic.leading-tone",
          "error",
          idx,
          [v],
          t(`${cap(vn(v).en)}: in this profile the leading tone rises to the tonic, also in an inner voice.`, `${cap(vn(v).nl)}: in dit profiel stijgt de leidtoon ook in een binnenstem naar de tonica.`),
        );
      } else {
        c.add(
          "melodic.leading-tone",
          "alternative",
          idx,
          [v],
          t(`${cap(vn(v).en)}: leading tone in an inner voice does not rise — accepted in this profile.`, `${cap(vn(v).nl)}: leidtoon in een binnenstem stijgt niet — toegelaten in dit profiel.`),
        );
      }
    }
  }

  // Connection patterns for root-position triads
  if (c0.inversion !== 0 || c1.inversion !== 0 || c0.seventh || c1.seventh) return;
  if (!UPPER_VOICES.every((v) => prev.pitches[v] && cur.pitches[v]) || !prev.pitches.B || !cur.pitches.B) return;
  const rel = rootRelation(c0, c1);
  if (rel === "same") return;

  const bassDir = motionDir(prev.pitches.B, cur.pitches.B);
  const moved = (v: Voice) => interval(prev.pitches[v]!, cur.pitches[v]!);
  const held = (v: Voice) => samePitch(prev.pitches[v]!, cur.pitches[v]!);
  const allContrary = bassDir !== 0 && UPPER_VOICES.every((v) => motionDir(prev.pitches[v]!, cur.pitches[v]!) === -bassDir && moved(v).number <= 3);
  const commons = chordMembers(key, c0).filter((m) => chordMembers(key, c1).some((n) => samePitchClass(m.pc, n.pc)));
  const heldCommon = UPPER_VOICES.filter((v) => held(v) && commons.some((m) => samePitchClass(m.pc, prev.pitches[v]!)));
  const label = `${numeralLabel(c0)}–${numeralLabel(c1)}`;

  const altFound = (desc: L10n) => {
    c.add(
      rel === "fifth" ? "connection.fifth" : "connection.third",
      strict ? "warning" : "alternative",
      idx,
      [],
      strict
        ? t(`${label}: ${desc.en} — use this only to change position or to shape the soprano; prefer the main rule.`, `${label}: ${desc.nl} — enkel om van ligging te wisselen of de sopraan te vormen; verkies de hoofdregel.`)
        : t(`${label}: ${desc.en} — valid alternative connection.`, `${label}: ${desc.nl} — geldige alternatieve verbinding.`),
    );
  };

  if (rel === "fifth") {
    const others = UPPER_VOICES.filter((v) => !heldCommon.includes(v));
    const mainOk = heldCommon.length >= 1 && others.every((v) => moved(v).number <= 2);
    if (mainOk) return;
    if (allContrary) return altFound(t("all upper voices in contrary motion to the bass", "alle bovenstemmen in tegenbeweging met de bas"));
    if (heldCommon.length >= 1) return altFound(t("common tone held with a change of position", "liggende noot met positiewijziging"));
    const finalToTonic =
      isLastConn && c0.degree === 5 && c1.degree === 1 && !!cur.pitches.S && samePitchClass(cur.pitches.S, key.tonic);
    if (finalToTonic) {
      c.add(
        "connection.fifth",
        strict ? "warning" : "alternative",
        idx,
        [],
        t(
          `${label}: free final connection to bring the soprano to the tonic (allowed at the end of an exercise).`,
          `${label}: vrije slotverbinding om de sopraan op de tonica te brengen (toegelaten aan het einde van een oefening).`,
        ),
      );
      return;
    }
    c.add(
      "connection.fifth",
      strict ? "error" : "warning",
      idx,
      [...UPPER_VOICES],
      t(`${label}: keep the common tone in the same voice and move the other voices to the nearest chord tones.`, `${label}: houd de gemeenschappelijke noot aan en laat de andere stemmen de dichtst bij gelegen noot opzoeken.`),
      t("Which note do both chords share? Which voice has it?", "Welke noot hebben beide akkoorden gemeen? In welke stem ligt die?"),
    );
    return;
  }

  if (rel === "third") {
    const needed = doubledThird(a0) ? 1 : 2;
    const others = UPPER_VOICES.filter((v) => !heldCommon.includes(v));
    const mainOk = heldCommon.length >= needed && others.every((v) => moved(v).number <= 2);
    if (mainOk) return;
    if (allContrary) return altFound(t("contrary motion without common tones", "tegenbeweging zonder liggende noten"));
    if (heldCommon.length >= 1) return altFound(t("change of position with exchanged common tones", "positiewijziging met uitgewisselde gemeenschappelijke noten"));
    c.add(
      "connection.third",
      strict ? "error" : "warning",
      idx,
      [...UPPER_VOICES],
      t(`${label}: keep both common tones and move the remaining voice by step.`, `${label}: houd beide gemeenschappelijke noten aan en laat de derde stem trapsgewijs bewegen.`),
      t("Chords a third apart share two notes.", "Akkoorden op een terts afstand delen twee noten."),
    );
    return;
  }

  // Second progressions. Contrary motion is judged against the nominal root step (IV→V = up),
  // so a bass written an octave lower (e.g. F3–G2) still requires the upper voices to descend.
  const rootStep = (((c1.degree - c0.degree) % 7) + 7) % 7 === 1 ? 1 : -1;
  const vvi = c0.degree === 5 && c1.degree === 6;
  const lt = leadingTone(key);
  const offenders = UPPER_VOICES.filter((v) => {
    const d = motionDir(prev.pitches[v]!, cur.pitches[v]!);
    if (vvi && samePitchClass(prev.pitches[v]!, lt)) return false; // handled by leading-tone rule
    return d !== -rootStep || moved(v).number > 3;
  });
  if (offenders.length) {
    const ivv = c0.degree === 4 && c1.degree === 5;
    c.add(
      "connection.second",
      strict || ivv || vvi ? "error" : "warning",
      idx,
      offenders,
      t(
        `${label}: the upper voices move in contrary motion to the bass, to the nearest chord tones${vvi ? " (the leading tone rises)" : ""}.`,
        `${label}: de bovenstemmen bewegen in tegenbeweging met de bas naar de dichtst bij gelegen noot${vvi ? " (de leidtoon stijgt)" : ""}.`,
      ),
      t("Roots a step apart share no notes: move against the bass.", "Grondnoten op een seconde: geen gemeenschappelijke noot, beweeg tegen de bas in."),
    );
  }
}

// ---------------------------------------------------------------------------------------------
// Task-level checks

function checkTask(ctx: AnalysisContext, c: Collector, opts: CheckOptions): void {
  const n = ctx.chorale.slices.length;
  const last = ctx.chorale.slices[n - 1];
  const an = ctx.analysis[n - 1];
  if (!last || !an?.chord || !last.pitches.S || opts.sopranoGiven) return;
  if (an.chord.degree === 1 && !samePitchClass(last.pitches.S, ctx.key.tonic)) {
    c.add(
      "cadence.final-tonic",
      "suggestion",
      [n - 1],
      ["S"],
      t("The soprano could end on the tonic to give the melody a close.", "De sopraan kan op de tonica eindigen om ook de melodie te sluiten."),
    );
  }
}

// ---------------------------------------------------------------------------------------------

export interface CheckOptions {
  /** Task gave the soprano (suppresses suggestions about the soprano line). */
  sopranoGiven?: boolean;
}

export function makeContext(chorale: Chorale, profile: Profile): AnalysisContext {
  return {
    chorale,
    key: chorale.key,
    profile,
    analysis: chorale.slices.map((s) => analyzeSlice(chorale.key, profile, s)),
  };
}

export function newCollector(profile: Profile): Collector {
  return new Collector(profile);
}
export type { Collector };

/** Run every check on a chorale and return analysis + sorted diagnostics. */
export function check(chorale: Chorale, profile: Profile, opts: CheckOptions = {}): CheckResult {
  const ctx = makeContext(chorale, profile);
  const c = new Collector(profile);
  for (let i = 0; i < chorale.slices.length; i++) {
    checkVertical(ctx, i, c);
    if (i > 0) checkConnection(ctx, i, c);
  }
  checkTask(ctx, c, opts);
  const diagnostics = c.out.sort(
    (a, b) => (a.slices[0] ?? 0) - (b.slices[0] ?? 0) || SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity),
  );
  return { analysis: ctx.analysis, diagnostics };
}

export function summarize(diags: Diagnostic[]): Record<Severity, number> {
  const s: Record<Severity, number> = { error: 0, warning: 0, suggestion: 0, alternative: 0 };
  for (const d of diags) s[d.severity]++;
  return s;
}
