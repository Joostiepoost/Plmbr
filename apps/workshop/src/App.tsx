import { type KeyboardEvent, useCallback, useEffect, useMemo, useState } from "react";
import { type Pitch, type PitchClass, type Voice, VOICES, bassRole, chordMembers, keyLabel, midi, numeralLabel, parsePitch, pitchLabel, pitchToString, samePitchClass, toMusicXML } from "@plmmr/music-core";
import { type Diagnostic,
  type Lang,
  type Severity,
  PROFILES,
  PROFILES_BY_ID,
  RULES,
  RULES_BY_ID,
  SOURCES,
  candidateChords,
  check,
  solve,
  summarize, lookahead, choiceSafety, type LookaheadLevel, type Prediction, type ChoiceSafety } from "@plmmr/rules";
import { EXERCISES, EXERCISES_BY_ID, UNITS, type Exercise, type Realization, emptyRealization, givenMask, toChorale, toTask } from "@plmmr/content";
import { Score, type Entry, type Theme } from "./Score";
import { choicesFor, stepChoice } from "./pitchChoices";
import { Editor } from "./Editor";
import { play, stop } from "./audio";
import { tr } from "./i18n";

type Mode = "practice" | "live" | "exam";
type StoredWork = { real: Record<Voice, (string | null)[]>; labels: (string | null)[] };
interface Store {
  lang: Lang;
  mode: Mode;
  /** Pitch menus offer only tones of the chord(s) still possible in that column. */
  chordTonesOnly: boolean;
  /** Colour the student's own notes in the MusicXML export, per mode (default: on in practice and exam, off in guided). */
  exportColor?: Partial<Record<"practice" | "live" | "exam", boolean>>;
  notation: "grand" | "choral";
  theme: Theme;
  /** Guided mode: how far ahead the editor looks (0 = off … 3 = also warnings and safe notes). */
  lookahead: LookaheadLevel;
  current: string;
  profiles: Record<string, string>;
  work: Record<string, StoredWork>;
}

const STORAGE_KEY = "plmmr.workshop.v1";
/** Key used before the rename to Plmmr (Dec 2026); read once as a fallback so saved work is kept. */
const LEGACY_STORAGE_KEY = "plmbr.workshop.v1";

function loadStore(): Store {
  const fallback: Store = { lang: navigator.language?.startsWith("nl") ? "nl" : "en", mode: "practice", chordTonesOnly: true, notation: "grand", theme: "dark", lookahead: 1, current: EXERCISES[0]!.id, profiles: {}, work: {} };
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return fallback;
    const s = JSON.parse(raw) as Store;
    if (!EXERCISES_BY_ID[s.current]) s.current = fallback.current;
    return { ...fallback, ...s };
  } catch {
    return fallback;
  }
}

function decode(ex: Exercise, w?: StoredWork): { real: Realization; labels: (string | null)[] } {
  const real = emptyRealization(ex);
  const labels = ex.events.map(() => null as string | null);
  if (!w) return { real, labels };
  for (const v of VOICES)
    w.real[v]?.forEach((s, i) => {
      if (s && i < ex.events.length) {
        try {
          real[v][i] = parsePitch(s);
        } catch {
          /* ignore corrupt entry */
        }
      }
    });
  w.labels?.forEach((l, i) => {
    if (i < labels.length) labels[i] = l;
  });
  return { real, labels };
}

function encode(real: Realization, labels: (string | null)[]): StoredWork {
  const r = {} as StoredWork["real"];
  for (const v of VOICES) r[v] = real[v].map((p) => (p ? pitchToString(p) : null));
  return { real: r, labels };
}

const SEVERITY_ICON: Record<Severity, string> = { error: "■", warning: "▲", suggestion: "●", alternative: "✓" };

function worst(list: Severity[]): Severity | undefined {
  for (const s of ["error", "warning"] as Severity[]) if (list.includes(s)) return s;
  return undefined;
}

