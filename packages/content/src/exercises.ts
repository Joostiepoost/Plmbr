import type { L10n, SourceRef } from "@plmmr/rules";

export type TaskMode = "given-bass-numerals" | "given-bass" | "given-soprano" | "free";

export interface ExerciseEvent {
  /** Duration: w, h., h, q., q, e */
  d: string;
  S?: string;
  A?: string;
  T?: string;
  B?: string;
  /** Asserted chord (Roman numeral), shown when `showNumeral` is true. */
  n?: string;
  showNumeral?: boolean;
  /** Breath / phrase ending after this event. */
  breath?: boolean;
}

export interface Exercise {
  id: string;
  unit: string;
  title: L10n;
  instructions: L10n;
  key: string;
  meter: [number, number];
  mode: TaskMode;
  /** Default rule profile; the student/teacher can switch. */
  profile: string;
  /** Student also writes Roman numerals. */
  labelNumerals?: boolean;
  basis: SourceRef[];
  events: ExerciseEvent[];
}

const t = (en: string, nl: string): L10n => ({ en, nl });

/**
 * All exercises below are original material written for Plmmr in the format of the
 * source methods (unfigured given bass with breath marks, given soprano), not copies of
 * textbook exercises. Each one is verified solvable by the solver in the test suite.
 */
