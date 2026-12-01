import { parsePitch as P, type Voice } from "@plmbr/music-core";
import { type Profile, type RangeSpec, t } from "./types";

const r = (low: string, high: string): RangeSpec => ({ low: P(low), high: P(high) });

/** Geeurickx I p. 3: S C4–A5, A G3–D5, T C3–G4, B F2–D4. */
export const GEURICKX_RANGES: Record<Voice, RangeSpec> = {
  S: r("C4", "A5"),
  A: r("G3", "D5"),
  T: r("C3", "G4"),
  B: r("F2", "D4"),
};

/** Weytjens RP p. 1: S c'–g'' (or a''), A g–c'', T c–g', B E–c'. */
export const WEYTJENS_RANGES: Record<Voice, RangeSpec> = {
  S: r("C4", "A5"),
  A: r("G3", "C5"),
  T: r("C3", "G4"),
  B: r("E2", "C4"),
};

/**
 * Strict profile: reproduces the original test-case workshop (Geeurickx I, ch. "De volmaakte
 * drieklank — hoofdakkoorden"): the main connection rule is required; the leading tone always rises.
 */
export const PROFILE_GEURICKX_STRICT: Profile = {
  id: "geurickx-strict",
  name: t("Geeurickx — strict (I–IV–V)", "Geeurickx — strikt (I–IV–V)"),
  description: t(
    "Primary triads in root position. The main connection rule is required: common tone held, other voices by step; IV–V in contrary motion; the leading tone rises.",
    "Hoofdakkoorden in grondligging. De hoofdregel is verplicht: liggende noot en samengevoegde beweging; IV–V in tegenbeweging; de leidtoon stijgt.",
  ),
  vocab: { degrees: [1, 4, 5], inversions: [0], sevenths: false, applied: false },
  ranges: GEURICKX_RANGES,
  rangeTolerance: 0,
  connections: "strict",
  innerLeadingTone: "must-rise",
  overrides: {},
};

/**
 * Weytjens B1 profile: root-position triads incl. secondary triads; documented alternative
 * connections are accepted and explained; inner-voice leading tone may move freely in V–I.
 */
export const PROFILE_WEYTJENS_B1: Profile = {
  id: "weytjens-b1",
  name: t("Weytjens B1 — root-position triads", "Weytjens B1 — drieklanken in grondligging"),
  description: t(
    "Primary and secondary triads (I–VI) in root position. Alternative connections (contrary motion, change of position) are accepted. Leading tone must resolve in the outer voices.",
    "Hoofd- en nevenakkoorden (I–VI) in grondligging. Alternatieve verbindingen (tegenbeweging, positiewijziging) zijn toegelaten. De leidtoon lost op in de buitenstemmen.",
  ),
  vocab: { degrees: [1, 2, 3, 4, 5, 6], inversions: [0], sevenths: false, applied: false },
  ranges: WEYTJENS_RANGES,
  rangeTolerance: 2,
  connections: "flexible",
  innerLeadingTone: "free",
  overrides: {},
};

/** Sixth chords (Weytjens B1 sem. 2 / Geeurickx "Het sextakkoord"). Engine support is partial: see docs. */
export const PROFILE_SIXTH_CHORDS: Profile = {
  ...PROFILE_WEYTJENS_B1,
  id: "sixth-chords",
  name: t("Sixth chords (I6, IV6, V6, II6) — preview", "Sextakkoorden (I6, IV6, V6, II6) — preview"),
  description: t(
    "Adds first inversions. Doubling follows the tonal-degree preference (IV, I, V, II). Connection-pattern checks for sixth chords are not yet implemented.",
    "Voegt sextakkoorden toe. Verdubbeling volgens de tonale graden (IV, I, V, II). Verbindingsregels voor sextakkoorden zijn nog niet geïmplementeerd.",
  ),
  vocab: { degrees: [1, 2, 4, 5, 6], inversions: [0, 1], sevenths: false, applied: false },
};

export const PROFILES: Profile[] = [PROFILE_GEURICKX_STRICT, PROFILE_WEYTJENS_B1, PROFILE_SIXTH_CHORDS];
export const PROFILES_BY_ID: Record<string, Profile> = Object.fromEntries(PROFILES.map((p) => [p.id, p]));
