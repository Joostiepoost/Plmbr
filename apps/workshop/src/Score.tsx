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
  type Tickable,
} from "vexflow/bravura";
import { type Chorale, type Voice, type Pitch, VOICES, keySpec, signatureAlter, fracToNumber } from "@plmbr/music-core";
import type { Severity } from "@plmbr/rules";

export const SEVERITY_COLOR: Record<Severity, string> = {
  error: "#b3261e",
  warning: "#a15c00",
  suggestion: "#2f5d8a",
  alternative: "#2e7d4f",
};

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

function vfKey(p: Pitch): string {
  const acc = p.alter === 1 ? "#" : p.alter === -1 ? "b" : p.alter === 2 ? "##" : p.alter === -2 ? "bb" : "";
  return `${p.step.toLowerCase()}${acc}/${p.octave}`;
}

/** Grand-staff SATB rendering with VexFlow. Soprano/tenor stems up, alto/bass stems down. */
export function Score({ chorale, given, numerals, noteMarks, columnMarks, selected, playing, onSelect, label }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [fontsReady, setFontsReady] = useState(false);
  const [width, setWidth] = useState(800);
  const colX = useRef<number[]>([]);

  useEffect(() => {
    void document.fonts.ready.then(() => setFontsReady(true));
  }, []);

  useEffect(() => {
    const el = host.current?.parentElement;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const div = host.current;
    if (!div || !fontsReady) return;
    div.innerHTML = "";
    const n = chorale.slices.length;
    const ks = keySpec(chorale.key);
    const measureLen = chorale.meter.beats / chorale.meter.beatUnit;
    const minW = 150 + n * 74;
    const W = Math.max(width - 4, minW);
    const H = 300;
    const renderer = new Renderer(div, Renderer.Backends.SVG);
    renderer.resize(W, H);
    const ctx = renderer.getContext();
    const svg = div.querySelector("svg")!;
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", label);

    const x0 = 10;
    const treble = new Stave(x0, 30, W - 20).addClef("treble").addKeySignature(ks).addTimeSignature(`${chorale.meter.beats}/${chorale.meter.beatUnit}`);
    const bass = new Stave(x0, 150, W - 20).addClef("bass").addKeySignature(ks).addTimeSignature(`${chorale.meter.beats}/${chorale.meter.beatUnit}`);
    treble.setContext(ctx).draw();
    bass.setContext(ctx).draw();
    new StaveConnector(treble, bass).setType("brace").setContext(ctx).draw();
    new StaveConnector(treble, bass).setType("singleLeft").setContext(ctx).draw();
    new StaveConnector(treble, bass).setType("singleRight").setContext(ctx).draw();

    const tickables: Record<Voice, Tickable[]> = { S: [], A: [], T: [], B: [] };
    const anchors: Tickable[][] = VOICES.map(() => []); // per voice: note per slice (no barnotes)
    let measurePos = 0;
    chorale.slices.forEach((s, i) => {
      const len = fracToNumber(s.duration);
      const d = DUR[String(len)] ?? { code: "q", dots: 0 };
      VOICES.forEach((v, vi) => {
        const p = s.pitches[v];
        const clef = v === "S" || v === "A" ? "treble" : "bass";
        let note: Tickable;
        if (p) {
          const sn = new StaveNote({ keys: [vfKey(p)], duration: d.code, clef, stemDirection: v === "S" || v === "T" ? 1 : -1 });
          if (p.alter !== signatureAlter(chorale.key, p.step)) sn.addModifier(new Accidental(ACC[p.alter] ?? "n"), 0);
          if (d.dots) Dot.buildAndAttach([sn], { all: true });
          const mark = noteMarks?.get(`${i}-${v}`);
          const isGiven = given?.[v][i];
          if (mark) sn.setStyle({ fillStyle: SEVERITY_COLOR[mark], strokeStyle: SEVERITY_COLOR[mark] });
          else if (!isGiven && given) sn.setStyle({ fillStyle: "#1d4b5c", strokeStyle: "#1d4b5c" });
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
        for (const v of VOICES) tickables[v].push(new BarNote());
      } else if (measurePos > measureLen + 1e-9) {
        measurePos = measurePos % measureLen;
      }
    });

    const mk = (v: Voice) => new VFVoice({ numBeats: 4, beatValue: 4 }).setMode(VFVoice.Mode.SOFT).addTickables(tickables[v]);
    const vS = mk("S"), vA = mk("A"), vT = mk("T"), vB = mk("B");
    const fmt = new Formatter();
    fmt.joinVoices([vS, vA]).joinVoices([vT, vB]);
    const startX = Math.max(treble.getNoteStartX(), bass.getNoteStartX());
    treble.setNoteStartX(startX);
    bass.setNoteStartX(startX);
    fmt.format([vS, vA, vT, vB], W - 20 - (startX - x0) - 30);
    vS.draw(ctx, treble);
    vA.draw(ctx, treble);
    vT.draw(ctx, bass);
    vB.draw(ctx, bass);

    // Overlays: column hit areas, selection, playback cursor, numerals, markers.
    const NS = "http://www.w3.org/2000/svg";
    const top = treble.getYForLine(0) - 22;
    const bottom = bass.getYForLine(4) + 18;
    const xs = chorale.slices.map((_, i) => {
      const t = anchors.map((a) => a[i]!).find((x) => !(x instanceof GhostNote)) ?? anchors[0]![i]!;
      return t.getAbsoluteX() + 6;
    });
    colX.current = xs;
    const overlay = document.createElementNS(NS, "g");
    svg.insertBefore(overlay, svg.firstChild);
    xs.forEach((x, i) => {
      const next = xs[i + 1] ?? W - 20;
      const prev = i === 0 ? startX - 6 : (xs[i - 1]! + x) / 2;
      const right = i === xs.length - 1 ? W - 24 : (x + next) / 2;
      const r = document.createElementNS(NS, "rect");
      r.setAttribute("x", String(prev));
      r.setAttribute("y", String(top));
      r.setAttribute("width", String(right - prev));
      r.setAttribute("height", String(bottom - top));
      r.setAttribute("rx", "6");
      r.setAttribute("stroke", "none");
      const fill = playing === i ? "rgba(46,125,79,0.16)" : selected === i ? "rgba(29,75,92,0.10)" : "transparent";
      r.setAttribute("fill", fill);
      r.setAttribute("data-col", String(i));
      r.style.cursor = onSelect ? "pointer" : "default";
      overlay.appendChild(r);

      const num = numerals?.[i];
      if (num) {
        const tx = document.createElementNS(NS, "text");
        tx.setAttribute("x", String(x));
        tx.setAttribute("y", String(bottom + 22));
        tx.setAttribute("text-anchor", "middle");
        tx.setAttribute("class", "numeral");
        tx.textContent = num;
        svg.appendChild(tx);
      }
      const cm = columnMarks?.get(i);
      if (cm) {
        const g = document.createElementNS(NS, "g");
        const c = document.createElementNS(NS, cm === "error" ? "rect" : "polygon");
        const cy = top - 4;
        if (cm === "error") {
          c.setAttribute("x", String(x - 6));
          c.setAttribute("y", String(cy - 6));
          c.setAttribute("width", "12");
          c.setAttribute("height", "12");
          c.setAttribute("rx", "2");
        } else {
          c.setAttribute("points", `${x},${cy - 7} ${x + 7},${cy + 6} ${x - 7},${cy + 6}`);
        }
        c.setAttribute("fill", SEVERITY_COLOR[cm]);
        const title = document.createElementNS(NS, "title");
        title.textContent = cm;
        g.appendChild(title);
        g.appendChild(c);
        svg.appendChild(g);
      }
    });
  }, [chorale, given, numerals, noteMarks, columnMarks, selected, playing, fontsReady, width, label, onSelect]);

  return (
    <div
      className="score"
      ref={host}
      onClick={(e) => {
        if (!onSelect || !colX.current.length) return;
        const svg = host.current?.querySelector("svg");
        if (!svg) return;
        const x = e.clientX - svg.getBoundingClientRect().left;
        let best = 0;
        colX.current.forEach((cx, i) => {
          if (Math.abs(cx - x) < Math.abs(colX.current[best]! - x)) best = i;
        });
        onSelect(best);
      }}
    />
  );
}
