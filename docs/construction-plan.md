# Plmbr construction plan — following Geeurickx and the Weytjens course texts

Version 0.2 · 30 November 2026 · status: proposal for teacher review

## 0. How to read this plan

The harmonic spine follows **Emmanuel Geeurickx, *Functionele Harmonie* I–II**, in the order in which **Stephan Weytjens' Bachelor 1–2 course texts** (and the NVS course as taught in 2025–26) teach it. For every unit, the plan names:

- **Harmony**: content and exact source locations (Geeurickx printed pages; Weytjens chapter/file).
- **Rules to encode**: rule ids in `packages/rules` (existing ✅ or new ➕), including where sources disagree (→ profile option).
- **Task families**: the exercise formats the platform must support, taken from the sources' own practice.
- **Counterpoint and composition strands**: from the project proposal (applied counterpoint; Belkin ch. 1–3), running in parallel so the art song grows from the first week.
- **Platform**: features needed before the unit can be offered.
- **Exit**: when the unit counts as "built".

Two observations from Geeurickx's preface (p. VII–IX) shape the whole design:

1. *Harmony as three forces*: vertical structure (stacking in thirds), horizontal connection (seconds → melodic lines), functional direction (fifths → cadence and modulation). The feedback engine is organised the same way: **vertical**, **connection/melodic** and **functional/task** checks.
2. *No figured bass*: Geeurickx omits figures on purpose to stimulate the student's own invention, and lets the teacher add a figure "here and there" when a student is stuck. Plmbr turns that into a **hint ladder**: (1) where to look → (2) a figure or Roman numeral for that chord → (3) the rule and its rationale → (4) one verified connection from a solver solution. Exam mode disables the ladder.

Geeurickx also introduces simple figuration (p. 40 ff.) and chromatic alteration (p. 17) early "to develop a supple musical way of writing", and leaves out the diminished triad on VII as an independent root-position chord. The plan keeps both choices.

## 1. Overview

| Unit | Stage | Harmony (Geeurickx) | Weytjens / NVS | Platform status |
|---|---|---|---|---|
| U1 | B1 S1 | Primary triads I–IV–V in root position (p. 1–13) | *Triad in Root Position* §I–II.1; NVS Sep–Oct "opfrissen basisregels" | **available** (strict profile) |
| U2 | B1 S1 | Harmonizing sopranos; cadences (p. 20–23) | NVS Nov "sopraan met hoofdgraden" (G31–40) | **available** |
| U3 | B1 S1 | Modulation with primary triads; chromatic alteration (p. 14–19) | NVS Sep–Oct "modulatie met I-IV-V"; "zonnestelsel van de tonaliteit" | planned |
| U4 | B1 S1 | Secondary triads II, VI, III (p. 25–30) | *Root Position* §II.2–3; NVS "intro nevengraden" | **available** (B1 profile) |
| U5 | B1 S1 | Sopranos + modulations with secondary triads (p. 31–37) | NVS Dec exercises, Jan trial exams | planned |
| U6 | B1 S2 | The sixth chord; sixth positions through figuration (p. 39–45) | *The Sixth Chord* ch. 1–2 | partial (doubling rule) |
| U7 | B1 S2 | Sixth chords of I, IV, V; to root position (p. 46–49) | ch. 3 (I6–IV, V6–I, IV6–V, IV6–V64) | planned |
| U8 | B1 S2 | Sixth chords on IV and II; VII6 (p. 50–53) | ch. 4 (II6, Neapolitan), ch. 5 (VII6) | planned |
| U9 | B1 S2 | Consecutive sixth chords (p. 54–55) | ch. 6 (passing), ch. 7 (consecutive) | planned |
| U10 | B1 S2 | Sopranos with sixth chords; first secondary dominants; modulation (p. 56–66) | NVS Mar–Apr trial exams | planned |
| U11 | B2 S1 | Six-four chords (p. 67–74) | B2 01–02 six-four guidelines/summary | planned |
| U12 | B2 S1 | Dominant seventh, root position (p. 75–80) | B2 03 V7; NVS B2 Ch2 (exercises "src VWW") | planned |
| U13 | B2 S1 | V7 inversions; passing chords (p. 81–88) | B2 04–05 V7 inversions | planned |
| U14 | B2 S1 | Secondary dominants; modulation (p. 89–100) | B2 06–07; NVS B2 Ch3 incl. *song constructions* | planned |
| U15 | B2 S2 | Sevenths on other degrees; II7/II65 (II p. 1–30) | B2 08 II65 | planned |
| U16 | B2 S2 | Dominant-function sevenths, dim7, ninths (II p. 31–64) | Cornelis Deel IV–V | planned |
| U17 | B2 S2 | Chromatic harmony: Neapolitan, augmented sixth (II p. 65–90) | Cornelis Deel V (S+ / gealtereerde DD) | planned |