export function App() {
  const [store, setStore] = useState<Store>(loadStore);
  const { lang, mode } = store;
  const ex = EXERCISES_BY_ID[store.current]!;
  const profile = PROFILES_BY_ID[store.profiles[ex.id] ?? ex.profile]!;
  const { real, labels } = useMemo(() => decode(ex, store.work[ex.id]), [ex, store.work]);
  const [selected, setSelected] = useState<number | null>(0);
  const [playing, setPlaying] = useState<number | null>(null);
  const [checked, setChecked] = useState<Diagnostic[] | null>(null);
  const [stale, setStale] = useState(false);
  const [hintIndex, setHintIndex] = useState<number | null>(null);
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const [showRules, setShowRules] = useState(false);
  const [solution, setSolution] = useState<ReturnType<typeof solve> | null>(null);
  const [muted, setMuted] = useState<Partial<Record<Voice, boolean>>>({});
  const [bpm, setBpm] = useState(72);
  const [activeVoice, setActiveVoice] = useState<Voice | null>(null);
  const [announce, setAnnounce] = useState("");
  const [exported, setExported] = useState<{ name: string; xml: string; copied: boolean } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      /* storage unavailable (private mode / sandbox): work stays in memory */
    }
  }, [store]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    document.documentElement.dataset.theme = store.theme;
  }, [store.theme]);

  // Reset transient state when changing exercise or profile.
  useEffect(() => {
    stop();
    setChecked(null);
    setStale(false);
    setHintIndex(null);
    setSolution(null);
    setOpen({});
    setSelected(0);
  }, [ex.id, profile.id]);

  const given = useMemo(() => givenMask(ex), [ex]);
  const editable = useMemo(() => VOICES.filter((v) => given[v].some((g) => !g)), [given]);
  useEffect(() => {
    setActiveVoice((cur) => (cur && editable.includes(cur) ? cur : (editable[0] ?? null)));
  }, [editable]);
  const chorale = useMemo(() => toChorale(ex, real, labels), [ex, real, labels]);
  const live = useMemo(() => check(chorale, profile, { sopranoGiven: ex.mode === "given-soprano" }), [chorale, profile, ex.mode]);
  const diagnostics: Diagnostic[] | null = mode === "live" ? live.diagnostics : checked;
  const level: LookaheadLevel = mode === "live" ? (store.lookahead ?? 1) : 0;
  const predictions: Prediction[] = useMemo(() => (level ? lookahead(chorale, profile, { level, given }) : []), [chorale, profile, level, given]);
  const foreMarks = useMemo(() => {
    const m = new Map<string, Prediction["kind"]>();
    const rank = { "dead-end": 3, "dead-end-later": 2, "forced-warning": 1 } as const;
    for (const p of predictions)
      for (const nt of p.notes) {
        const k = `${nt.slice}-${nt.voice}`;
        const cur = m.get(k);
        if (!cur || rank[p.kind] > rank[cur]) m.set(k, p.kind);
      }
    return m;
  }, [predictions]);

  const update = useCallback(
    (fn: (r: Realization, l: (string | null)[]) => void) => {
      const r: Realization = { S: [...real.S], A: [...real.A], T: [...real.T], B: [...real.B] };
      const l = [...labels];
      fn(r, l);
      setStore((s) => ({ ...s, work: { ...s.work, [ex.id]: encode(r, l) } }));
      if (checked) setStale(true);
      setHintIndex(null);
    },
    [real, labels, ex.id, checked],
  );

  const runCheck = () => {
    setChecked(live.diagnostics);
    setStale(false);
    setHintIndex(null);
    setOpen({});
  };

  const { noteMarks, columnMarks } = useMemo(() => {
    const nm = new Map<string, Severity>();
    const cm = new Map<number, Severity>();
    if (!diagnostics || (mode === "exam" && !checked)) return { noteMarks: nm, columnMarks: cm };
    const relevant = diagnostics.filter((d) => d.ruleId !== "task.complete" && (d.severity === "error" || d.severity === "warning"));
    for (const d of relevant) {
      for (const i of d.slices) {
        cm.set(i, worst([cm.get(i)!, d.severity].filter(Boolean) as Severity[])!);
        for (const v of d.voices) {
          const k = `${i}-${v}`;
          nm.set(k, worst([nm.get(k)!, d.severity].filter(Boolean) as Severity[])!);
        }
      }
    }
    return { noteMarks: nm, columnMarks: cm };
  }, [diagnostics, mode, checked]);

  const numeralOptions = useMemo(() => {
    const out: string[] = [];
    for (const degree of profile.vocab.degrees) for (const inversion of profile.vocab.inversions) out.push(numeralLabel({ degree, inversion, seventh: false }));
    return out;
  }, [profile]);
  const givenNumerals = ex.events.map((e) => (e.showNumeral && e.n ? e.n : null));
  const scoreNumerals = ex.events.map((e, i) => (e.showNumeral && e.n ? e.n : ex.labelNumerals ? (labels[i] ?? null) : null));

  // Chord-tone menus: for each column and voice, the tones of every chord the other notes still allow.
  const allowed = useMemo(() => {
    if (!store.chordTonesOnly) return null;
    return chorale.slices.map((slice) => {
      const perVoice: Partial<Record<Voice, PitchClass[]>> = {};
      for (const v of VOICES) {
        const cands = candidateChords(chorale.key, profile, slice, v);
        if (!cands.length) continue; // notes fit no chord: leave the menu open so the student can repair
        const pcs: PitchClass[] = [];
        for (const c of cands) {
          const members = chordMembers(chorale.key, c);
          const pick = v === "B" ? members.filter((m) => m.role === bassRole(c)) : members;
          for (const m of pick) if (!pcs.some((q) => samePitchClass(q, m.pc))) pcs.push(m.pc);
        }
        perVoice[v] = pcs;
      }
      return perVoice;
    });
  }, [store.chordTonesOnly, chorale, profile]);

  const voiceNames = tr(lang, "voiceNames").split(",");
  const values = useMemo(
    () => Object.fromEntries(VOICES.map((v) => [v, chorale.slices.map((sl) => sl.pitches[v])])) as Record<Voice, (Pitch | null)[]>,
    [chorale],
  );
  const optionsFor = useCallback(
    (v: Voice, i: number): Pitch[] | null => (given[v][i] ? null : choicesFor(chorale.key, profile, v, allowed?.[i]?.[v])),
    [given, chorale.key, profile, allowed],
  );
  const setNote = useCallback(
    (v: Voice, i: number, p: Pitch | null) => {
      update((r) => {
        r[v][i] = p;
      });
      setAnnounce(`${voiceNames[VOICES.indexOf(v)]}, ${tr(lang, "chordN").toLowerCase()} ${i + 1}: ${p ? pitchLabel(p) : tr(lang, "removed")}`);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [update, lang],
  );
  const safety = useMemo<(ChoiceSafety[] | null)[] | null>(() => {
    if (level < 3 || !activeVoice) return null;
    const v = activeVoice;
    return chorale.slices.map((_, i) => {
      const opts = optionsFor(v, i);
      return opts ? choiceSafety(chorale, profile, i, v, opts) : null;
    });
  }, [level, activeVoice, chorale, profile, optionsFor]);
  const entry: Entry | null = useMemo(() => {
    if (!activeVoice) return null;
    const v = activeVoice;
    return {
      voice: v,
      options: chorale.slices.map((_, i) => optionsFor(v, i)),
      current: values[v],
      onPick: (i, p) => setNote(v, i, p),
      describe: (i, p) => `${voiceNames[VOICES.indexOf(v)]}, ${tr(lang, "chordN").toLowerCase()} ${i + 1}: ${pitchLabel(p)}`,
      outOfRange: (p) => midi(p) < midi(profile.ranges[v].low) || midi(p) > midi(profile.ranges[v].high),
      safety: level >= 3 ? safety : null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeVoice, chorale, optionsFor, values, setNote, lang, profile, level, safety]);

  const onScoreKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = ex.events.length;
    const i = selected ?? 0;
    const k = e.key.toLowerCase();
    const voiceKey = ({ "1": "S", "2": "A", "3": "T", "4": "B", s: "S", a: "A", t: "T", b: "B" } as Record<string, Voice>)[k];
    if (voiceKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (editable.includes(voiceKey)) setActiveVoice(voiceKey);
      e.preventDefault();
      return;
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      setSelected(Math.max(0, Math.min(n - 1, i + (e.key === "ArrowRight" ? 1 : -1))));
      return;
    }
    if (!activeVoice) return;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const opts = optionsFor(activeVoice, i);
      if (!opts) return;
      const p = stepChoice(opts, values[activeVoice][i] ?? null, e.key === "ArrowUp" ? 1 : -1, profile, activeVoice);
      if (p) setNote(activeVoice, i, p);
      return;
    }
    if ((e.key === "Delete" || e.key === "Backspace") && !given[activeVoice][i]) {
      e.preventDefault();
      setNote(activeVoice, i, null);
    }
  };

  const exportColor = store.exportColor?.[mode] ?? mode !== "live";
  const exportMusicXml = () => {
    const xml = toMusicXML(chorale, {
      layout: store.notation,
      title: ex.title[lang],
      credit: `Plmmr · ${ex.id}`,
      numerals: chorale.slices.map((_, i) => givenNumerals[i] ?? labels[i] ?? null),
      voiceNames: voiceNames as [string, string, string, string],
      given,
      studentColor: exportColor ? "#1D6FA3" : undefined,
    });
    const name = `plmmr-${ex.id}.musicxml`;
    try {
      const url = URL.createObjectURL(new Blob([xml], { type: "application/vnd.recordare.musicxml+xml" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      /* the copy fallback below still works */
    }
    setExported({ name, xml, copied: false });
    setAnnounce(`${tr(lang, "exported")}: ${name}`);
  };
  const copyMusicXml = async () => {
    if (!exported) return;
    try {
      await navigator.clipboard.writeText(exported.xml);
      setExported({ ...exported, copied: true });
    } catch {
      setExported({ ...exported, copied: false });
    }
  };

  const counts = diagnostics ? summarize(diagnostics) : null;
  const incomplete = diagnostics?.filter((d) => d.ruleId === "task.complete").length ?? 0;
  const firstHintable = diagnostics?.findIndex((d) => (d.severity === "error" || d.severity === "warning") && d.ruleId !== "task.complete") ?? -1;

  const exStatus = (e: Exercise): "notStarted" | "inProgress" | "clean" => {
    const w = store.work[e.id];
    if (!w || !Object.values(w.real).some((col) => col.some(Boolean))) return "notStarted";
    const d = decode(e, w);
    const p = PROFILES_BY_ID[store.profiles[e.id] ?? e.profile]!;
    const r = check(toChorale(e, d.real, d.labels), p);
    return r.diagnostics.some((x) => x.severity === "error") ? "inProgress" : "clean";
  };

  const locus = (d: Diagnostic) => {
    const chords = d.slices.map((i) => i + 1).join("→");
    const vs = tr(lang, "voiceNames").split(",");
    const voices = d.voices.map((v) => vs[VOICES.indexOf(v)]).join(", ");
    return `${tr(lang, "chordN")} ${chords}${voices ? ` · ${voices}` : ""}`;
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">P</span>
          <div>
            <div className="brand-name">Plmmr · {tr(lang, "appName")}</div>
            <div className="brand-sub">{tr(lang, "tagline")}</div>
          </div>
        </div>
        <div className="topbar-controls">
          <label>
            <span>{tr(lang, "mode")}</span>
            <select value={mode} onChange={(e) => setStore((s) => ({ ...s, mode: e.target.value as Mode }))}>
              <option value="practice">{tr(lang, "modePractice")}</option>
              <option value="live">{tr(lang, "modeLive")}</option>
              <option value="exam">{tr(lang, "modeExam")}</option>
            </select>
          </label>
          {mode === "live" && (
            <label className="lookahead" title={tr(lang, `ahead${store.lookahead ?? 1}Help` as never)}>
              <span>{tr(lang, "lookahead")}</span>
              <input
                type="range"
                min={0}
                max={3}
                step={1}
                value={store.lookahead ?? 1}
                aria-valuetext={tr(lang, `ahead${store.lookahead ?? 1}` as never)}
                onChange={(e) => setStore((s) => ({ ...s, lookahead: Number(e.target.value) as LookaheadLevel }))}
              />
              <span className="lookahead-value">{tr(lang, `ahead${store.lookahead ?? 1}` as never)}</span>
            </label>
          )}
          <label>
            <span>{tr(lang, "profile")}</span>
            <select value={profile.id} onChange={(e) => setStore((s) => ({ ...s, profiles: { ...s.profiles, [ex.id]: e.target.value } }))}>
              {PROFILES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name[lang]}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="btn ghost" onClick={() => setShowRules(true)}>
            {tr(lang, "rules")}
          </button>
          <div className="lang" role="group" aria-label={tr(lang, "theme")}>
            {(["dark", "light"] as Theme[]).map((t) => (
              <button key={t} type="button" aria-pressed={store.theme === t} className={store.theme === t ? "on" : ""} onClick={() => setStore((s) => ({ ...s, theme: t }))}>
                {t === "dark" ? "☾" : "☀"} {tr(lang, t === "dark" ? "themeDark" : "themeLight")}
              </button>
            ))}
          </div>
          <div className="lang" role="group" aria-label="Language">
            {(["nl", "en"] as Lang[]).map((l) => (
              <button key={l} type="button" aria-pressed={lang === l} className={lang === l ? "on" : ""} onClick={() => setStore((s) => ({ ...s, lang: l }))}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="layout">
        <nav className="sidebar" aria-label={tr(lang, "exercises")}>
          {UNITS.filter((u) => EXERCISES.some((e) => e.unit === u.id)).map((u) => (
            <section key={u.id}>
              <h2>
                <span className="unit-id">{u.id}</span> {u.title[lang]}
              </h2>
              <ul>
                {EXERCISES.filter((e) => e.unit === u.id).map((e) => {
                  const st = exStatus(e);
                  return (
                    <li key={e.id}>
                      <button
                        type="button"
                        className={`ex-link ${e.id === ex.id ? "is-current" : ""}`}
                        aria-current={e.id === ex.id ? "page" : undefined}
                        onClick={() => setStore((s) => ({ ...s, current: e.id }))}
                      >
                        <span className={`dot dot-${st}`} aria-label={`${tr(lang, "status")}: ${tr(lang, st)}`} />
                        <span>{e.title[lang]}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          <p className="saved">{tr(lang, "saved")}</p>
        </nav>

        <main className="main">
          <div className="task">
            <div className="task-meta">
              <span className="pill">{ex.unit}</span>
              <span className="pill">
                {tr(lang, "key")}: {keyLabel(chorale.key, lang)}
              </span>
              <span className="pill">
                {ex.meter[0]}/{ex.meter[1]}
              </span>
            </div>
            <h1>{ex.title[lang]}</h1>
            <p className="instructions">{ex.instructions[lang]}</p>
            <p className="basis">
              {tr(lang, "basis")}: {ex.basis.map((b) => `${SOURCES[b.source].short} ${b.loc}`).join(" · ")}
            </p>
          </div>

          <section className="card" aria-label={tr(lang, "yourScore")}>
            <div className="toolbar">
              {playing === null ? (
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => play(chorale, { bpm, muted, from: 0, onSlice: setPlaying })}
                >
                  ▶ {tr(lang, "listen")}
                </button>
              ) : (
                <button type="button" className="btn primary" onClick={() => stop()}>
                  ■ {tr(lang, "stop")}
                </button>
              )}
              <div className="mutes" role="group" aria-label={tr(lang, "mute")}>
                <span className="mutes-label" aria-hidden="true">🔈</span>
                {VOICES.map((v) => (
                  <button key={v} type="button" aria-pressed={!muted[v]} className={muted[v] ? "off" : "on"} onClick={() => setMuted((m) => ({ ...m, [v]: !m[v] }))}>
                    {v}
                  </button>
                ))}
              </div>
              <label className="tempo">
                <span>{tr(lang, "tempo")}</span>
                <input type="range" min={40} max={132} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} />
                <span>{bpm}</span>
              </label>
              <span className="spacer" />
              <button type="button" className="btn" onClick={exportMusicXml} title={tr(lang, "exportHelp")}>
                ⤓ MusicXML
              </button>
              <button type="button" className="btn" onClick={() => update((r, l) => {
                for (const v of VOICES) r[v] = r[v].map(() => null);
                l.fill(null);
              })}>
                {tr(lang, "clear")}
              </button>
              <button type="button" className="btn primary" onClick={runCheck}>
                ✓ {tr(lang, "check")}
              </button>
            </div>

            {exported && (
              <p className="export-note">
                ⤓ {tr(lang, "exported")}: <code>{exported.name}</code> — {tr(lang, "exportOpen")}{" "}
                <button type="button" className="link" onClick={copyMusicXml}>
                  {exported.copied ? `✓ ${tr(lang, "copied")}` : tr(lang, "copyInstead")}
                </button>
                <button type="button" className="link" aria-label={tr(lang, "close")} onClick={() => setExported(null)}>
                  ✕
                </button>
              </p>
            )}

            <div className="voice-pick" role="group" aria-label={tr(lang, "editVoice")}>
              <span className="voice-pick-label">{tr(lang, "editVoice")}:</span>
              {VOICES.map((v, vi) => {
                const can = editable.includes(v);
                return (
                  <button
                    key={v}
                    type="button"
                    disabled={!can}
                    aria-pressed={activeVoice === v}
                    className={`voice-btn ${activeVoice === v ? "on" : ""}`}
                    onClick={() => setActiveVoice(v)}
                    title={can ? `${vi + 1} · ${v}` : tr(lang, "voiceGiven")}
                  >
                    <span className="voice-key">{vi + 1}</span> {voiceNames[vi]}
                    {!can && <span className="voice-given"> · {tr(lang, "voiceGiven")}</span>}
                  </button>
                );
              })}
            </div>

            <div className="score-wrap" tabIndex={0} onKeyDown={onScoreKey} aria-describedby="entry-help">
              <Score
                theme={store.theme}
                entry={entry}
                foreMarks={foreMarks}
                chorale={chorale}
                given={given}
                numerals={scoreNumerals}
                noteMarks={noteMarks}
                columnMarks={columnMarks}
                selected={selected}
                playing={playing}
                onSelect={setSelected}
                layout={store.notation}
                label={`${ex.title[lang]} — ${keyLabel(chorale.key, lang)}`}
              />
            </div>

            <Editor
              lang={lang}
              n={ex.events.length}
              values={values}
              given={given}
              labels={ex.labelNumerals ? labels : null}
              numeralOptions={numeralOptions}
              givenNumerals={givenNumerals}
              marks={noteMarks}
              selected={selected}
              activeVoice={activeVoice}
              onFocusCell={(v, i) => {
                setActiveVoice(v);
                setSelected(i);
              }}
              onSelect={setSelected}
              onLabel={(i, lab) => update((_, l) => {
                l[i] = lab;
              })}
            />
            <p className="sr-only" aria-live="polite">{announce}</p>
            <div className="view-opts">
              <div className="seg" role="group" aria-label={tr(lang, "notation")}>
                {(["grand", "choral"] as const).map((n) => (
                  <button key={n} type="button" aria-pressed={store.notation === n} className={store.notation === n ? "on" : ""} onClick={() => setStore((s) => ({ ...s, notation: n }))}>
                    {tr(lang, n === "grand" ? "grandStaff" : "choralStaves")}
                  </button>
                ))}
              </div>
              <label className="check">
                <input type="checkbox" checked={store.chordTonesOnly} onChange={(e) => setStore((s) => ({ ...s, chordTonesOnly: e.target.checked }))} />
                <span>{tr(lang, "chordTonesOnly")}</span>
              </label>
              <label className="check" title={tr(lang, "exportColorHelp")}>
                <input
                  type="checkbox"
                  checked={exportColor}
                  onChange={(e) => setStore((s) => ({ ...s, exportColor: { ...s.exportColor, [mode]: e.target.checked } }))}
                />
                <span>{tr(lang, "exportColor")}</span>
              </label>
            </div>
            <p className="help" id="entry-help">{tr(lang, "keyboardHelp")}</p>
          </section>

          <section className="card feedback" aria-live="polite" aria-label={tr(lang, "feedback")}>
            <div className="feedback-head">
              <h2>{tr(lang, "feedback")}</h2>
              {counts && (
                <div className="counts">
                  {(["error", "warning", "suggestion", "alternative"] as Severity[]).map((s) => (
                    <span key={s} className={`count sev-${s}`}>
                      <span aria-hidden="true">{SEVERITY_ICON[s]}</span> {counts[s] - (s === "error" ? incomplete : 0)} {tr(lang, s)}
                    </span>
                  ))}
                </div>
              )}
              <span className="spacer" />
              {mode !== "exam" && diagnostics && firstHintable >= 0 && (
                <button type="button" className="btn" onClick={() => setHintIndex(firstHintable)}>
                  💡 {tr(lang, "hint")}
                </button>
              )}
              {mode !== "exam" && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => setSolution((s) => (s ? null : solve(toTask(ex), profile, { maxSolutions: 1, nodeLimit: 300_000 })))}
                >
                  {solution ? tr(lang, "hideSolution") : tr(lang, "showSolution")}
                </button>
              )}
            </div>
            {!diagnostics && <p className="muted">{mode === "exam" ? tr(lang, "examLocked") : tr(lang, "checkPrompt")}</p>}
            {stale && mode !== "live" && <p className="muted stale">↻ {tr(lang, "checkPrompt")}</p>}
            {hintIndex !== null && diagnostics?.[hintIndex] && (
              <div className="hint">
                <strong>💡 {locus(diagnostics[hintIndex])}</strong>
                <p>{diagnostics[hintIndex].hint?.[lang] ?? RULES_BY_ID[diagnostics[hintIndex].ruleId]?.name[lang]}</p>
                <p className="muted">{tr(lang, "hintsIntro")}</p>
              </div>
            )}
            {predictions.length > 0 && (
              <div className="ahead">
                <h3>
                  <span aria-hidden="true">◇</span> {tr(lang, "aheadTitle")}
                </h3>
                <ul className="ahead-list">
                  {predictions.map((p, k) => (
                    <li key={k} className={`ahead-item kind-${p.kind}`}>
                      <button type="button" className="link" onClick={() => setSelected(p.slices[p.slices.length - 1] ?? 0)}>
                        {tr(lang, p.kind === "forced-warning" ? "aheadWarn" : "aheadDead")} · {tr(lang, "chordN")} {p.slices.map((x) => x + 1).join("–")}
                      </button>
                      <p>{p.message[lang]}</p>
                      {p.notes.length > 0 && (
                        <p className="muted">
                          {tr(lang, "aheadCause")}:{" "}
                          {p.notes
                            .map((nt) => {
                              const pp = chorale.slices[nt.slice]?.pitches[nt.voice];
                              return `${voiceNames[VOICES.indexOf(nt.voice)]} ${nt.slice + 1}${pp ? ` (${pitchLabel(pp)})` : ""}`;
                            })
                            .join(", ")}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {diagnostics && counts && counts.error - incomplete === 0 && counts.warning === 0 && incomplete === 0 && (
              <p className="all-good">✓ {tr(lang, "allGood")}</p>
            )}
            {diagnostics && incomplete > 0 && (
              <p className="muted">
                {incomplete} × {RULES_BY_ID["task.complete"]!.name[lang].toLowerCase()}
              </p>
            )}
            {diagnostics && (
              <ul className="diag-list">
                {diagnostics
                  .map((d, idx) => ({ d, idx }))
                  .filter(({ d }) => d.ruleId !== "task.complete")
                  .map(({ d, idx }) => {
                    const rule = RULES_BY_ID[d.ruleId]!;
                    return (
                      <li key={idx} className={`diag sev-${d.severity}`}>
                        <button type="button" className="diag-loc" onClick={() => setSelected(d.slices[d.slices.length - 1] ?? 0)}>
                          <span className="sev-badge">
                            <span aria-hidden="true">{SEVERITY_ICON[d.severity]}</span> {tr(lang, d.severity)}
                          </span>
                          <span className="loc">{locus(d)}</span>
                        </button>
                        <div className="diag-body">
                          <p>{d.message[lang]}</p>
                          {mode !== "exam" && (
                            <button type="button" className="link" aria-expanded={!!open[idx]} onClick={() => setOpen((o) => ({ ...o, [idx]: !o[idx] }))}>
                              {tr(lang, "why")}
                            </button>
                          )}
                          {open[idx] && (
                            <div className="why">
                              <p>
                                <strong>{rule.name[lang]}.</strong> {rule.rationale[lang]}
                              </p>
                              <p className="muted">
                                {tr(lang, "sources")}: {rule.sources.map((s) => `${SOURCES[s.source].short}, ${s.loc}${s.note ? ` (${s.note})` : ""}`).join("; ")}
                              </p>
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
              </ul>
            )}
          </section>

          {solution && (
            <section className="card">
              <h2>{tr(lang, "showSolution")}</h2>
              {solution.solutions[0] ? (
                <>
                  <p className="muted">{tr(lang, "solutionNote")}</p>
                  <div className="toolbar">
                    <button type="button" className="btn" onClick={() => play(solution.solutions[0]!, { bpm, muted, onSlice: () => undefined })}>
                      ▶ {tr(lang, "listen")}
                    </button>
                  </div>
                  <div className="score-wrap">
                    <Score theme={store.theme} chorale={solution.solutions[0]} layout={store.notation} label={tr(lang, "showSolution")} numerals={solution.solutions[0].slices.map((s) => (s.chord ? numeralLabel(s.chord) : null))} />
                  </div>
                  <p className="muted mono">
                    {solution.solutions[0].slices.map((s) => VOICES.map((v) => (s.pitches[v] ? pitchLabel(s.pitches[v]!) : "·")).join(" ")).join("  |  ")}
                  </p>
                </>
              ) : (
                <p>{tr(lang, "noSolution")}</p>
              )}
            </section>
          )}
        </main>
      </div>

      {showRules && (
        <div className="modal-backdrop" role="presentation" onClick={() => setShowRules(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="rules-title" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2 id="rules-title">{tr(lang, "rules")}</h2>
              <button type="button" className="btn" onClick={() => setShowRules(false)} autoFocus>
                {tr(lang, "close")}
              </button>
            </div>
            <div className="profile-box">
              <h3>{profile.name[lang]}</h3>
              <p>{profile.description[lang]}</p>
              <p className="muted">
                {VOICES.map((v, i) => `${tr(lang, "voiceNames").split(",")[i]} ${pitchLabel(profile.ranges[v].low)}–${pitchLabel(profile.ranges[v].high)}`).join(" · ")}
              </p>
            </div>
            <ul className="rule-list">
              {RULES.filter((r) => profile.overrides[r.id] !== "off").map((r) => (
                <li key={r.id}>
                  <h3>{r.name[lang]}</h3>
                  <p>{r.rationale[lang]}</p>
                  <p className="muted">
                    {r.sources.map((s) => `${SOURCES[s.source].short}, ${s.loc}`).join("; ")} · <code>{r.id}</code>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
