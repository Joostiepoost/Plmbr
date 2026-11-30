import type { L10n, SourceRef } from "@plmbr/rules";

export type Stage = "B1-S1" | "B1-S2" | "B2-S1" | "B2-S2";

export interface Unit {
  id: string;
  stage: Stage;
  title: L10n;
  harmony: L10n;
  counterpoint: L10n;
  composition: L10n;
  sources: SourceRef[];
  /** Rule profile that governs this unit's written exercises. */
  profile?: string;
  /** What the platform supports today. */
  status: "available" | "partial" | "planned";
}

const t = (en: string, nl: string): L10n => ({ en, nl });

/**
 * Construction plan, unit by unit. Harmonic order follows Geeurickx, Functionele Harmonie I–II
 * and the Bachelor 1–2 progression in Stephan Weytjens' course texts (as used in the NVS course);
 * the counterpoint and composition strands follow the project proposal (Belkin chs. 1–3).
 * See docs/construction-plan.md for the full rationale, exercise families and exit criteria.
 */
export const UNITS: Unit[] = [
  {
    id: "U1",
    stage: "B1-S1",
    title: t("Primary triads in root position", "Hoofdakkoorden in grondligging"),
    harmony: t("I, IV, V in major and minor; doubling, spacing, ranges; fifth and second connections; change of position.", "I, IV, V in majeur en mineur; verdubbeling, ligging, omvang; kwint- en secondeverbindingen; positiewijziging."),
    counterpoint: t("Outer voices as a two-part frame: contrary/oblique motion, consonances.", "Buitenstemmen als tweestemmig kader: tegen- en zijdelingse beweging, consonanten."),
    composition: t("A 2-bar motive over I–V–I; speak and mark a two-line text.", "Een motief van 2 maten op I–V–I; een tekst van twee regels uitspreken en markeren."),
    sources: [
      { source: "geurickx-1", loc: "p. 1–13 (inleidende begrippen; hoofdakkoorden A–C)" },
      { source: "weytjens", loc: "Triad in Root Position §I–II.1" },
      { source: "van-puymbroeck", loc: "§1–2" },
      { source: "kemme", loc: "sheets 1–3" },
    ],
    profile: "geurickx-strict",
    status: "available",
  },
  {
    id: "U2",
    stage: "B1-S1",
    title: t("Harmonizing a soprano; cadences", "Sopranen harmoniseren; cadensen"),
    harmony: t("Rhythm and harmony (arsis/thesis), phrase structure, perfect/half/plagal cadence with I–IV–V.", "Ritme en harmonie (arsis/thesis), zinsbouw, volmaakte/halve/plagale cadens met I–IV–V."),
    counterpoint: t("Compare two bass lines under one melody; melodic autonomy of the outer voices.", "Twee baslijnen onder één melodie vergelijken; melodische zelfstandigheid van de buitenstemmen."),
    composition: t("Same motive with a half and a perfect cadence (antecedent–consequent).", "Hetzelfde motief met een halve en een volmaakte cadens (voorzin–nazin)."),
    sources: [{ source: "geurickx-1", loc: "p. 20–23" }],
    profile: "geurickx-strict",
    status: "available",
  },
  {
    id: "U3",
    stage: "B1-S1",
    title: t("Modulation with primary triads", "Modulatie met hoofdakkoorden"),
    harmony: t("Pivot chord (scharnierakkoord), neighbouring and more distant keys, chromatic alteration in the same voice; the 'solar system' of tonality.", "Scharnierakkoord, naburige en verdere toonaarden, chromatische wijziging in dezelfde stem; het 'zonnestelsel' van de tonaliteit."),
    counterpoint: t("Keep outer voices coherent through a key change.", "Buitenstemmen coherent houden doorheen een toonaardwisseling."),
    composition: t("Two phrases in two keys; contrast of colour.", "Twee zinnen in twee toonaarden; kleurcontrast."),
    sources: [{ source: "geurickx-1", loc: "p. 14–19" }],
    profile: "geurickx-strict",
    status: "planned",
  },
  {
    id: "U4",
    stage: "B1-S1",
    title: t("Secondary triads II, VI, III", "Nevenakkoorden II, VI, III"),
    harmony: t("Fifth, second and third progressions; V–VI with doubled third; VI–IV after VI 3/3; III as tonic or dominant prolongation.", "Kwint-, seconde- en tertsverbindingen; V–VI met verdubbelde terts; VI–IV na VI 3/3; III als tonica- of dominantverlenging."),
    counterpoint: t("Alternative counterlines; motivic reharmonization.", "Alternatieve tegenlijnen; motivische herharmonisatie."),
    composition: t("Reharmonize the U2 phrase with II and VI; compare.", "De zin uit U2 herharmoniseren met II en VI; vergelijken."),
    sources: [
      { source: "geurickx-1", loc: "p. 25–30" },
      { source: "weytjens", loc: "Triad in Root Position §II.2–3" },
    ],
    profile: "weytjens-b1",
    status: "available",
  },
  {
    id: "U5",
    stage: "B1-S1",
    title: t("Sopranos and modulations with secondary triads", "Sopranen en modulaties met nevenakkoorden"),
    harmony: t("Secondary triads on the antepenult, broken cadence V–VI, half cadence II–V; modulation to relative keys.", "Nevenakkoorden op de antepenultième, gebroken cadens V–VI, halve cadens II–V; modulatie naar verwante toonaarden."),
    counterpoint: t("Bass as a melody: contour and climax.", "De bas als melodie: contour en hoogtepunt."),
    composition: t("Milestone A: two-phrase miniature with two-part reduction and SATB realization.", "Mijlpaal A: miniatuur van twee zinnen met tweestemmige reductie en SATB-realisatie."),
    sources: [{ source: "geurickx-1", loc: "p. 31–37" }],
    profile: "weytjens-b1",
    status: "planned",
  },
  {
    id: "U6",
    stage: "B1-S2",
    title: t("The sixth chord; shifting the bass", "Het sextakkoord; verplaatsing van de bas"),
    harmony: t("First inversion, doubling of tonal degrees, flexible voicings; I–I6–I; figuration creating sixth positions.", "Eerste omkering, verdubbeling van tonale noten, vrije liggingen; I–I6–I; figuraties die sextliggingen scheppen."),
    counterpoint: t("Passing, neighbour, suspension, appoggiatura, anticipation in one voice.", "Doorgangsnoot, omspeling, vertraging, appoggiatuur, anticipatie in één stem."),
    composition: t("Rewrite a bass to improve its contour, then fill the inner parts.", "Een bas herschrijven voor een betere contour en dan de binnenstemmen invullen."),
    sources: [
      { source: "weytjens", loc: "Sixth chord ch. 1–2" },
      { source: "geurickx-1", loc: "p. 39–45 (sextintervallen, figuraties)" },
    ],
    profile: "sixth-chords",
    status: "partial",
  },
  {
    id: "U7",
    stage: "B1-S2",
    title: t("Sixth chord to root position", "Van sextakkoord naar grondligging"),
    harmony: t("I6–IV, V6–I, V65 preview; IV6–V and IV6–V64; covered fifths/octaves.", "I6–IV, V6–I, V65 als vooruitblik; IV6–V en IV6–V64; bedekte kwinten/octaven."),
    counterpoint: t("Contrary motion plus common tone; parallel sixths in the outer voices.", "Tegenbeweging plus liggende noot; parallelle sexten in de buitenstemmen."),
    composition: t("A phrase where V6 sharpens the pull towards I.", "Een zin waarin V6 de spanning naar I vergroot."),
    sources: [
      { source: "weytjens", loc: "Sixth chord ch. 3" },
      { source: "geurickx-1", loc: "p. 46–49 (sextakkoorden van de hoofdakkoorden)" },
    ],
    profile: "sixth-chords",
    status: "planned",
  },
  {
    id: "U8",
    stage: "B1-S2",
    title: t("II6 and VII6", "II6 en VII6"),
    harmony: t("II6 as principal subdominant before V; Neapolitan sixth (preview); VII6 as dominant substitute and plagal VII6–VI.", "II6 als belangrijkste subdominant voor V; Napolitaans sextakkoord (vooruitblik); VII6 als dominantvervanger en plagaal VII6–VI."),
    counterpoint: t("Diminished fifth resolving inward; partial contrary motion.", "Verminderde kwint die naar binnen oplost; gedeeltelijke tegenbeweging."),
    composition: t("Cadence variants: IV–V vs II6–V; listen and compare.", "Cadensvarianten: IV–V vs II6–V; beluisteren en vergelijken."),
    sources: [
      { source: "weytjens", loc: "Sixth chord ch. 4–5" },
      { source: "geurickx-1", loc: "p. 50–53" },
    ],
    status: "planned",
  },
  {
    id: "U9",
    stage: "B1-S2",
    title: t("Passing and consecutive sixth chords", "Doorgaande en opeenvolgende sextakkoorden"),
    harmony: t("Passing V6/I6 in descending thirds; fauxbourdon; parallel sixth chords with the sixths on top; fourth voice in contrary motion.", "Doorgaande V6/I6 in dalende tertsen; fauxbourdon; parallelle sextakkoorden met de sexten bovenaan; vierde stem in tegenbeweging."),
    counterpoint: t("Parallel thirds/sixths as a texture; foreground/background.", "Parallelle tertsen/sexten als textuur; voorgrond/achtergrond."),
    composition: t("Descending bass-line ground; motive over a sequence.", "Dalende baslijn; motief over een sequens."),
    sources: [
      { source: "weytjens", loc: "Sixth chord ch. 6–7" },
      { source: "geurickx-1", loc: "p. 54–55" },
    ],
    status: "planned",
  },
  {
    id: "U10",
    stage: "B1-S2",
    title: t("Sopranos with sixth chords; first secondary dominants", "Sopranen met sextakkoorden; eerste tussendominanten"),
    harmony: t("Arsis on sixth chords, thesis in a cadence; secondary dominant as sixth chord (TD); chromatic alterations; modulation.", "Arsis op sextakkoorden, thesis in een cadens; tussendominant als sextakkoord (TD); chromatische wijzigingen; modulatie."),
    counterpoint: t("Bass and melody in dialogue.", "Bas en melodie in dialoog."),
    composition: t("Milestone B: developed phrase with first inversions and an expressive dominant.", "Mijlpaal B: uitgewerkte zin met sextakkoorden en een expressieve dominant."),
    sources: [{ source: "geurickx-1", loc: "p. 56–66 (sopranen, chromatismen, modulaties)" }],
    status: "planned",
  },
  {
    id: "U11",
    stage: "B2-S1",
    title: t("Six-four chords", "Kwart-sextakkoorden"),
    harmony: t("Cadential (V64, strong beat, doubled bass, prepared fourth), passing and pedal six-four chords.", "Cadentieel (V64, zware tel, gedubbelde bas, voorbereide kwart), doorgaande en pedaal-kwartsextakkoorden."),
    counterpoint: t("Double suspension 6–5 / 4–3.", "Dubbele vertraging 6–5 / 4–3."),
    composition: t("Cadential expansion of a phrase ending.", "Cadentiële uitbreiding van een zinseinde."),
    sources: [
      { source: "weytjens", loc: "B2 01–02 (six-four)" },
      { source: "geurickx-1", loc: "p. 67–74" },
    ],
    status: "planned",
  },
  {
    id: "U12",
    stage: "B2-S1",
    title: t("Dominant seventh in root position", "Dominant septiemakkoord in grondligging"),
    harmony: t("Complete/incomplete V7, prepared and struck sevenths, resolution to I or VI.", "Volledig/onvolledig V7, voorbereide en aangeslagen septiemen, oplossing naar I of VI."),
    counterpoint: t("Dissonance preparation and resolution; tendency tones.", "Voorbereiding en oplossing van dissonanten; spanningstonen."),
    composition: t("Tension and release: two versions of a climax.", "Spanning en ontspanning: twee versies van een hoogtepunt."),
    sources: [
      { source: "weytjens", loc: "B2 03 (V7)" },
      { source: "geurickx-1", loc: "p. 75–80" },
      { source: "van-wuytsewinkel", loc: "V7 exercises (src VWW)" },
    ],
    status: "planned",
  },
  {
    id: "U13",
    stage: "B2-S1",
    title: t("V7 inversions and passing seventh chords", "Omkeringen van V7 en doorgaande septiemakkoorden"),
    harmony: t("V65, V43, V2; irregular resolutions of V43; pedal notes over V.", "V65, V43, V2; onregelmatige oplossingen van V43; pedaalnoten op V."),
    counterpoint: t("Inner-voice pedal; voice exchange.", "Pedaal in een binnenstem; stemruil."),
    composition: t("Accompaniment lab: from SATB to a piano figure.", "Begeleidingslab: van SATB naar een pianofiguur."),
    sources: [
      { source: "weytjens", loc: "B2 04–05" },
      { source: "geurickx-1", loc: "p. 81–88" },
    ],
    status: "planned",
  },
  {
    id: "U14",
    stage: "B2-S1",
    title: t("Secondary dominants and modulation", "Tussendominanten en modulatie"),
    harmony: t("DD (V/V), TD to IV, II, VI; chains of dominant sevenths; modulation via V7.", "DD (V/V), TD naar IV, II, VI; ketens van dominant septiemakkoorden; modulatie via V7."),
    counterpoint: t("Chromatic lines kept in one voice (no cross-relation).", "Chromatische lijnen in één stem (geen dwarsstand)."),
    composition: t("Song draft: set a stanza with a modulation to the dominant.", "Liedschets: een strofe toonzetten met modulatie naar de dominant."),
    sources: [
      { source: "weytjens", loc: "B2 06–07 (secondary dominants)" },
      { source: "geurickx-1", loc: "p. 89–100" },
    ],
    status: "planned",
  },
  {
    id: "U15",
    stage: "B2-S2",
    title: t("Seventh chords on other degrees (II7/II65)", "Septiemakkoorden op andere graden (II7/II65)"),
    harmony: t("Functional meaning and connection rules; II65 before V; prepared sevenths on I, IV, VI, III; sequences.", "Functionele betekenis en verbindingsregels; II65 voor V; voorbereide septiemen op I, IV, VI, III; sequensen."),
    counterpoint: t("Suspension chains (fourth species, tonal).", "Vertragingsketens (vierde species, tonaal)."),
    composition: t("Sequence from one motive; preserve identity.", "Sequens vanuit één motief; identiteit bewaren."),
    sources: [
      { source: "weytjens", loc: "B2 08 (II65)" },
      { source: "geurickx-1", loc: "Deel II p. 1–30 (septiemakkoorden op andere graden)" },
    ],
    status: "planned",
  },
  {
    id: "U16",
    stage: "B2-S2",
    title: t("Dominant-function sevenths and ninths", "Septiem- en none-akkoorden met dominantfunctie"),
    harmony: t("VII7, diminished seventh, secondary diminished sevenths, dominant ninth.", "VII7, verminderd septiemakkoord, verminderde tussendominanten, dominant none-akkoord."),
    counterpoint: t("Florid lines and complementary rhythm.", "Gebloemde lijnen en complementair ritme."),
    composition: t("Voice and piano texture: prosody, tessitura, dialogue.", "Stem en piano: prosodie, tessituur, dialoog."),
    sources: [{ source: "geurickx-1", loc: "Deel II p. 31–64 (dominantfunctie; none-akkoord)" }],
    status: "planned",
  },
  {
    id: "U17",
    stage: "B2-S2",
    title: t("Chromatic harmony and synthesis", "Chromatische harmonie en synthese"),
    harmony: t("Chromatic triads and sixth chords, Neapolitan, augmented sixth; modal mixture.", "Chromatische drieklanken en sextakkoorden, Napolitaans, vergroot sextinterval; modale menging."),
    counterpoint: t("Imitation and exchange between voice and piano.", "Imitatie en uitwisseling tussen stem en piano."),
    composition: t("Final art song: drafts, recording, critical reflection.", "Eindlied: schetsen, opname, kritische reflectie."),
    sources: [
      { source: "geurickx-1", loc: "Deel II p. 65–90 (chromatische harmonie)" },
      { source: "belkin", loc: "ch. 1–3" },
    ],
    status: "planned",
  },
];
