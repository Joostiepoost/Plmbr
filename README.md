# Plmbr — Harmony & Composition Lab

A browser environment for bachelor-level harmony, applied counterpoint and art-song writing (conservatoire level), built on the Flemish tradition of functional harmony (Geeurickx; Weytjens' course texts) and Alan Belkin's craft-centred approach to composition.

**First vertical slice:** the **Four-Part Workshop**, a rebuild of the original test-case app. Students complete SATB exercises (given bass with or without numerals, given soprano, secondary triads, free sketch), hear them, and get sourced, explainable feedback on chord connection and voice leading.

## What is in the repo

```
packages/music-core   spelled pitches, intervals, keys, Roman-numeral chords, score/slice model
packages/rules        rule catalogue with source locations, profiles (Geeurickx strict / Weytjens B1 / sixth chords),
                      analysis, checks, and a solver that proves every exercise is solvable
packages/content      original exercises in the sources' task formats + curriculum units U1–U17
apps/workshop         React + VexFlow Four-Part Workshop (NL/EN, practice / guided / exam modes)
docs/                 strategy (ARCHITECTURE.md), construction plan, source concordance, ADRs
```

## Run it

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm check      # typecheck + tests
pnpm build      # static build in apps/workshop/dist
```

Requires Node 20+ and pnpm 10.

## Feedback model

Every finding comes from a rule record (`packages/rules/src/catalogue.ts`) with an id, a bilingual rationale and source pages. Severities: **error** (violates the task/profile), **warning**, **suggestion**, and **accepted alternative** (correct under the active profile, explained). Where sources disagree, a *profile* decides, never silent defaults.

## Status

v0.1: units U1 (primary triads), U2 (sopranos), U4 (secondary triads) supported. See `docs/construction-plan.md` for the full plan and `docs/ARCHITECTURE.md` for the technical strategy.

## Content and rights

All exercises are original. Textbooks are cited by page and never reproduced. Course PDFs stay out of the repository.