export const EXERCISES: Exercise[] = [
  {
    id: "u1-01-model-c",
    unit: "U1",
    title: t("1 · Primary triads with numerals (C major)", "1 · Hoofdakkoorden met cijfers (do groot)"),
    instructions: t(
      "The bass and the numerals are given; the first chord is written out as a model. Complete alto, tenor and soprano: double the root, keep the common tone, move IV–V in contrary motion.",
      "Bas en cijfers zijn gegeven; het eerste akkoord is uitgeschreven als model. Vul alt, tenor en sopraan in: verdubbel de grondnoot, houd de liggende noot aan, IV–V in tegenbeweging.",
    ),
    key: "C",
    meter: [4, 4],
    mode: "given-bass-numerals",
    profile: "geurickx-strict",
    basis: [
      { source: "geurickx-1", loc: "p. 8–9", note: "task format of exercise 1" },
      { source: "weytjens", loc: "RP p. 4–5" },
    ],
    events: [
      { d: "h", B: "C3", T: "G3", A: "C4", S: "E4", n: "I", showNumeral: true },
      { d: "h", B: "F3", n: "IV", showNumeral: true },
      { d: "h", B: "G3", n: "V", showNumeral: true },
      { d: "h", B: "C3", n: "I", showNumeral: true, breath: true },
      { d: "h", B: "F2", n: "IV", showNumeral: true },
      { d: "h", B: "G2", n: "V", showNumeral: true },
      { d: "w", B: "C3", n: "I", showNumeral: true },
    ],
  },
  {
    id: "u1-02-bass-g",
    unit: "U1",
    title: t("2 · Given bass, find the functions (G major)", "2 · Gegeven bas, zoek de functies (sol groot)"),
    instructions: t(
      "Only the bass is given. Every bass note is the root of I, IV or V. Write the numerals and complete the upper voices; try to give the soprano a singing line that ends on the tonic.",
      "Enkel de bas is gegeven. Iedere basnoot is grondnoot van I, IV of V. Schrijf de cijfers en vul de bovenstemmen in; geef de sopraan een zangerige lijn die op de tonica eindigt.",
    ),
    key: "G",
    meter: [2, 2],
    mode: "given-bass",
    labelNumerals: true,
    profile: "geurickx-strict",
    basis: [{ source: "geurickx-1", loc: "p. 9", note: "unfigured given bass" }],
    events: [
      { d: "h", B: "G2" },
      { d: "h", B: "C3" },
      { d: "h", B: "D3" },
      { d: "h", B: "G2", breath: true },
      { d: "h", B: "C3" },
      { d: "h", B: "G2" },
      { d: "h", B: "C3" },
      { d: "h", B: "D3" },
      { d: "w", B: "G2" },
    ],
  },
  {
    id: "u1-03-bass-f-triple",
    unit: "U1",
    title: t("3 · Triple metre and change of position (F major)", "3 · Driedelige maat en positiewijziging (fa groot)"),
    instructions: t(
      "Repeated bass notes allow a change of position (close ↔ open) — use them to give the soprano more movement. The chord on the strong beat resolves the tension of the upbeat chord.",
      "Herhaalde basnoten laten een positiewijziging toe (eng ↔ wijd) — gebruik ze om de sopraan meer beweging te geven. Het akkoord op de zware tel lost de spanning van de opslag op.",
    ),
    key: "F",
    meter: [3, 4],
    mode: "given-bass",
    profile: "geurickx-strict",
    basis: [
      { source: "geurickx-1", loc: "p. 9–10", note: "positiewijzigingen" },
      { source: "geurickx-1", loc: "p. 20–21", note: "rhythm and harmony" },
    ],
    events: [
      { d: "h.", B: "F3" },
      { d: "h", B: "Bb2" },
      { d: "q", B: "C3" },
      { d: "h", B: "F3" },
      { d: "q", B: "F3" },
      { d: "h", B: "Bb2" },
      { d: "q", B: "C3", breath: true },
      { d: "h", B: "C3" },
      { d: "q", B: "F2" },
      { d: "h", B: "Bb2" },
      { d: "q", B: "C3" },
      { d: "h.", B: "F2" },
    ],
  },
  {
    id: "u1-04-bass-a-minor",
    unit: "U1",
    title: t("4 · Minor key: the raised leading tone (A minor)", "4 · Mineur: de verhoogde leidtoon (la klein)"),
    instructions: t(
      "In minor, V carries the raised leading tone (G♯). Watch for the augmented second F–G♯ in IV–V: contrary motion avoids it.",
      "In mineur draagt V de verhoogde leidtoon (sol♯). Let op de vergrote secunde fa–sol♯ bij IV–V: tegenbeweging vermijdt ze.",
    ),
    key: "Am",
    meter: [4, 4],
    mode: "given-bass-numerals",
    profile: "geurickx-strict",
    basis: [
      { source: "geurickx-1", loc: "p. 5–6, 9" },
      { source: "weytjens", loc: "RP p. 4, 6" },
    ],
    events: [
      { d: "h", B: "A2", n: "I", showNumeral: true },
      { d: "h", B: "D3", n: "IV", showNumeral: true },
      { d: "h", B: "E3", n: "V", showNumeral: true },
      { d: "h", B: "A2", n: "I", showNumeral: true, breath: true },
      { d: "h", B: "D3", n: "IV", showNumeral: true },
      { d: "h", B: "A2", n: "I", showNumeral: true },
      { d: "h", B: "D3", n: "IV", showNumeral: true },
      { d: "h", B: "E3", n: "V", showNumeral: true },
      { d: "w", B: "A2", n: "I", showNumeral: true },
    ],
  },
  {
    id: "u1-05-bass-d-minor",
    unit: "U1",
    title: t("5 · Given bass in D minor", "5 · Gegeven bas in re klein"),
    instructions: t(
      "No numerals this time. Decide the function of every bass note, raise the leading tone on V, and keep the inner voices as smooth as possible.",
      "Deze keer geen cijfers. Bepaal de functie van iedere basnoot, verhoog de leidtoon op V en houd de binnenstemmen zo vloeiend mogelijk.",
    ),
    key: "Dm",
    meter: [4, 4],
    mode: "given-bass",
    labelNumerals: true,
    profile: "geurickx-strict",
    basis: [{ source: "geurickx-1", loc: "p. 9" }],
    events: [
      { d: "h", B: "D3" },
      { d: "h", B: "G2" },
      { d: "h", B: "A2" },
      { d: "h", B: "D3", breath: true },
      { d: "h", B: "G3" },
      { d: "h", B: "D3" },
      { d: "h", B: "G2" },
      { d: "h", B: "A2" },
      { d: "w", B: "D3" },
    ],
  },
  {
    id: "u2-01-soprano-c",
    unit: "U2",
    title: t("6 · Harmonize a soprano (C major)", "6 · Een sopraan harmoniseren (do groot)"),
    instructions: t(
      "The soprano is given. Find the bass (roots of I, IV, V) and the inner voices. First mark the phrase structure: which chord ends each half? Light beats ask for a tension chord, strong beats for its resolution.",
      "De sopraan is gegeven. Zoek de bas (grondnoten van I, IV, V) en de binnenstemmen. Bepaal eerst de zinsbouw: met welk akkoord eindigt elk zinsdeel? Lichte tellen vragen een spanningsakkoord, zware tellen de oplossing.",
    ),
    key: "C",
    meter: [4, 4],
    mode: "given-soprano",
    labelNumerals: true,
    profile: "geurickx-strict",
    basis: [{ source: "geurickx-1", loc: "p. 20–23", note: "Uitwerking van sopranen" }],
    events: [
      { d: "h", S: "E5" },
      { d: "h", S: "F5" },
      { d: "h", S: "D5" },
      { d: "h", S: "E5", breath: true },
      { d: "h", S: "C5" },
      { d: "h", S: "B4" },
      { d: "w", S: "C5" },
    ],
  },
  {
    id: "u2-02-soprano-a-minor",
    unit: "U2",
    title: t("7 · Harmonize a soprano (A minor)", "7 · Een sopraan harmoniseren (la klein)"),
    instructions: t(
      "Given soprano in A minor. Remember the raised leading tone in V and avoid the augmented second in the inner voices.",
      "Gegeven sopraan in la klein. Denk aan de verhoogde leidtoon in V en vermijd de vergrote secunde in de binnenstemmen.",
    ),
    key: "Am",
    meter: [4, 4],
    mode: "given-soprano",
    labelNumerals: true,
    profile: "geurickx-strict",
    basis: [{ source: "geurickx-1", loc: "p. 20–23" }],
    events: [
      { d: "h", S: "C5" },
      { d: "h", S: "D5" },
      { d: "h", S: "B4" },
      { d: "h", S: "C5", breath: true },
      { d: "h", S: "A4" },
      { d: "h", S: "B4" },
      { d: "w", S: "A4" },
    ],
  },
  {
    id: "u4-01-secondary-g",
    unit: "U4",
    title: t("8 · Secondary triads II and VI (G major)", "8 · Nevenakkoorden II en VI (sol groot)"),
    instructions: t(
      "Bass and numerals given. New: third progressions (two common tones), V–VI (the leading tone rises, VI doubles its third) and VI–IV after a doubled third (one common tone).",
      "Bas en cijfers gegeven. Nieuw: tertsverbindingen (twee liggende noten), V–VI (de leidtoon stijgt, VI verdubbelt de terts) en VI–IV na een verdubbelde terts (één liggende noot).",
    ),
    key: "G",
    meter: [4, 4],
    mode: "given-bass-numerals",
    profile: "weytjens-b1",
    basis: [
      { source: "weytjens", loc: "RP p. 6–9" },
      { source: "geurickx-1", loc: "p. 25–30" },
    ],
    events: [
      { d: "h", B: "G2", n: "I", showNumeral: true },
      { d: "h", B: "E3", n: "VI", showNumeral: true },
      { d: "h", B: "C3", n: "IV", showNumeral: true },
      { d: "h", B: "A2", n: "II", showNumeral: true },
      { d: "h", B: "D3", n: "V", showNumeral: true },
      { d: "h", B: "E3", n: "VI", showNumeral: true, breath: true },
      { d: "h", B: "C3", n: "IV", showNumeral: true },
      { d: "h", B: "D3", n: "V", showNumeral: true },
      { d: "w", B: "G2", n: "I", showNumeral: true },
    ],
  },
  {
    id: "u4-02-free-progression",
    unit: "U4",
    title: t("9 · Free sketch: your own progression", "9 · Vrije schets: je eigen progressie"),
    instructions: t(
      "Nothing is given. Write a short phrase in D major with I–VI (root position) that ends with a perfect cadence. Listen, check, and compare two versions.",
      "Niets is gegeven. Schrijf een korte zin in re groot met I–VI (grondligging) die eindigt op een volmaakte cadens. Beluister, controleer en vergelijk twee versies.",
    ),
    key: "D",
    meter: [4, 4],
    mode: "free",
    labelNumerals: true,
    profile: "weytjens-b1",
    basis: [{ source: "weytjens", loc: "RP p. 10–11", note: "common chord progressions" }],
    events: [{ d: "h" }, { d: "h" }, { d: "h" }, { d: "h" }, { d: "h" }, { d: "h" }, { d: "w" }],
  },
];

export const EXERCISES_BY_ID: Record<string, Exercise> = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
