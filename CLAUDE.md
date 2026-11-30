# Working in this repository

- pnpm monorepo, TypeScript strict. Run `pnpm check` (typecheck + Vitest) before committing; `pnpm build` must pass.
- Engine packages (`packages/*`) must stay UI-free. Apps import them via the `@plmbr/*` aliases.
- Pitches are spelled (`step`, `alter`, `octave`); never store MIDI numbers in content or state.
- Every rule needs: an entry in `packages/rules/src/catalogue.ts` with bilingual name/rationale and source locations, positive and negative tests in `packages/rules/test/`, and a severity that profiles may override.
- Never weaken or remove a rule without a source and a test. When sources disagree, add a profile option instead of choosing silently, and note it in `docs/sources/source-concordance.md`.
- Every exercise in `packages/content` must be original (no verbatim textbook exercises) and solvable under its profile; the test suite enforces solvability.
- UI text is bilingual (NL/EN) via `apps/workshop/src/i18n.ts`; feedback never relies on colour alone.
- Musical terminology: follow Geeurickx/Weytjens (liggende noot, tegenbeweging, tussendominant/TD, DD) with English equivalents.