Milestones: **A** after U5 (two-phrase miniature: two-part reduction + SATB realization), **B** after U10 (phrase with first inversions and an expressive dominant), **Final song** across U14–U17.

## 2. Units in detail

### U1 — Primary triads in root position
**Harmony.** Scale degrees and functions (tonal notes I–IV–V as the poles of the two tetrachords and the centre of the circle of fifths, p. 1–3); ranges S c'–a'', A g–d'', T c–g', B F–d' (p. 3; slightly wider for instrumental settings, p. 4); root doubling, close/open/mixed position, octave limit S–A and A–T, no crossing (p. 4–5); motion types; no augmented 4th (major) / augmented 2nd (minor) in one voice (p. 5–6). Function: I at rest, IV and V as negative and positive poles; V–IV forbidden; IV–V–I as the ideal cadence (p. 7–8). Connections: fifth progressions keep the common tone and move the other voices to the nearest tones; IV–V always in contrary motion; strict application doubles the root automatically and avoids parallels (p. 8–9). Change of position on a repeated/held bass (p. 9–10), alternative connections at a well-judged moment (p. 11–12), ending the soprano on the tonic (p. 13).
Weytjens adds: functional progressions table, voice overlap, leading tone must resolve in the upper voice (not obligatory in alto/tenor), similar motion of all voices avoided except final V–I, contrary fifths/octaves count as parallels.

**Rules.** ✅ `voice.range`, `voice.crossing`, `voice.spacing`, `voice.overlap`, `chord.membership`, `chord.minor-leading-tone`, `chord.complete`, `chord.doubling`, `chord.leading-tone-doubled`, `motion.parallel-fifths-octaves` (incl. contrary), `motion.hidden-outer`, `motion.all-similar`, `connection.fifth`, `connection.second` (judged against the nominal root step), `progression.v-iv`, `melodic.leading-tone`, `melodic.augmented`, `melodic.diminished`, `melodic.large-leap`, `melodic.inner-smooth`, `cadence.final-tonic`.
**Profile conflict →** inner-voice leading tone: Geeurickx/test-case strict "rises" vs. Weytjens/Kemme "free in inner voices" → `innerLeadingTone`. Alternative connections: strict = warning, B1 = accepted alternative → `connections`.
Final 2→1 soprano over V–I: Geeurickx p. 13 and Kemme sheet 3 permit a free final connection / tripled root → encoded as a final-cadence exception.

**Task families.** (a) Given bass + numerals, first chord as model (Geeurickx ex. 1 format). (b) Unfigured given bass with breath marks (ex. 2–5 format). (c) Write all positions of a chord (voicing drill, Geeurickx p. 2, 4; Van Wuytsewinkel ch. 1). (d) Identify close/open/mixed position.
**Counterpoint.** Outer voices as a two-part frame: consonance, contrary/oblique motion; sing the bass.
**Composition.** Invent a 2-bar motive over I–V–I; speak a two-line text and mark the stresses (Belkin ch. 1 and ch. 3).
**Platform.** ✅ Workshop, strict profile, solver, NL/EN. ➕ voicing drill widget; ➕ "position" label (eng/wijd/gemengd) on each chord.
**Exit.** Teacher signs off the strict profile; 10+ exercises (major/minor, 2/2, 3/4, 4/4); golden tests for each rule.

