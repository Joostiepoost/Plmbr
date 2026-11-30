# ADR 0001 — TypeScript monorepo, React + Vite, VexFlow for editing surfaces

Date: 2026-11-30 · Status: accepted (proposal, revisable by the teacher/maintainer)

## Context
The platform must run in any browser, give explainable rule-based feedback, and share one musical model across many workspaces (SATB, counterpoint, motive, text setting, accompaniment, song). The rule engine must be testable in isolation and usable by authoring tools and (later) a server.

## Decision
- TypeScript for engine, content and UI, organised as a pnpm monorepo (`packages/music-core`, `packages/rules`, `packages/content`, `apps/*`).
- React 19 + Vite for the apps; engine packages have no UI dependencies.
- VexFlow 5 for interactive notation surfaces; Verovio reserved for display/import of repertoire later.
- Vitest for unit, golden and solvability tests; every exercise must be solvable under its profile in CI.

## Consequences
- One language for contributors; engine reusable server-side.
- VexFlow needs custom layout code for long scores; acceptable for short exercises; long repertoire goes to Verovio.
- Python/music21 remains an offline analysis tool (corpus calibration), not a runtime dependency.
