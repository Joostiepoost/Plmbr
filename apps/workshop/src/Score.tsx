import { useEffect, useRef, useState } from "react";
import {
  Renderer,
  Stave,
  StaveNote,
  StaveConnector,
  Voice as VFVoice,
  Formatter,
  GhostNote,
  BarNote,
  Accidental,
  Dot,
  VexFlow,
  type Tickable,
} from "vexflow/bravura";
import { type Chorale, type Voice, type Pitch, VOICES, keySpec, signatureAlter, fracToNumber, pitchLabel, pitchToString } from "@plmbr/music-core";
import type { Severity, PredictionKind, ChoiceSafety } from "@plmbr/rules";

export type Theme = "light" | "dark";

export interface Palette {
  ink: string;
  staff: string;
  student: string;
  target: string;
  selectFill: string;
  playFill: string;
  hoverFill: string;
  /** Look-ahead (predicted) problems: distinct from the four severities. */
  ahead: string;
  sev: Record<Severity, string>;
}

export const PALETTES: Record<Theme, Palette> = {
  light: {
    ink: "#1b2a33",
    staff: "#5f6b72",
    student: "#1d4b5c",
    target: "#2c6a80",
    selectFill: "rgba(29,75,92,0.09)",
    playFill: "rgba(46,125,79,0.16)",
    hoverFill: "rgba(44,106,128,0.10)",
    ahead: "#7a3fc4",
    sev: { error: "#b3261e", warning: "#a15c00", suggestion: "#2f5d8a", alternative: "#2e7d4f" },
  },
  dark: {
    ink: "#E9E5DC",
    staff: "#8C989E",
    student: "#86C3D6",
    target: "#86C3D6",
    selectFill: "rgba(134,195,214,0.08)",
    playFill: "rgba(99,196,142,0.16)",
    hoverFill: "rgba(134,195,214,0.10)",
    ahead: "#C3A6F5",
    sev: { error: "#F2897F", warning: "#E3A452", suggestion: "#9DBDE0", alternative: "#63C48E" },
  },
};

/** Click-to-enter: the voice being edited and, per column, the notes it may take (null = given, not editable). */
export interface Entry {
  voice: Voice;
  options: (Pitch[] | null)[];
  current: (Pitch | null)[];
  onPick: (i: number, p: Pitch | null) => void;
  /** Short spoken label for a target, e.g. "Alto, chord 3: G4". */
  describe: (i: number, p: Pitch) => string;
  /** Outside the singing range of the profile: still clickable, drawn fainter. */
  outOfRange: (p: Pitch) => boolean;
  /** Look-ahead level 3: per column, per option, what writing that note would lead to. */
  safety?: (ChoiceSafety[] | null)[] | null;
}

interface Props {
  chorale: Chorale;
  given?: Record<Voice, boolean[]>;
  numerals?: (string | null)[];
  noteMarks?: Map<string, Severity>;
  columnMarks?: Map<number, Severity>;
  selected?: number | null;
  playing?: number | null;
  onSelect?: (i: number) => void;
  label: string;
  /** grand: SATB on two staves; choral: four staves (S, A in G clef, T in G-8vb, B in F clef). */
  layout?: "grand" | "choral";
  theme?: Theme;
  entry?: Entry | null;
  /** Notes that make a later error (or weak connection) unavoidable, keyed "i-V". */
  foreMarks?: Map<string, PredictionKind>;
}

const DUR: Record<string, { code: string; dots: number }> = {
  "1": { code: "w", dots: 0 },
  "0.75": { code: "h", dots: 1 },
  "0.5": { code: "h", dots: 0 },
  "0.375": { code: "q", dots: 1 },
  "0.25": { code: "q", dots: 0 },
  "0.125": { code: "8", dots: 0 },
};

const ACC: Record<number, string> = { [-2]: "bb", [-1]: "b", 0: "n", 1: "#", 2: "##" };
const ACC_TEXT: Record<number, string> = { [-2]: "𝄫", [-1]: "♭", 0: "♮", 1: "♯", 2: "𝄪" };

function vfKey(p: Pitch): string {
  const acc = p.alter === 1 ? "#" : p.alter === -1 ? "b" : p.alter === 2 ? "##" : p.alter === -2 ? "bb" : "";
  return `${p.step.toLowerCase()}${acc}/${p.octave}`;
}

