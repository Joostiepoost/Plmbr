import { type KeyboardEvent, useMemo } from "react";
import { type Key, type Pitch, type PitchClass, type Voice, VOICES, STEPS, midi, pitchLabel, pitchToString, parsePitch, signatureAlter, degreePitchClass } from "@plmbr/music-core";
import type { Profile, Severity, Lang } from "@plmbr/rules";
import { SEVERITY_COLOR } from "./Score";
import { tr } from "./i18n";

interface Props {
  lang: Lang;
  keySig: Key;
  profile: Profile;
  n: number;
  values: Record<Voice, (Pitch | null)[]>;
  given: Record<Voice, boolean[]>;
  labels: (string | null)[] | null;
  numeralOptions: string[];
  givenNumerals: (string | null)[];
  marks: Map<string, Severity>;
  /** Per chord: pitch classes each voice may choose from (chord tones); absent = whole scale. */
  allowed: Partial<Record<Voice, PitchClass[]>>[] | null;
  selected: number | null;
  onSelect: (i: number) => void;
  onChange: (v: Voice, i: number, p: Pitch | null) => void;
  onLabel: (i: number, label: string | null) => void;
}

/** All octaves of the given pitch classes in and slightly around a voice's range, high to low. */
function pitchesOf(pcs: PitchClass[], profile: Profile, v: Voice): Pitch[] {
  const { low, high } = profile.ranges[v];
  const lo = midi(low) - 4;
  const hi = midi(high) + 4;
  const out: Pitch[] = [];
  for (let oct = 1; oct <= 6; oct++) for (const pc of pcs) {
    const p = { ...pc, octave: oct };
    if (midi(p) >= lo && midi(p) <= hi) out.push(p);
  }
  return out.sort((a, b) => midi(b) - midi(a));
}

/** Pitch choices for a voice: diatonic notes (plus raised 6/7 in minor) in and slightly around the range. */
function pitchOptions(key: Key, profile: Profile, v: Voice): Pitch[] {
  const { low, high } = profile.ranges[v];
  const lo = midi(low) - 4;
  const hi = midi(high) + 4;
  const out: Pitch[] = [];
  for (let oct = 1; oct <= 6; oct++) {
    for (const step of STEPS) {
      const base: Pitch = { step, alter: signatureAlter(key, step), octave: oct };
      const cands = [base];
      if (key.mode === "minor") {
        const lt = degreePitchClass(key, 7);
        const r6 = degreePitchClass(key, 6, { raised6: true });
        if (lt.step === step) cands.push({ ...lt, octave: oct });
        if (r6.step === step) cands.push({ ...r6, octave: oct });
      }
      for (const c of cands) if (midi(c) >= lo && midi(c) <= hi) out.push(c);
    }
  }
  return out.sort((a, b) => midi(b) - midi(a));
}

