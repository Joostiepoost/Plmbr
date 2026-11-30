import type { ChordSpec, ChordRole, Pitch, Voice, Key, Chorale, Inversion } from "@plmbr/music-core";

export type Lang = "en" | "nl";
export type L10n = Record<Lang, string>;
export const t = (en: string, nl: string): L10n => ({ en, nl });

/**
 * Feedback status, following the project proposal:
 * - error: violates an explicit condition of the current task/profile
 * - warning: possible but generally undesirable or uncertain in context
 * - alternative: acceptable realization under a documented profile (shown so the student knows *why* it is fine)
 * - suggestion: qualitative improvement to explore, never mandatory
 */
export type Severity = "error" | "warning" | "alternative" | "suggestion";
export const SEVERITY_ORDER: Severity[] = ["error", "warning", "suggestion", "alternative"];

export type SourceId =
  | "geurickx-1"
  | "weytjens"
  | "van-camp-1"
  | "kemme"
  | "van-puymbroeck"
  | "verbeke"
  | "cornelis"
  | "van-wuytsewinkel"
  | "elementa"
  | "belkin"
  | "project";

export interface SourceRef {
  source: SourceId;
  /** Printed page / chapter reference, as specific as available. */
  loc: string;
  note?: string;
}

export type RuleScope = "vertical" | "connection" | "melodic" | "task";

export interface RuleRecord {
  id: string;
  name: L10n;
  /** Why the rule exists — shown to students on demand. */
  rationale: L10n;
  scope: RuleScope;
  sources: SourceRef[];
  /** Unit of the construction plan where the rule is first introduced. */
  introducedIn: string;
}

export interface Diagnostic {
  ruleId: string;
  severity: Severity;
  /** Slice indices the finding refers to (one for vertical, two for connections). */
  slices: number[];
  voices: Voice[];
  message: L10n;
  /** First-level hint: where to look, without giving the answer. */
  hint?: L10n;
}

export interface RangeSpec {
  low: Pitch;
  high: Pitch;
}

export interface Profile {
  id: string;
  name: L10n;
  description: L10n;
  /** Permitted vocabulary for the task family. */
  vocab: { degrees: number[]; inversions: Inversion[]; sevenths: boolean; applied: boolean };
  ranges: Record<Voice, RangeSpec>;
  /** Semitones a voice may exceed its range before it becomes an error (instrumental writing). */
  rangeTolerance: number;
  /**
   * strict: textbook main rule (common tone held, other voices by step) is required;
   * documented alternatives are warnings. flexible: alternatives are accepted and explained.
   */
  connections: "strict" | "flexible";
  /** Leading tone in an inner voice of V→I: must rise (strict) or may go elsewhere (free). */
  innerLeadingTone: "must-rise" | "free";
  /** Per-rule severity overrides ("off" disables the rule). */
  overrides: Partial<Record<string, Severity | "off">>;
}

export interface SliceAnalysis {
  chord: ChordSpec | null;
  /** All candidate readings when the chord was inferred; length > 1 means ambiguity. */
  candidates: ChordSpec[];
  roles: Partial<Record<Voice, ChordRole | null>>;
  complete: boolean;
}

export interface AnalysisContext {
  chorale: Chorale;
  key: Key;
  profile: Profile;
  analysis: SliceAnalysis[];
}

export interface CheckResult {
  analysis: SliceAnalysis[];
  diagnostics: Diagnostic[];
}
