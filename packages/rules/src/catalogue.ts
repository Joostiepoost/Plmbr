import { type RuleRecord, t } from "./types";

/**
 * Rule catalogue. Every rule carries a stable id, rationale and source locations.
 * Printed page numbers refer to Geeurickx, Functionele Harmonie I; "Weytjens RP" = Triad in Root
 * Position (Feb 2026), "Weytjens 6" = The Sixth Chord ch. 1–7 (Feb 2026).
 * Where sources disagree, the disagreement is encoded in profiles (see profiles.ts), never silently resolved.
 */
export const RULES: RuleRecord[] = [
  {
    id: "task.complete",
    name: t("Complete every voice", "Vul elke stem in"),
    rationale: t("Checks need all four voices of a chord.", "De controles hebben alle vier stemmen van een akkoord nodig."),
    scope: "task",
    sources: [{ source: "project", loc: "workshop task" }],
    introducedIn: "U1",
  },
  {
    id: "voice.range",
    name: t("Voice ranges", "Omvang der stemmen"),
    rationale: t(
      "Each voice stays within a singable range; instrumental settings may exceed it slightly.",
      "Iedere stem blijft binnen haar omvang; bij een instrumentaal karakter mag die licht overschreden worden.",
    ),
    scope: "vertical",
    sources: [
      { source: "geurickx-1", loc: "p. 3–4" },
      { source: "weytjens", loc: "RP p. 1" },
    ],
    introducedIn: "U1",
  },
  {
    id: "voice.crossing",
    name: t("No voice crossing", "Geen stemkruising"),
    rationale: t("Each voice keeps its register so the four lines stay audible as separate parts.", "Iedere stem behoudt haar register zodat de vier lijnen hoorbaar blijven."),
    scope: "vertical",
    sources: [
      { source: "geurickx-1", loc: "p. 4" },
      { source: "weytjens", loc: "RP p. 2–3" },
      { source: "van-puymbroeck", loc: "§1" },
    ],
    introducedIn: "U1",
  },
  {
    id: "voice.spacing",
    name: t("Spacing of the upper voices", "Afstand tussen de bovenstemmen"),
    rationale: t(
      "Soprano–alto and alto–tenor stay within an octave; tenor–bass may be wider because the bass resonates.",
      "Sopraan–alt en alt–tenor blijven binnen het octaaf; tussen tenor en bas is de afstand vrij.",
    ),
    scope: "vertical",
    sources: [
      { source: "geurickx-1", loc: "p. 4" },
      { source: "weytjens", loc: "RP p. 2" },
    ],
    introducedIn: "U1",
  },
  {
    id: "voice.overlap",
    name: t("Voice overlap", "Stemoverlapping"),
    rationale: t(
      "A voice should not move past the previous note of a neighbouring voice; it blurs the lines.",
      "Een stem gaat liefst niet voorbij de vorige noot van een naburige stem; dat vertroebelt de lijnen.",
    ),
    scope: "connection",
    sources: [{ source: "weytjens", loc: "RP p. 3" }],
    introducedIn: "U2",
  },
  {
    id: "chord.membership",
    name: t("Chord tones only", "Enkel akkoordtonen"),
    rationale: t("In the structural layer every note belongs to the chord.", "In de basisharmonie behoort iedere noot tot het akkoord."),
    scope: "vertical",
    sources: [{ source: "geurickx-1", loc: "p. 2–4" }],
    introducedIn: "U1",
  },
  {
    id: "chord.minor-leading-tone",
    name: t("Raised leading tone in minor", "Verhoogde leidtoon in mineur"),
    rationale: t(
      "In minor the third of V (and the root of VII) is raised a semitone to create a leading tone.",
      "In mineur wordt de terts van V (en de grondnoot van VII) verhoogd tot leidtoon.",
    ),
    scope: "vertical",
    sources: [
      { source: "weytjens", loc: "RP p. 4" },
      { source: "geurickx-1", loc: "p. 2" },
    ],
    introducedIn: "U1",
  },
  {
    id: "chord.complete",
    name: t("Complete triad", "Volledig akkoord"),
    rationale: t(
      "Root, third and fifth should sound. A final tonic may omit the fifth (tripled root) for a better melodic close.",
      "Grondnoot, terts en kwint moeten klinken. Een slotakkoord mag de kwint weglaten (verdrievoudigde grondnoot).",
    ),
    scope: "vertical",
    sources: [
      { source: "geurickx-1", loc: "p. 4" },
      { source: "kemme", loc: "sheet 3" },
      { source: "geurickx-1", loc: "p. 94 (slotakkoord onvolledig)" },
    ],
    introducedIn: "U1",
  },
  {
    id: "chord.doubling",
    name: t("Doubling", "Verdubbeling"),
    rationale: t(
      "In root-position triads double the root; VI after V doubles its third (= the tonic). In sixth chords prefer tonal degrees (IV, I, V, II).",
      "In grondligging verdubbelt men de grondnoot; VI na V verdubbelt de terts (= tonica). In sextakkoorden bij voorkeur een tonale noot (IV, I, V, II).",
    ),
    scope: "vertical",
    sources: [
      { source: "geurickx-1", loc: "p. 4, 28, 47" },
      { source: "weytjens", loc: "RP p. 2, 6–7; 6 ch. 1" },
    ],
    introducedIn: "U1",
  },
  {
    id: "chord.leading-tone-doubled",
    name: t("Never double the leading tone", "Nooit de leidtoon verdubbelen"),
    rationale: t("The leading tone has one goal (the tonic); doubling it forces parallels or an unresolved tendency.", "De leidtoon heeft één doel (de tonica); verdubbelen leidt tot parallellen of een onopgeloste spanning."),
    scope: "vertical",
    sources: [
      { source: "geurickx-1", loc: "p. 47" },
      { source: "weytjens", loc: "RP p. 2" },
    ],
    introducedIn: "U1",
  },
  {
    id: "vocab.profile",
    name: t("Chords allowed in this task", "Akkoorden toegelaten in deze opgave"),
    rationale: t("Each unit works with a limited harmonic vocabulary.", "Elk hoofdstuk werkt met een beperkte harmonische woordenschat."),
    scope: "task",
    sources: [{ source: "project", loc: "lesson profile" }],
    introducedIn: "U1",
  },
  {
    id: "analysis.numeral",
    name: t("Roman numeral analysis", "Analyse met Romeinse cijfers"),
    rationale: t("Your label should match the chord you wrote.", "Je cijfer moet overeenkomen met het akkoord dat je schreef."),
    scope: "task",
    sources: [{ source: "geurickx-1", loc: "p. 2" }],
    introducedIn: "U1",
  },
  {
    id: "motion.parallel-fifths-octaves",
    name: t("Consecutive fifths and octaves", "Kwint- en octaafparallellen"),
    rationale: t(
      "Two voices moving from a perfect fifth/octave to another perfect fifth/octave lose independence. Contrary (antiparallel) fifths and octaves count too.",
      "Twee stemmen die van een reine kwint/octaaf naar een reine kwint/octaaf gaan, verliezen hun zelfstandigheid. Tegengestelde kwinten en octaven tellen ook.",
    ),
    scope: "connection",
    sources: [
      { source: "weytjens", loc: "RP p. 1–2" },
      { source: "van-camp-1", loc: "p. 5–6" },
      { source: "geurickx-1", loc: "p. 9, 43–44" },
    ],
    introducedIn: "U1",
  },
  {
    id: "motion.unequal-fifths",
    name: t("Diminished to perfect fifth", "Verminderde naar reine kwint"),
    rationale: t(
      "P5→d5 is fine; d5→P5 is avoided in many textbooks but occurs in the literature (Bach, Schumann).",
      "R5→v5 is goed; v5→R5 wordt in veel handboeken vermeden maar komt in de literatuur voor (Bach, Schumann).",
    ),
    scope: "connection",
    sources: [{ source: "weytjens", loc: "6 ch. 7 p. 9" }],
    introducedIn: "U7",
  },
  {
    id: "motion.hidden-outer",
    name: t("Hidden fifths/octaves in the outer voices", "Bedekte kwinten/octaven in de buitenstemmen"),
    rationale: t(
      "Reaching a fifth or octave between soprano and bass in similar motion with a leap in the soprano is avoided; between inner voices it is acceptable.",
      "Een kwint of octaaf tussen sopraan en bas in gelijke beweging bereiken met een sprong in de sopraan wordt vermeden; tussen binnenstemmen is het aanvaardbaar.",
    ),
    scope: "connection",
    sources: [
      { source: "weytjens", loc: "6 ch. 3 §C" },
      { source: "geurickx-1", loc: "p. 48, 83" },
    ],
    introducedIn: "U2",
  },
  {
    id: "motion.all-similar",
    name: t("All voices in the same direction", "Alle stemmen in dezelfde richting"),
    rationale: t(
      "Four voices moving the same way sounds like a block; the final V–I is the usual exception.",
      "Vier stemmen in dezelfde richting klinken als een blok; de slotcadens V–I is de gebruikelijke uitzondering.",
    ),
    scope: "connection",
    sources: [{ source: "weytjens", loc: "RP p. 2" }],
    introducedIn: "U1",
  },
  {
    id: "connection.fifth",
    name: t("Fifth progressions: keep the common tone", "Kwintverbindingen: liggende noot"),
    rationale: t(
      "Main rule: hold the common tone in the same voice; the other two upper voices move to the nearest chord tones. Alternatives (all upper voices in contrary motion, or a change of position) are allowed at a well-judged moment.",
      "Hoofdregel: de gemeenschappelijke noot blijft liggen; de twee andere bovenstemmen zoeken de dichtst bij gelegen noot. Andere verbindingen (tegenbeweging of positiewijziging) mogen op een oordeelkundig moment.",
    ),
    scope: "connection",
    sources: [
      { source: "geurickx-1", loc: "p. 8–9, 11–13", note: "p. 13: final connection may deviate to bring the soprano to the tonic" },
      { source: "kemme", loc: "sheet 3", note: "PAC 2–1: middle voices adapt, or tripled root" },
      { source: "weytjens", loc: "RP p. 4" },
      { source: "van-puymbroeck", loc: "§2" },
    ],
    introducedIn: "U1",
  },
  {
    id: "connection.second",
    name: t("Second progressions: contrary motion", "Secondeverbindingen: tegenbeweging"),
    rationale: t(
      "With roots a step apart there is no common tone: the three upper voices move in contrary motion to the bass, to the nearest chord tones. IV–V has no exception; in V–VI the leading tone rises.",
      "Bij grondnoten op een seconde afstand is er geen gemeenschappelijke noot: de drie bovenstemmen maken tegenbeweging met de bas. IV–V kent geen uitzondering; bij V–VI stijgt de leidtoon.",
    ),
    scope: "connection",
    sources: [
      { source: "geurickx-1", loc: "p. 9, 13, 28" },
      { source: "weytjens", loc: "RP p. 5–6" },
    ],
    introducedIn: "U1",
  },
  {
    id: "connection.third",
    name: t("Third progressions: two common tones", "Tertsverbindingen: twee liggende noten"),
    rationale: t(
      "Triads a third apart share two notes: keep both, move the third voice by step. After VI with doubled third only one common tone remains.",
      "Akkoorden op een terts afstand hebben twee gemeenschappelijke noten: houd ze aan en laat de derde stem trapsgewijs bewegen. Na VI met verdubbelde terts blijft slechts één liggende noot.",
    ),
    scope: "connection",
    sources: [
      { source: "geurickx-1", loc: "p. 29–30" },
      { source: "weytjens", loc: "RP p. 7–8" },
    ],
    introducedIn: "U4",
  },
  {
    id: "progression.v-iv",
    name: t("V does not go to IV", "V gaat niet naar IV"),
    rationale: t(
      "The dominant has the strongest pull towards I and never resolves into IV (root position).",
      "De dominant heeft de sterkste spanning naar I en vindt nooit een oplossing in IV (grondligging).",
    ),
    scope: "connection",
    sources: [
      { source: "geurickx-1", loc: "p. 8" },
      { source: "weytjens", loc: "RP p. 1" },
    ],
    introducedIn: "U1",
  },
  {
    id: "melodic.leading-tone",
    name: t("Resolve the leading tone", "Leidtoon oplossen"),
    rationale: t(
      "In V–I the leading tone rises to the tonic when it is in the soprano (or bass). In the inner voices it may move elsewhere in some traditions; in V–VI it always rises.",
      "Bij V–I stijgt de leidtoon naar de tonica als hij in de sopraan (of bas) ligt. In de binnenstemmen is dat volgens sommige bronnen niet verplicht; bij V–VI stijgt hij altijd.",
    ),
    scope: "connection",
    sources: [
      { source: "weytjens", loc: "RP p. 4, 6" },
      { source: "geurickx-1", loc: "p. 28" },
      { source: "kemme", loc: "sheet 4, 11" },
      { source: "van-camp-1", loc: "p. 4", note: "descending inner leading tone in V–vi (major) admitted" },
      { source: "project", loc: "rule register R-001 (30 Nov 2026)", note: "final chord: leading tone in the alto or tenor may fall to the fifth of I, in every profile (tenor confirmed 30 Nov 2026)" },
    ],
    introducedIn: "U1",
  },
  {
    id: "melodic.augmented",
    name: t("No augmented melodic intervals", "Geen overmatige intervallen"),
    rationale: t(
      "Augmented seconds and fourths are hard to sing; avoid them within one voice (aug. 4th in major, aug. 2nd in minor).",
      "Overmatige secunden en kwarten zijn moeilijk zingbaar; vermijd ze in eenzelfde stem (vergrote kwart in majeur, vergrote secunde in mineur).",
    ),
    scope: "melodic",
    sources: [
      { source: "geurickx-1", loc: "p. 5–6" },
      { source: "weytjens", loc: "RP p. 3" },
    ],
    introducedIn: "U1",
  },
  {
    id: "melodic.diminished",
    name: t("Diminished intervals resolve inward", "Verminderde intervallen keren terug"),
    rationale: t(
      "A diminished leap is acceptable descending when followed by a step in the opposite direction.",
      "Een verminderde sprong is aanvaardbaar in dalende richting, gevolgd door een trapsgewijze tegenbeweging.",
    ),
    scope: "melodic",
    sources: [{ source: "weytjens", loc: "RP p. 3" }],
    introducedIn: "U1",
  },
  {
    id: "melodic.large-leap",
    name: t("Avoid sevenths and leaps beyond the octave", "Vermijd septiemen en sprongen groter dan een octaaf"),
    rationale: t("These leaps are awkward to sing and break the line.", "Deze sprongen zijn moeilijk zingbaar en breken de lijn."),
    scope: "melodic",
    sources: [{ source: "weytjens", loc: "RP p. 3" }],
    introducedIn: "U1",
  },
  {
    id: "melodic.inner-smooth",
    name: t("Smooth inner voices", "Vloeiende binnenstemmen"),
    rationale: t(
      "Alto and tenor move as little as possible; unnecessary leaps should be avoided.",
      "Alt en tenor bewegen zo weinig mogelijk; onnodige sprongen vermijden.",
    ),
    scope: "melodic",
    sources: [
      { source: "weytjens", loc: "RP p. 1, 4" },
      { source: "geurickx-1", loc: "p. 28" },
    ],
    introducedIn: "U1",
  },
  {
    id: "cadence.final-tonic",
    name: t("Melodic close on the tonic", "Melodisch slot op de tonica"),
    rationale: t(
      "Ending the soprano on the tonic gives the main melody a close as well as the harmony.",
      "Eindigen met de tonica in de sopraan geeft ook de hoofdmelodie een sluiting.",
    ),
    scope: "task",
    sources: [
      { source: "geurickx-1", loc: "p. 13" },
      { source: "kemme", loc: "sheet 3" },
    ],
    introducedIn: "U1",
  },
];

export const RULES_BY_ID: Record<string, RuleRecord> = Object.fromEntries(RULES.map((r) => [r.id, r]));