export function Editor(props: Props) {
  const { lang, keySig, profile, n, values, given, labels, numeralOptions, givenNumerals, marks, allowed, selected, onSelect, onChange, onLabel } = props;
  const voiceNames = tr(lang, "voiceNames").split(",");
  const options = useMemo(() => Object.fromEntries(VOICES.map((v) => [v, pitchOptions(keySig, profile, v)])) as Record<Voice, Pitch[]>, [keySig, profile]);

  const focusCell = (v: Voice, i: number) => {
    const el = document.getElementById(`cell-${v}-${i}`);
    el?.focus();
  };

  const onKey = (e: KeyboardEvent<HTMLSelectElement>, v: Voice, i: number) => {
    const cur = values[v][i];
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const j = Math.max(0, Math.min(n - 1, i + (e.key === "ArrowRight" ? 1 : -1)));
      onSelect(j);
      focusCell(v, j);
      return;
    }
    if (e.shiftKey && (e.key === "ArrowUp" || e.key === "ArrowDown") && cur) {
      e.preventDefault();
      onChange(v, i, { ...cur, octave: cur.octave + (e.key === "ArrowUp" ? 1 : -1) });
      return;
    }
    if ((e.key === "+" || e.key === "#") && cur) {
      e.preventDefault();
      onChange(v, i, { ...cur, alter: Math.min(2, cur.alter + 1) });
      return;
    }
    if (e.key === "-" && cur) {
      e.preventDefault();
      onChange(v, i, { ...cur, alter: Math.max(-2, cur.alter - 1) });
      return;
    }
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      onChange(v, i, null);
    }
  };

  return (
    <div className="editor" role="grid" aria-label={tr(lang, "yourScore")}>
      <div className="editor-row editor-head" role="row">
        <div className="editor-voice" role="columnheader" />
        {Array.from({ length: n }, (_, i) => (
          <button
            key={i}
            type="button"
            className={`editor-colhead ${selected === i ? "is-selected" : ""}`}
            onClick={() => onSelect(i)}
            aria-label={`${tr(lang, "chordN")} ${i + 1}`}
          >
            {i + 1}
          </button>
        ))}
      </div>
      {VOICES.map((v, vi) => (
        <div className="editor-row" role="row" key={v}>
          <div className="editor-voice" role="rowheader">
            {voiceNames[vi]}
          </div>
          {Array.from({ length: n }, (_, i) => {
            const val = values[v][i] ?? null;
            const isGiven = given[v][i];
            const mark = marks.get(`${i}-${v}`);
            const pcs = allowed?.[i]?.[v];
            const opts = pcs ? pitchesOf(pcs, profile, v) : options[v];
            const hasVal = !!val && opts.some((o) => pitchToString(o) === pitchToString(val));
            return (
              <div
                key={i}
                role="gridcell"
                className={`cell ${isGiven ? "is-given" : ""} ${selected === i ? "is-selected" : ""} ${mark ? `has-${mark}` : ""}`}
                style={mark ? { borderColor: SEVERITY_COLOR[mark] } : undefined}
              >
                {isGiven ? (
                  <span className="given" title={tr(lang, "given")}>
                    {val ? pitchLabel(val) : ""}
                  </span>
                ) : (
                  <select
                    id={`cell-${v}-${i}`}
                    aria-label={`${voiceNames[vi]}, ${tr(lang, "chordN").toLowerCase()} ${i + 1}${mark ? ` (${mark})` : ""}`}
                    value={val ? pitchToString(val) : ""}
                    onFocus={() => onSelect(i)}
                    onKeyDown={(e) => onKey(e, v, i)}
                    onChange={(e) => onChange(v, i, e.target.value ? parsePitch(e.target.value) : null)}
                  >
                    <option value="">{tr(lang, "empty")}</option>
                    {!hasVal && val && <option value={pitchToString(val)}>{pitchLabel(val)}</option>}
                    {opts.map((o) => (
                      <option key={pitchToString(o)} value={pitchToString(o)}>
                        {pitchLabel(o)}
                      </option>
                    ))}
                  </select>
                )}
                {mark && <span className="cell-flag" aria-hidden="true">{mark === "error" ? "■" : "▲"}</span>}
              </div>
            );
          })}
        </div>
      ))}
      <div className="editor-row editor-numerals" role="row">
        <div className="editor-voice" role="rowheader">
          {tr(lang, "numerals")}
        </div>
        {Array.from({ length: n }, (_, i) => {
          const g = givenNumerals[i];
          if (g) {
            return (
              <div key={i} className="cell is-given" role="gridcell">
                <span className="given numeral-text">{g}</span>
              </div>
            );
          }
          if (!labels) return <div key={i} className="cell is-empty" role="gridcell" />;
          return (
            <div key={i} className="cell" role="gridcell">
              <select
                aria-label={`${tr(lang, "numerals")} ${i + 1}`}
                value={labels[i] ?? ""}
                onFocus={() => onSelect(i)}
                onChange={(e) => onLabel(i, e.target.value || null)}
              >
                <option value="">{tr(lang, "empty")}</option>
                {numeralOptions.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    </div>
  );
}
