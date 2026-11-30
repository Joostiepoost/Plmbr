# Source concordance

Status of the reference library used for Plmbr: access, reading depth, role in the platform. Updated 30 Nov 2026.
"Depth" is honest: **deep** = read in full (prose) and encoded where relevant; **partial** = structure/opening chapters read; **indexed** = text extracted (OCR if needed) and searchable, not yet worked through.

No textbook exercises or score extracts are copied into the platform. Exercises are original; rules cite page locations.

| # | Source | Access | Text layer | Depth (30 Nov) | Role |
|---|---|---|---|---|---|
| 1 | **Geeurickx, *Functionele Harmonie* I–II** (204 pp.) | Drive + OneDrive | scan → OCR (nld) | **deep** for Deel I prose (p. VII–100), examples sampled visually; Deel II indexed (headings) | Harmonic spine of the construction plan; strict profile |
| 2 | **Weytjens — B1 *Triad in Root Position*** (11 pp.) | Drive (Theory bach1) | text | **deep** | B1 profile, connection rules, III functions, progression patterns |
| 3 | **Weytjens — B1 *The Sixth Chord* ch. 1–7 + summaries** (NL+EN) | Drive | text | **deep** | Units U6–U9 |
| 4 | **Weytjens — B2 six-four, V7, V7 inversions, secondary dominants, II65** | Drive (Theory bach2) | text / notation sheets | deep (six-four); sheets: labels only | Units U11–U15 |
| 5 | Weytjens — assignments B1 (SEM1 1–14, SEM2 1–4), B2 | Drive | notation PDFs | indexed (titles) | Task-family models |
| 6 | **NVS OPSTART 2025–26 (Joost's course folder)** | OneDrive AP | `.mscz/.mxl/.pdf` | partial: structure + selected tasks (G31–40, basisregels, tonal "solar system" schemas) | Real sequencing of the course; MusicXML import target |
| 7 | Van Camp, *Harmony I* 2024–25 (70 pp.); *Harmony 2/3* | Drive + OneDrive | text | partial (contents; p. 4–12 via proposal) | Historical perspective; V–vi alternative; contrary fifths |
| 8 | Kemme, *Classical Harmony I*, sheets 1–12 | Drive | text | **deep** | Final-cadence exception, V7 voicings, sixth-chord doubling |
| 9 | Van Puymbroeck, *Basisleerstof drieklanken* | Drive | text | partial (§1–2) | Root-position basics |
| 10 | Verbeke, *Compendium Harmonie* (393 pp.) | Drive + OneDrive | text | partial (front matter) | Standaarden/models; ornament theory (to be worked through for U6, U9) |
| 11 | Van Wuytsewinkel, *Harmonieleer* (120 pp.) | OneDrive AP (Temp Plmbr) | scan → OCR (nld) | indexed | Practical harmony with pop/folk literature and chord symbols; source of NVS B2 V7 exercises |
| 12 | Cornelis, *Harmoniseren op papier* (theory) | Drive | text | partial | Basics, scales/keys |
| 13 | Cornelis, *Deel 4–6 Theorie* (121 pp.) | OneDrive AP | slides → OCR (nld) | indexed | All sevenths, ninths, augmented sixth, pedal (U15–U17) |
| 14 | Senden, *Elementa 1* (EN) | Drive | text | partial (preface) | Analysis→synthesis approach |
| 15 | IJzerman, *Harmony, Counterpoint, Partimento* (OUP 2018) | Drive | text | partial (front) | Partimento/schemata; keyboard realization (later) |
| 16 | Gauldin, *Harmonic Practice in Tonal Music* (700 pp.) | OneDrive AP | scan → OCR (eng) | indexed | English reference; part-writing summaries |
| 17 | Gauldin, *18th-Century Counterpoint* | Drive | text | partial | Counterpoint strand |
| 18 | Gauldin, *16th-Century Counterpoint* | OneDrive AP | scan → OCR (eng) | indexed | Species basics (optional) |
| 19 | P. Schubert, *Modal Counterpoint* | OneDrive AP | scan → OCR (eng) | indexed | Species basics (optional) |
| 20 | de la Motte, *Harmonielehre* / *Kontrapunkt* | Drive | text | partial (blurbs) | Style-historical framing |
| 21 | **Belkin, *Musical Composition: Craft and Art*** | Drive + OneDrive | text | partial (ch. 1–3 via proposal) | Composition strand (motive, phrase, singing) |
| 22 | **Project proposal v0.1** (22 pp.) | upload | text | **deep** | Baseline for the working doc |

## Encoded so far (rule → source)
See `packages/rules/src/catalogue.ts`: every rule lists its source locations. Profiles (`profiles.ts`) document where sources disagree:

| Question | Geeurickx / test case | Weytjens | Others | Profile switch |
|---|---|---|---|---|
| Leading tone in an inner voice, V–I | must rise | free in alto/tenor | Kemme: may fall to 5 in complete V7 | `innerLeadingTone` |
| Alternative fifth/third connections | allowed "at a well-judged moment" (main rule preferred) | three accepted patterns | — | `connections` strict/flexible |
| Final V–I with soprano 2→1 | free final connection (p. 13) | — | Kemme: tripled root | final-cadence exception |
| Leading tone in an inner voice of the **final** V–I | (strict: must rise) | free in inner voices | Kemme sheet 11: may fall to 5; teacher rule R-001 | falls to the fifth = accepted in every profile, alto or tenor (teacher, 30 Nov 2026) |
| V–VI in major, inner leading tone | rises | always rises | Van Camp p. 4: may descend | planned option |
| Ranges | S C4–A5, A G3–D5, T C3–G4, B F2–D4 | A G3–C5, B E2–C4 | VWW: T–B up to a 13th | `ranges` per profile |
| II6 vs IV6 reading | IV6 dominates (IV function) | II6 = principal subdominant | — | labelling profile (planned) |

## Next reading packages
1. Verbeke: ornament theory and *standaarden* → U6, U9 rule catalogue.
2. Geeurickx Deel II prose → U15–U17.
3. Van Camp *Harmony I* p. 4–20 in full → historical profile.
4. Belkin ch. 1–3 in full → motive/phrase/singing labs.
5. Gauldin/Schubert counterpoint → two-part lab rules.
