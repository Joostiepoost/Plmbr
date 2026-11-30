import { type Pitch, type Voice, VOICES, pitchLabel } from "@plmbr/music-core";
import type { Severity, Lang } from "@plmbr/rules";
import { tr } from "./i18n";

interface Props {
  lang: Lang;
  n: number;
  values: Record<Voice, (Pitch | null)[]>;
  given: Record<Voice, boolean[]>;
  labels: (string | null)[] | null;
  numeralOptions: string[];
  givenNumerals: (string | null)[];
  marks: Map<string, Severity>;
  selected: number | null;
  activeVoice: Voice | null;
  /** Select a voice and a chord (the score then takes clicks for that voice). */
  onFocusCell: (v: Voice, i: number) => void;
  onSelect: (i: number) => void;
  onLabel: (i: number, label: string | null) => void;
}

/** Overview of the four voices as note names. Notes are entered on the staff; a cell click selects voice and chord. */
export function Editor(props: Props) {
  const { lang, n, values, given, labels, numeralOptions, givenNumerals, marks, selected, activeVoice, onFocusCell, onSelect, onLabel } = props;
  const voiceNames = tr(lang, "voiceNames").split(",");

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
        <div className={`editor-row ${activeVoice === v ? "is-active-voice" : ""}`} role="row" key={v}>
          <div className="editor-voice" role="rowheader">
            {voiceNames[vi]}
          </div>
          {Array.from({ length: n }, (_, i) => {
            const val = values[v][i] ?? null;
            const isGiven = given[v][i];
            const mark = marks.get(`${i}-${v}`);
            const cls = `cell ${isGiven ? "is-given" : ""} ${selected === i && activeVoice === v ? "is-selected" : ""} ${mark ? `has-${mark}` : ""}`;
            if (isGiven)
              return (
                <div key={i} role="gridcell" className={cls}>
                  <span className="given" title={tr(lang, "given")}>
                    {val ? pitchLabel(val) : ""}
                  </span>
                </div>
              );
            return (
              <div key={i} role="gridcell" className={cls}>
                <button
                  type="button"
                  className="cell-btn"
                  aria-label={`${voiceNames[vi]}, ${tr(lang, "chordN").toLowerCase()} ${i + 1}: ${val ? pitchLabel(val) : tr(lang, "empty")}${mark ? ` (${tr(lang, mark)})` : ""}`}
                  onClick={() => onFocusCell(v, i)}
                >
                  {val ? pitchLabel(val) : <span className="cell-empty">·</span>}
                </button>
                {mark && (
                  <span className="cell-flag" aria-hidden="true">
                    {mark === "error" ? "■" : "▲"}
                  </span>
                )}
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
              <select aria-label={`${tr(lang, "numerals")} ${i + 1}`} value={labels[i] ?? ""} onFocus={() => onSelect(i)} onChange={(e) => onLabel(i, e.target.value || null)}>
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