### U2 — Harmonizing sopranos; cadences
**Harmony.** Rhythm and harmony go together: the light beat asks for a tension chord, the strong beat for its resolution; two notes in one rhythmic cell never share a chord (no syncopated harmony). First analyse the melody: phrases, antecedent/consequent, arsis/thesis (p. 20–21). Cadences with primary triads: perfect (IV–V–I, indispensable at the end), plagal (as extension or provisional close), half (on V via IV–V or I–IV–V; on IV) (p. 22–23).
**Rules.** ✅ as U1. ➕ `rhythm.syncopated-harmony` (same chord across light→strong in one cell), ➕ `cadence.phrase-end` (phrase-end chord must form a cadence type matching the student's phrase analysis).
**Task families.** (a) Given soprano (Geeurickx/NVS G31–40 format). (b) **Analysis first**: mark phrase ends, cadence types and arsis/thesis on the melody before writing (Geeurickx's required preparation). (c) Two bass lines under one melody — compare.
**Counterpoint.** Melodic autonomy of the outer voices; bass contour.
**Composition.** The same motive with a half and a perfect cadence (period).
**Platform.** ✅ given-soprano tasks, numeral labelling. ➕ melody-annotation layer (phrase brackets, cadence labels, accents).
**Exit.** Analysis step graded; 8+ soprano tasks.

### U3 — Modulation with primary triads (the "solar system" of tonality)
**Harmony.** Modulation as a shift of functions in the circle of fifths; pivot chord (scharnierakkoord) + cadence (IV–V–I, I–IV–V, V–I–IV–I) to confirm; neighbouring keys and one step further (IV↔V mutation); chromatic alteration of a third in the same voice (no cross-relation); chained modulations to distant keys (p. 14–19). Joost's *zonnestelsel* drawings (levels of attraction around I) and Geeurickx's own image of a solar system (p. 25) become an interactive theory view.
**Rules.** ➕ `modulation.pivot` (pivot chord functions in both keys), ➕ `modulation.confirmed` (cadence in new key), ➕ `chromatic.same-voice` (cross-relation), ➕ local-key labels per slice in the model.
**Task families.** Given bass with key-change marks (I = IV, V = I …) as in Geeurickx model exercises 20–21; modulating soprano.
**Composition.** Two phrases in two keys; colour contrast.
**Platform.** ➕ local key per slice; ➕ pivot notation "I=IV"; ➕ interactive solar-system diagram.

### U4 — Secondary triads II, VI, III
**Harmony.** Two principles: tonal direction (attraction to I decreases with distance on the circle of fifths: II strong, VI weaker, III almost neutral) and third relationship (each secondary triad a minor third below its primary). Allowed connections: following the tonal direction; primary → its secondary (I–VI, IV–II, rarely V–III); substitution (VI–V for I–V, II–V for IV–V …) (p. 25–27). Connection rules by root relation: fifth (as U1; II–V preferably descending, in minor with contrary motion to avoid the augmented 2nd), second (only IV–V and V–VI are hard rules; V–VI: leading tone rises in parallel thirds with the bass, VI doubles its third), third (two common tones, one voice by step; after VI 3/3 only one common tone) (p. 27–30).
Weytjens: III as tonic prolongation (I–III–IV, soprano 1–7–6) or dominant prolongation (V–III–VI); common patterns I–IV–II–V–I, I–VI–IV–V–I, I–VI–II–V–I; progressions as style markers.
**Rules.** ✅ `connection.third`, V–VI doubling and leading tone. ➕ `progression.weak` (suggestion: rising thirds outside I–III–IV, descending seconds other than VI–V), ➕ `progression.secondary-chain` (avoid long chains of secondary triads, Geeurickx p. 25).
**Profile conflict →** Van Camp p. 4 admits a descending inner leading tone in V–vi (major) → future profile option.
**Task families.** Given bass + numerals; unfigured bass; reharmonize a U2 melody with II and VI.
**Composition.** Motivic reharmonization: three harmonizations of one motive, classify the audible difference (Belkin fig. 1.2).
**Exit.** Teacher decides the default for V–VI in major.

### U5 — Sopranos and modulations with secondary triads
**Harmony.** Secondary triads "suspend" the middle of a melody; cadences keep primary functions on the last two chords, the antepenult may be secondary (II–V–I); half cadence II–V; broken cadence V–VI (not definitive; often precedes a perfect cadence); modulation to the six related keys by pivot chords that switch secondary ↔ primary function; second relations (major → minor on the leading tone, minor → major on II) (p. 31–37).
**Rules.** ➕ `cadence.final-primary` (last two chords primary functions), ➕ `cadence.broken` recognition.
**Milestone A.** Two-phrase miniature with a two-part reduction and a valid SATB realization.

### U6 — The sixth chord; sixth positions through figuration
**Harmony.** First inversion; doubling preference by tonal degrees IV–I–V–II, avoid VI, III, VII (Weytjens ch. 1; Geeurickx p. 39–40); free voicings within octave limits; shifting the bass I–I6–I for melodic bass and stronger pull (Weytjens ch. 2, Bach "Buß und Reu"). Geeurickx p. 40–45: sixth positions arising from figuration — passing note, neighbour note, suspension, échappée (afspringende noot), appoggiatura, anticipation; parallel fifths through figuration: allowed only when one fifth is not a real chord tone or the fifths fall on light beats after the attack.
**Rules.** ✅ `chord.doubling` (sixth chords). ➕ ornament layer: `ornament.passing`, `ornament.neighbour`, `ornament.suspension` (prepared, resolves down by step), `ornament.appoggiatura`, `ornament.anticipation`; ➕ parallels evaluated on structural notes with ornament exceptions.
**Platform.** ➕ two-layer editing (structural + ornament) with rhythmic subdivision; ➕ ornament labels (P, N, S, App., Ant.).

### U7 — Sixth chord to root position
**Harmony.** Fifth progressions I6–IV, V6–I: common tone to the fifth of the root-position chord, octave in contrary motion, bass to the third by 6–3 or parallel thirds; V65 as neighbour chord and passing seventh; IV6–V with tonic doubled, parallel thirds and contrary octave/fifth; IV6–V64 with root doubled, parallel sixths in the outer voices, the fourth prepared; covered fifths/octaves: avoid between outer voices, acceptable between bass and tenor (Weytjens ch. 3 §A–C; Geeurickx p. 46–49).
**Rules.** ➕ `connection.sixth-to-root`, ➕ `connection.iv6-v`, ✅ `motion.hidden-outer` (refined: inner voices allowed).
**Composition.** A phrase in which V6 increases the pull towards I (Edelweiss / Grieg examples as listening models).

### U8 — II6 and VII6 (and the Neapolitan as preview)
**Harmony.** II6 as principal subdominant before V (more frequent than IV–V); bass (4th degree) usually doubled with complete contrary motion, or root doubled with partial contrary motion; VI–II6–V; II6 before the cadential 6/4 (parallel fifths with a non-chord fourth accepted, Beethoven); Neapolitan sixth (♭II6) in minor, contrary motion to V, diminished third to the leading tone (Weytjens ch. 4). VII6 as V substitute (IV–VII6–I for II–V–I), bass doubled with full contrary motion or 4th degree doubled (never leading tone in the tenor then); plagal VII6–VI (Weytjens ch. 5). Geeurickx p. 50–53: IV6 functionally dominates II; II6 seen as V7 without root.
**Profile conflict →** Geeurickx "IV6 rather than II6" reading vs. Weytjens "II6 as the principal subdominant": labelling profile, both analyses accepted.
**Rules.** ➕ `doubling.vii6`, ➕ `resolution.diminished-fifth`, ➕ `connection.ii6-v`.

### U9 — Passing and consecutive sixth chords
**Harmony.** Passing sixth chords bridging descending thirds (I–(V6)–VI, IV–(I6)–II; minor: unraised 7th in passing V6); continuous descending bass I–V6–VI–III6–IV–I6 (Pachelbel/"Streets of London"); parallel sixth chords: sixths above thirds (except VII6), fourth voice in contrary motion or leaping in the same direction; tetrachords V–(IV6)–V6–I, I–(VII6)–I6–IV, II–(I6)–II6–V (Weytjens ch. 6–7; Geeurickx p. 54–55: bass scale harmonized with I–V–I support points and sliding sixth chords).
**Rules.** ➕ `parallel.sixth-chords` (sixths on top), ➕ passing-chord function analysis (prolongation brackets: functions viewed "in a broader perspective").

### U10 — Sopranos with sixth chords; first secondary dominants
**Harmony.** Each phrase a closed harmonic whole; antecedent starts on a root-position triad; arsis on sixth chords, thesis in a cadence; avoid too many consecutive sixth chords (p. 56–58). Secondary dominants (tussendominanten) as inserted chords on a light beat, usually as sixth chord resolving to its tonic; to V (dominant of the dominant), II, VI; never double the new leading tone; chromatic alterations in the same voice (p. 60–61); modulation with sixth chords (p. 62–66).
**Rules.** ➕ applied chords in vocabulary (`V6/V` …), ➕ `applied.leading-tone-doubled`, ✅ `chromatic.same-voice` (from U3).
**Milestone B.** Developed phrase with first inversions and an expressive dominant, plus independently shaped melody and bass.

### U11 — Six-four chords
**Harmony.** Cadential 6/4 (on the strong beat, bass doubled, fourth prepared by common tone or step, resolves to 5/3 — labelled V64 rather than I64, Weytjens B2 01); passing 6/4 (I–V64–I6, IV–I64–IV6); pedal/neighbour 6/4 (I–IV64–I, V–I64–V). Geeurickx p. 67–74.
**Rules.** ➕ `six-four.type` (must be cadential, passing or pedal), ➕ `six-four.cadential-metre`, ➕ `six-four.approach` (no leap to the fourth).

### U12 — Dominant seventh in root position
**Harmony.** V7 as bifunctional chord (V + IV); prepared sevenths after IV/II, struck sevenths after I/VI (preferably by step); never double third or seventh; complete V7 → incomplete I, incomplete V7 (root doubled, no fifth) → complete I; V7–VI always complete; seventh descends, leading tone rises (Geeurickx p. 75–80; Weytjens B2 03; Kemme sheet 11). NVS B2 Ch2 exercises are adapted from Van Wuytsewinkel.
**Rules.** ➕ `seventh.resolution`, ➕ `seventh.preparation`, ➕ `v7.completeness`.

### U13 — V7 inversions; passing seventh chords
**Harmony.** V65, V43, V2: usually complete, seventh and leading tone never omitted or doubled; resolution only to I; V43 irregular resolution to I6 with sliding sixths; pedal notes over V; covered fifths only between upper voices (Geeurickx p. 81–88; Weytjens B2 04–05).

### U14 — Secondary dominants and modulation
**Harmony.** TD to V (DD), IV (plagal colour), II (major keys), VI; chains of dominant sevenths with chromatic descent; irregular resolution of a seventh for logical voice leading; modulation via V7 (Geeurickx p. 89–100; Weytjens B2 06–07: DD/TD labels). NVS B2 Ch3 already contains *song constructions* (Liedschets, song kickstart): the composition strand plugs in here.
**Composition.** Song draft: set one stanza with a modulation to the dominant.

### U15–U17 — Deel II
Sevenths on other degrees and II65 (U15, Geeurickx II p. 1–30; Weytjens B2 08); dominant-function sevenths, diminished sevenths and ninths (U16, II p. 31–64; Cornelis Deel IV–V); chromatic harmony: chromatic triads/sixth chords, Neapolitan, augmented sixth (U17, II p. 65–90; Cornelis Deel V "gealtereerde DD / S+").
**Composition.** Final art song (1–3 min) with drafts, recording or simulation, and reflection.

## 3. Cross-cutting strands

**Applied counterpoint** (from the proposal; Gauldin 18th-c., Schubert *Modal Counterpoint*, de la Motte *Kontrapunkt*): note-against-note outer voices (U1–U2) → bass as melody (U5–U6) → species-inspired rhythmic independence with ornaments (U6–U9) → suspensions and dissonance treatment (U11–U15) → imitation and voice/piano dialogue (U14–U17). Profiles carry the stylistic context, so species restrictions are not applied to song writing.

**Composition** (Belkin ch. 1–3): motive (contrast, variants, perceptual distance 1–5) → phrase (trajectory, culmination, punctuation) → singing (text first: stress, contour, tessitura, breath). Four pathways (harmony-first, motive-first, text-first, repertoire-first) as in the proposal.

**Listening and analysis**: every unit has a listening model (the Weytjens chapters already cite Bach chorales, Mozart, Beethoven, Grieg, Schumann, Brahms; Van Wuytsewinkel adds pop/folk literature with chord symbols); analysis tasks label numerals and connection types in short excerpts.

## 4. Build order (platform)

1. **Now (done):** U1, U2, U4 exercise families in the Four-Part Workshop; strict and B1 profiles; solver; NL/EN.
2. **Next:** MuseScore/MusicXML import for tasks (re-use NVS OPSTART `.mxl`); U3 local keys and pivots; melody annotation (U2 analysis step); hint ladder level 2 (figures).
3. **Then:** ornament layer (U6), sixth-chord connection rules (U7–U9), applied chords (U10).
4. **Pilot "From three chords to a song"** (proposal §16–17) runs in parallel from step 2: monody → duo → harmony → elaboration → art song, using only U1–U2 vocabulary.
5. **B2 units** (U11–U17) after the pilot evaluation.

## 5. Open decisions for the teacher

1. Default profile for B1: strict Geeurickx or flexible Weytjens? (affects inner leading tone, alternative connections)
2. V–VI in major: allow Van Camp's descending inner leading tone as an option?
3. Ranges: Geeurickx (B to D4) or Weytjens (B to C4, A to C5) — or instrument-specific ranges, since NVS exercises are set for wind and brass quartets?
4. II6 vs IV6 labelling convention (Geeurickx reads IV6 as IV; Weytjens treats II6 as principal subdominant).
5. Which NVS `.mxl` tasks may be imported as course content (rights and versions).
