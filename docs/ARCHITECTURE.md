# Plmmr — software development & design strategy

Status: proposal v0.2 (30 Nov 2026). Decisions marked **[decided]** are implemented in this repository; **[proposed]** needs teacher/maintainer approval; **[later]** is deliberately deferred.

## 1. Principles

1. **The musical model is the product.** One symbolic score model (spelled pitches, voices, rational time, chord labels, text) feeds every view: SATB workshop, two-part counterpoint, motive lab, song studio. Rendering, playback and feedback are views on that model and can be replaced independently.
2. **Explainable, deterministic feedback.** Every message comes from a rule record with an id, rationale, source location and severity. No opaque scores. AI may *phrase* explanations from structured findings later, never decide them.
3. **Teacher-owned rule profiles.** Sources disagree (e.g. inner-voice leading tone in V–I; Van Camp's descending leading tone in V–vi). Disagreements are encoded as *profiles*, not silently resolved. The teacher chooses the profile per lesson.
4. **Multiple correct answers.** The validator accepts any realization that satisfies the profile; the solver proves that a task is solvable and offers *a* solution, explicitly "not the only one".
5. **Content as data.** Lessons, exercises, rules and curriculum live outside UI code, so teachers can author and review them — ideally straight from MuseScore.
6. **Small vertical slices.** Each release is a complete path (theory → write → hear → feedback → compare) for a narrow vocabulary, validated with real students before the vocabulary grows.

## 2. Language and stack

| Layer | Choice | Status | Why |
|---|---|---|---|
| Language | **TypeScript** everywhere | decided | Runs natively in every browser; one rule engine shared by client, server, tests and authoring tools; types catch musical-model mistakes (spelling vs. MIDI). |
| Monorepo | pnpm workspaces | decided | Engine packages are independent of the app and testable on their own. |
| UI | React 19 + Vite | decided | Mature, fast dev loop, large talent pool; no framework lock-in in the engine packages. |
| Notation (editing) | **VexFlow 5** (SVG) | decided | Fine-grained control for interactive SATB/two-part surfaces, colouring of single notes, overlays, MIT licence. |
| Notation (display/import) | **Verovio** (WASM, MusicXML/MEI) | later | Professional engraving for repertoire excerpts (Schubert, Brahms …) and previews of imported MusicXML. |
| Audio | Web Audio (additive synth) | decided | Zero dependencies, instant. |
| Audio (quality) | Sampled piano/choir (e.g. SFZ/soundfont via a small player) | proposed | Students should hear *timbre*, especially for the song studio. |
| Tests | Vitest (unit, golden, solvability) | decided | Every exercise is proven solvable in CI; every rule has positive/negative cases. |
| E2E | Playwright | proposed | Entry → check → feedback flows on desktop and tablet widths. |
| Analysis tooling | Python + music21 (offline) | proposed | Corpus calibration (e.g. Bach chorales) to measure false positives of rules; not shipped to the browser. |

Alternatives considered: **Python/music21 in the browser via Pyodide** (too heavy, slow start), **Rust→WASM engine** (unnecessary now; can be introduced behind the same API if performance ever matters), **OpenSheetMusicDisplay** (display-oriented, weaker for interactive editing), **abcjs** (ABC-centric model, weaker spelling/voice control).

## 3. Architecture

```
packages/
  music-core/   spelled pitch, intervals, keys, chords (Roman numerals, inversions, applied), score/slice model
  rules/        rule catalogue (+sources), profiles, analysis, checks (vertical/connection/melodic/task), solver
  content/      exercises (Geeurickx/Weytjens task formats), curriculum units, builders
apps/
  workshop/     Four-Part Workshop (first vertical slice; rebuild of the test-case app)
docs/           strategy, construction plan, source concordance, ADRs
```

Planned additions: `packages/musicxml` (import/export, MuseScore round-trip), `packages/audio`, `apps/lab` (integrated environment: theory library, counterpoint lab, motive/phrase lab, text & voice lab, accompaniment lab, song studio), `apps/teacher` (authoring, profiles, review).

### Rule engine layers (as in the proposal)
1. **Deterministic checks** — ranges, spacing, crossing, chord membership, doubling, parallels, augmented intervals …
2. **Contextual rules** — connection patterns per root relation (fifth/third/second), V–VI, leading-tone resolution, final-cadence exceptions, change of position over a static bass, profile-dependent severities.
3. **Interpretive feedback** — suggestions and "accepted alternative" explanations; later listening prompts and optional AI phrasing from structured facts.

Statuses: `error`, `warning`, `suggestion`, `alternative` (= accepted under the active profile, explained).

### Data model highlights
- Pitches keep **step + alter + octave** (G♯ ≠ A♭); MIDI is derived.
- Time is **rational** (fractions of a whole note), so tuplets and dotted rhythms never drift.
- The structural layer (SATB slices) is separate from elaborated surfaces (ornaments, piano figuration, vocal line); surfaces link to slices by onset so SATB checks are never applied blindly to an arpeggio.

## 4. Content authoring strategy
- **Now:** exercises as typed data (`packages/content/src/exercises.ts`), all original, each verified solvable.
- **Next [proposed]:** MuseScore → MusicXML import. The teacher writes a task in MuseScore exactly as today (the NVS OPSTART folder already holds `.mscz/.mxl` tasks such as *B1 – G31-40*); voices with notes become *given*, empty voices become *to fill*, lyrics become text, staff text becomes instructions. This reuses the existing material and keeps the teacher in a familiar tool.
- Rules and profiles stay in code but are rendered into a human-readable **rule catalogue** for review; every rule change goes through a PR with tests.

## 5. Backend, accounts and privacy
- **Phase 1 [decided]:** no backend. Static hosting (GitHub Pages / hosted artifact), work saved in the browser.
- **Phase 2 [proposed]:** accounts, submissions, teacher review. Options: (a) Supabase (Postgres + auth + row-level security, EU region), (b) small TypeScript API (Hono/Fastify) + Postgres at an EU host, with **AP / Microsoft Entra ID single sign-on**. Recommendation: (b) if the conservatoire wants SSO and data under institutional control; (a) for the fastest pilot. Data minimisation, export and deletion from the start (GDPR).
- Exam mode needs server-side submission and time-stamping; until then exam mode is a practice simulation.

## 6. Design approach
- Design system with tokens (paper/ink/teal palette, serif headings, mono pitch cells) shared by all apps; severity colours always paired with shape and text (■ ▲ ● ✓) for accessibility.
- Mockups first (see the Design artifact), then clickable prototypes, then usability tests with 3–5 students per slice.
- Accessibility target WCAG 2.2 AA: keyboard entry for every action, visible focus, screen-reader labels per cell, zoomable notation, no colour-only feedback, feedback that can be delayed.
- Bilingual NL/EN interface from day one; Dutch textbook terminology (liggende noot, tegenbeweging, tussendominant) with English equivalents.

## 7. Process
- GitHub flow: feature branches, PRs, CI (typecheck + tests + build), Pages deploy from `main`.
- ADRs in `docs/adr/` for architectural choices; a **decision register** for musical rule conflicts (teacher decides, both readings kept).
- Each unit of the construction plan is a milestone with exit criteria: sourced rules, positive/negative tests, at least 5 solvable exercises, teacher sign-off, student pilot.
- Claude Code (or any contributor) works from `CLAUDE.md`: never weaken a rule without a test and a source; never copy textbook exercises verbatim.

## 8. Roadmap (technical)
| Phase | Scope | Exit criterion |
|---|---|---|
| 0 | Source audit, rule catalogue for root-position triads | Teacher-approved profiles (strict / B1) |
| 1 ✅ | Core model, rule engine v0, solver, Four-Part Workshop | Tests green; test-case app rebuilt with more exercises |
| 2 | MusicXML import, staff-click entry, sampled audio, sixth-chord connection rules | Teacher can author a task in MuseScore and publish it |
| 3 | Two-part counterpoint lab, motive lab, text & voice lab (pilot "from three chords to a song") | Students complete the five musical states of the pilot |
| 4 | Accounts, submissions, teacher review, progress | Pilot with one class |
| 5 | Units U6–U17, accompaniment lab, song studio, repertoire atelier (Verovio) | Full course support |

## Look-ahead feedback (guided mode)

`packages/rules/src/lookahead.ts` predicts problems before they are written. It never reports a rule violation
itself; it tells the student that what is written so far makes one unavoidable. A slider in the workshop sets the level:

| Level | Name | What it checks |
| --- | --- | --- |
| 0 | off | nothing beyond the ordinary live checks |
| 1 | next chord | for each pair of neighbouring chords with an empty voice: can it still be completed without an error? (exhaustive over the vertical candidates of both chords, smooth voice-leading first) |
| 2 | whole exercise | also runs the solver with every written note fixed; if no error-free completion exists, finds the first chord where a prefix stops being completable |
| 3 | + warnings, safe notes | also flags pairs that can only be completed with a warning, and grades every clickable note (`choiceSafety`) as safe / weak / dead end |

Blame: a written (non-given) note is reported as the cause when removing it alone reopens a clean completion.
Look-ahead marks are purple dotted rings (amber dashed for "weak connection ahead"), never colour alone; the
feedback panel explains each one in words. Typical cost in the workshop: a few tens of milliseconds per edit.