/** Staff line of a pitch as VexFlow counts it (bottom treble line E4 = 1, middle B4 = 3), after Tables.keyProperties. */
function staffLine(p: Pitch, clef: string, octaveShift: number): number {
  const index = "CDEFGAB".indexOf(p.step);
  const octave = p.octave - octaveShift;
  return (octave * 7 - 4 * 7 + index) / 2 + VexFlow.clefProperties(clef).lineShift;
}

const NS = "http://www.w3.org/2000/svg";
function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

/** SATB rendering with VexFlow: grand staff (S/T stems up, A/B down) or four choral staves. */
export function Score({ chorale, given, numerals, noteMarks, columnMarks, selected, playing, onSelect, label, layout = "grand", theme = "light", entry, foreMarks }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [fontsReady, setFontsReady] = useState(false);
  const [width, setWidth] = useState(800);

  useEffect(() => {
    void document.fonts.ready.then(() => setFontsReady(true));
  }, []);

  useEffect(() => {
    const el2 = host.current?.parentElement;
    if (!el2) return;
    const ro = new ResizeObserver(() => setWidth(el2.clientWidth));
    ro.observe(el2);
    setWidth(el2.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const div = host.current;
    if (!div || !fontsReady) return;
    const pal = PALETTES[theme];
    div.innerHTML = "";
    const n = chorale.slices.length;
    const ks = keySpec(chorale.key);
    const measureLen = chorale.meter.beats / chorale.meter.beatUnit;
    const minW = 150 + n * 74;
    const W = Math.max(width - 4, minW);
    const choral = layout === "choral";
    const H = choral ? 480 : 310;
    const renderer = new Renderer(div, Renderer.Backends.SVG);
    renderer.resize(W, H);
    const ctx = renderer.getContext();
    ctx.setFillStyle(pal.ink);
    ctx.setStrokeStyle(pal.ink);
    const svg = div.querySelector("svg")!;
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", label);
    svg.style.pointerEvents = "auto"; // VexFlow disables pointer events on its root svg

    const x0 = 10;
    const ts = `${chorale.meter.beats}/${chorale.meter.beatUnit}`;
    const staffStyle = { strokeStyle: pal.staff, fillStyle: pal.ink };
    const mkStave = (y: number, clef: string, annotation?: string) => {
      const st = new Stave(x0, y, W - 20).addClef(clef, "default", annotation).addKeySignature(ks).addTimeSignature(ts);
      st.setStyle(staffStyle);
      return st;
    };
    const staveOf: Record<Voice, Stave> = choral
      ? { S: mkStave(30, "treble"), A: mkStave(132, "treble"), T: mkStave(234, "treble", "8vb"), B: mkStave(336, "bass") }
      : (() => {
          const trb = mkStave(30, "treble");
          const bs = mkStave(152, "bass");
          return { S: trb, A: trb, T: bs, B: bs };
        })();
    const clefOf = (v: Voice) => (v === "B" || (!choral && v === "T") ? "bass" : "treble");
    const shiftOf = (v: Voice) => (choral && v === "T" ? -1 : 0);
    const staves = [...new Set(VOICES.map((v) => staveOf[v]))];
    const treble = staves[0]!;
    const bass = staves[staves.length - 1]!;
    staves.forEach((st) => st.setContext(ctx).draw());
    for (const type of [choral ? "bracket" : "brace", "singleLeft", "singleRight"] as const) {
      const c = new StaveConnector(treble, bass).setType(type);
      c.setStyle({ strokeStyle: pal.ink, fillStyle: pal.ink });
      c.setContext(ctx).draw();
    }

    const tickables: Record<Voice, Tickable[]> = { S: [], A: [], T: [], B: [] };
    const anchors: Tickable[][] = VOICES.map(() => []);
    let measurePos = 0;
    chorale.slices.forEach((s, i) => {
      const len = fracToNumber(s.duration);
      const d = DUR[String(len)] ?? { code: "q", dots: 0 };
      VOICES.forEach((v, vi) => {
        const p = s.pitches[v];
        let note: Tickable;
        if (p) {
          const sn = choral
            ? new StaveNote({ keys: [vfKey(p)], duration: d.code, clef: clefOf(v), autoStem: true, ...(v === "T" ? { octaveShift: -1 } : {}) })
            : new StaveNote({ keys: [vfKey(p)], duration: d.code, clef: clefOf(v), stemDirection: v === "S" || v === "T" ? 1 : -1 });
          if (p.alter !== signatureAlter(chorale.key, p.step)) sn.addModifier(new Accidental(ACC[p.alter] ?? "n"), 0);
          if (d.dots) Dot.buildAndAttach([sn], { all: true });
          const mark = noteMarks?.get(`${i}-${v}`);
          const isGiven = given?.[v][i];
          const color = mark ? pal.sev[mark] : !isGiven && given ? pal.student : pal.ink;
          sn.setStyle({ fillStyle: color, strokeStyle: color });
          sn.setLedgerLineStyle({ strokeStyle: pal.staff });
          note = sn;
        } else {
          const g = new GhostNote({ duration: d.code });
          if (d.dots) Dot.buildAndAttach([g as unknown as StaveNote], { all: true });
          note = g;
        }
        tickables[v].push(note);
        anchors[vi]!.push(note);
      });
      measurePos += len;
      if (Math.abs(measurePos - measureLen) < 1e-9 && i < n - 1) {
        measurePos = 0;
        for (const v of VOICES) {
          const b = new BarNote();
          b.setStyle({ strokeStyle: pal.ink, fillStyle: pal.ink });
          tickables[v].push(b);
        }
      } else if (measurePos > measureLen + 1e-9) {
        measurePos = measurePos % measureLen;
      }
    });

    const mk = (v: Voice) => new VFVoice({ numBeats: 4, beatValue: 4 }).setMode(VFVoice.Mode.SOFT).addTickables(tickables[v]);
    const vS = mk("S"), vA = mk("A"), vT = mk("T"), vB = mk("B");
    const fmt = new Formatter();
    if (!choral) fmt.joinVoices([vS, vA]).joinVoices([vT, vB]);
    const startX = Math.max(...staves.map((st) => st.getNoteStartX()));
    staves.forEach((st) => st.setNoteStartX(startX));
    fmt.format([vS, vA, vT, vB], W - 20 - (startX - x0) - 30);
    vS.draw(ctx, staveOf.S);
    vA.draw(ctx, staveOf.A);
    vT.draw(ctx, staveOf.T);
    vB.draw(ctx, staveOf.B);

    // Overlays: column backgrounds, numerals, column markers.
    const top = treble.getYForLine(0) - 26;
    const bottom = bass.getYForLine(4) + 22;
    const xs = chorale.slices.map((_, i) => {
      const t = anchors.map((a) => a[i]!).find((x) => !(x instanceof GhostNote)) ?? anchors[0]![i]!;
      return t.getAbsoluteX() + 6;
    });
    const bounds = xs.map((x, i) => {
      const next = xs[i + 1] ?? W - 20;
      const left = i === 0 ? startX - 6 : (xs[i - 1]! + x) / 2;
      const right = i === xs.length - 1 ? W - 24 : (x + next) / 2;
      return [left, right] as const;
    });
    const under = el("g", {});
    svg.insertBefore(under, svg.firstChild);
    xs.forEach((x, i) => {
      const [left, right] = bounds[i]!;
      const fill = playing === i ? pal.playFill : selected === i ? pal.selectFill : "transparent";
      under.appendChild(el("rect", { x: left, y: top, width: right - left, height: bottom - top, rx: 6, stroke: "none", fill }));
      const cm = columnMarks?.get(i);
      if (cm) {
        const g = el("g", {});
        const cy = top - 2;
        const shape =
          cm === "error"
            ? el("rect", { x: x - 6, y: cy - 6, width: 12, height: 12, rx: 2, fill: pal.sev[cm] })
            : el("polygon", { points: `${x},${cy - 7} ${x + 7},${cy + 6} ${x - 7},${cy + 6}`, fill: pal.sev[cm] });
        const title = el("title", {});
        title.textContent = cm;
        g.append(title, shape);
        svg.appendChild(g);
      }
    });

    // Numerals go below the lowest drawn element (stems of low bass notes reach far down).
    const content = svg.getBBox();
    const numY = Math.max(bottom + 22, content.y + content.height + 18);
    xs.forEach((x, i) => {
      const num = numerals?.[i];
      if (!num) return;
      const tx = el("text", { x, y: numY, "text-anchor": "middle", class: "numeral", style: `fill:${pal.ink};stroke:none` });
      tx.textContent = num;
      svg.appendChild(tx);
    });
    const Hfit = Math.max(H, numY + 14);
    if (Hfit !== H) {
      svg.setAttribute("height", String(Hfit));
      svg.style.height = `${Hfit}px`;
      svg.setAttribute("viewBox", `0 0 ${W} ${Hfit}`);
    }

    // Look-ahead rings around notes that lead into a dead end (dotted) or a weak connection (dashed).
    foreMarks?.forEach((kind, k) => {
      const [is, v] = k.split("-") as [string, Voice];
      const i = Number(is);
      const p = chorale.slices[i]?.pitches[v];
      if (!p) return;
      const x = xs[i]!;
      const y = staveOf[v].getYForNote(staffLine(p, clefOf(v), shiftOf(v)));
      const col = kind === "forced-warning" ? pal.sev.warning : pal.ahead;
      const g = el("g", { class: `ahead-ring kind-${kind}` });
      const title = el("title", {});
      title.textContent = kind;
      g.append(
        title,
        el("circle", { cx: x - 1, cy: y, r: 12, fill: col, "fill-opacity": 0.12, stroke: col, "stroke-width": 2.2, "stroke-dasharray": kind === "forced-warning" ? "6 3" : "2 3", "stroke-linecap": "round" }),
      );
      svg.appendChild(g);
    });

    // Click-to-enter layer: every allowed note of the active voice is a target; nothing else is clickable.
    type Target = { i: number; p: Pitch; x: number; y: number; line: number; safe: ChoiceSafety };
    const targets: Target[] = [];
    const layer = el("g", { class: "entry-layer" });
    const colLayers: SVGGElement[] = [];
    const ghost = el("g", { class: "entry-ghost", visibility: "hidden", "pointer-events": "none" });
    if (entry) {
      const v = entry.voice;
      const st = staveOf[v];
      entry.options.forEach((opts, i) => {
        const g = el("g", { visibility: selected === i ? "visible" : "hidden" });
        colLayers[i] = g;
        layer.appendChild(g);
        if (!opts) return;
        const x = xs[i]!;
        for (const p of opts) {
          const line = staffLine(p, clefOf(v), shiftOf(v));
          const y = st.getYForNote(line);
          targets.push({ i, p, x, y, line, safe: entry.safety?.[i]?.[opts.indexOf(p)] ?? "safe" });
          const cur = entry.current[i];
          const isCur = !!cur && pitchToString(cur) === pitchToString(p);
          // ledger-line stubs so positions above/below the staff read correctly
          const ledgers: number[] = [];
          if (line <= 0) for (let l = 0; l >= Math.ceil(line); l--) ledgers.push(l);
          if (line >= 6) for (let l = 6; l <= Math.floor(line); l++) ledgers.push(l);
          const soft = entry.outOfRange(p);
          const safe = entry.safety?.[i]?.[opts.indexOf(p)] ?? "safe";
          const tcol = safe === "dead-end" ? pal.ahead : safe === "warning" ? pal.sev.warning : pal.target;
          for (const l of ledgers) g.appendChild(el("line", { x1: x - 8, x2: x + 8, y1: st.getYForNote(l), y2: st.getYForNote(l), stroke: pal.target, "stroke-opacity": 0.3, "stroke-width": 1 }));
          if (!isCur)
            g.appendChild(
              el("ellipse", {
                cx: x, cy: y, rx: 5.2, ry: 3.8, transform: `rotate(-20 ${x} ${y})`, fill: "none", stroke: tcol,
                "stroke-width": safe === "safe" ? 1.2 : 1.6, "stroke-opacity": soft ? 0.35 : 0.85, ...(soft ? { "stroke-dasharray": "2 2" } : {}),
                "data-target": `${i}:${pitchToString(p)}`,
                "data-safety": safe,
              }),
            );
          if (!isCur && safe === "dead-end")
            g.appendChild(el("line", { x1: x - 6, y1: y + 5, x2: x + 6, y2: y - 5, stroke: pal.ahead, "stroke-width": 1.4, "stroke-linecap": "round" }));
        }
      });
      svg.appendChild(layer);
      svg.appendChild(ghost);
    }

    const nearest = (mx: number, my: number): Target | null => {
      let col = -1;
      bounds.forEach(([l, r], i) => {
        if (mx >= l && mx < r) col = i;
      });
      if (col < 0) return null;
      const cand = targets.filter((t) => t.i === col);
      if (!cand.length) return null;
      const best = cand.reduce((a, b) => (Math.abs(b.y - my) < Math.abs(a.y - my) ? b : a));
      return Math.abs(best.y - my) <= 26 ? best : null;
    };

    let hoverCol = -1;
    const showCol = (i: number) => {
      if (i === hoverCol) return;
      if (hoverCol >= 0 && hoverCol !== selected) colLayers[hoverCol]?.setAttribute("visibility", "hidden");
      hoverCol = i;
      if (i >= 0) colLayers[i]?.setAttribute("visibility", "visible");
    };
    const showGhost = (t: Target | null) => {
      ghost.innerHTML = "";
      if (!t || !entry) {
        ghost.setAttribute("visibility", "hidden");
        svg.style.cursor = onSelect ? "pointer" : "default";
        return;
      }
      const [l, r] = bounds[t.i]!;
      ghost.appendChild(el("rect", { x: l, y: top, width: r - l, height: bottom - top, rx: 6, fill: pal.hoverFill, stroke: "none" }));
      const gcol = t.safe === "dead-end" ? pal.ahead : t.safe === "warning" ? pal.sev.warning : pal.target;
      ghost.appendChild(el("ellipse", { cx: t.x, cy: t.y, rx: 6.6, ry: 4.9, transform: `rotate(-20 ${t.x} ${t.y})`, fill: gcol, "fill-opacity": 0.6, stroke: "none" }));
      if (t.p.alter !== signatureAlter(chorale.key, t.p.step)) {
        const a = el("text", { x: t.x - 16, y: t.y + 5, "text-anchor": "middle", "font-size": 15, fill: pal.target });
        a.textContent = ACC_TEXT[t.p.alter] ?? "";
        ghost.appendChild(a);
      }
      const tag = el("text", { x: t.x, y: top - 10, "text-anchor": "middle", class: "entry-tag", style: `fill:${gcol};stroke:none` });
      tag.textContent = pitchLabel(t.p) + (t.safe === "dead-end" ? " ◇✕" : t.safe === "warning" ? " ◇!" : "");
      ghost.appendChild(tag);
      ghost.setAttribute("visibility", "visible");
      svg.style.cursor = "pointer";
    };

    const pt = (e: MouseEvent) => {
      const r = svg.getBoundingClientRect();
      return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * Hfit) / r.height] as const;
    };
    const onMove = (e: MouseEvent) => {
      if (!entry) return;
      const [mx, my] = pt(e);
      let col = -1;
      bounds.forEach(([l, r], i) => {
        if (mx >= l && mx < r) col = i;
      });
      showCol(col);
      showGhost(nearest(mx, my));
    };
    const onLeave = () => {
      showCol(-1);
      showGhost(null);
    };
    const onClick = (e: MouseEvent) => {
      const [mx, my] = pt(e);
      const t = entry ? nearest(mx, my) : null;
      if (t && entry) {
        const cur = entry.current[t.i];
        entry.onPick(t.i, cur && pitchToString(cur) === pitchToString(t.p) ? null : t.p);
        onSelect?.(t.i);
        return;
      }
      if (!onSelect) return;
      let best = -1;
      bounds.forEach(([l, r], i) => {
        if (mx >= l && mx < r) best = i;
      });
      if (best >= 0) onSelect(best);
    };
    svg.addEventListener("mousemove", onMove);
    svg.addEventListener("mouseleave", onLeave);
    svg.addEventListener("click", onClick);
    return () => {
      svg.removeEventListener("mousemove", onMove);
      svg.removeEventListener("mouseleave", onLeave);
      svg.removeEventListener("click", onClick);
    };
  }, [chorale, given, numerals, noteMarks, columnMarks, selected, playing, fontsReady, width, label, onSelect, layout, theme, entry, foreMarks]);

  return <div className="score" ref={host} />;
}
