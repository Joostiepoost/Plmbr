import type { Pitch } from "./pitch";
import { signatureAlter, signatureCount } from "./key";
import { type Chorale, type Fraction, type Voice, VOICES } from "./score";

/** Export options. */
export interface MusicXmlOptions {
  /** "grand": one part on two staves (S/A treble, T/B bass); "choral": four parts, tenor in treble-8vb. */
  layout?: "grand" | "choral";
  title?: string;
  /** Shown as the composer/credit line, e.g. "Plmmr · exercise u1-01". */
  credit?: string;
  /** Roman numerals per slice, written as lyrics under the bass. */
  numerals?: (string | null)[];
  /** Part or voice names, in S A T B order. */
  voiceNames?: [string, string, string, string];
  /** Optional colour (e.g. "#1D4B5C") for notes the student wrote; given notes stay black. */
  studentColor?: string;
  given?: Record<Voice, boolean[]>;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

interface Seg {
  measure: number;
  start: number; // divisions from the start of its measure
  len: number;
  pitch: Pitch | null;
  tieStart: boolean;
  tieStop: boolean;
  slice: number;
  first: boolean; // first segment of its slice (carries the numeral)
  last: boolean; // last segment of its slice (carries the breath mark)
}

/** Split a length into notatable values (whole … 16th, single dots), largest first. */
function pieces(len: number, q: number): { len: number; type: string; dot: boolean }[] {
  const vals: { len: number; type: string; dot: boolean }[] = [];
  for (const [mult, type] of [[4, "whole"], [2, "half"], [1, "quarter"], [0.5, "eighth"], [0.25, "16th"], [0.125, "32nd"]] as const) {
    const base = q * mult;
    if (Number.isInteger(base * 1.5) && base >= 1) vals.push({ len: base * 1.5, type, dot: true });
    if (Number.isInteger(base) && base >= 1) vals.push({ len: base, type, dot: false });
  }
  vals.sort((a, b) => b.len - a.len);
  const out: { len: number; type: string; dot: boolean }[] = [];
  let rest = len;
  while (rest > 0) {
    const v = vals.find((x) => x.len <= rest);
    if (!v) throw new Error(`cannot notate a length of ${rest} divisions`);
    out.push(v);
    rest -= v.len;
  }
  return out;
}

const ACCIDENTAL: Record<number, string> = { [-2]: "flat-flat", [-1]: "flat", 0: "natural", 1: "sharp", 2: "double-sharp" };

/** Write a four-part chorale as MusicXML 4.0 (partwise), ready for MuseScore, Dorico, Sibelius or Finale. */
export function toMusicXML(ch: Chorale, opts: MusicXmlOptions = {}): string {
  const layout = opts.layout ?? "grand";
  const names = opts.voiceNames ?? ["Soprano", "Alto", "Tenor", "Bass"];
  // Divisions per quarter: enough to express every onset and duration exactly.
  const quarters = (f: Fraction) => ({ n: f.n * 4, d: f.d });
  let q = 1;
  for (const s of ch.slices) {
    for (const f of [quarters(s.onset), quarters(s.duration)]) q = lcm(q, f.d / gcd(f.n, f.d));
  }
  const div = (f: Fraction) => (f.n * 4 * q) / f.d;
  const measureLen = (ch.meter.beats * 4 * q) / ch.meter.beatUnit;
  const end = ch.slices.length ? Math.max(...ch.slices.map((s) => div(s.onset) + div(s.duration))) : measureLen;
  const nMeasures = Math.max(1, Math.ceil(end / measureLen));

  const segsOf = (v: Voice): Seg[] => {
    const out: Seg[] = [];
    let cursor = 0;
    const push = (from: number, len: number, pitch: Pitch | null, slice: number) => {
      let pos = from;
      let left = len;
      const parts: Seg[] = [];
      while (left > 0) {
        const m = Math.floor(pos / measureLen);
        const inM = pos - m * measureLen;
        const take = Math.min(left, measureLen - inM);
        parts.push({ measure: m, start: inM, len: take, pitch, tieStart: false, tieStop: false, slice, first: false, last: false });
        pos += take;
        left -= take;
      }
      parts.forEach((p, k) => {
        p.first = k === 0;
        p.last = k === parts.length - 1;
        if (pitch) {
          p.tieStart = k < parts.length - 1;
          p.tieStop = k > 0;
        }
      });
      out.push(...parts);
    };
    ch.slices.forEach((s, i) => {
      const on = div(s.onset);
      if (on > cursor) push(cursor, on - cursor, null, -1); // gap → rest
      push(on, div(s.duration), s.pitches[v] ?? null, i);
      cursor = on + div(s.duration);
    });
    if (cursor < nMeasures * measureLen) push(cursor, nMeasures * measureLen - cursor, null, -1);
    return out;
  };
  const segs: Record<Voice, Seg[]> = { S: segsOf("S"), A: segsOf("A"), T: segsOf("T"), B: segsOf("B") };

  const fifths = signatureCount(ch.key);
  const stem = (v: Voice) => (layout === "grand" ? (v === "S" || v === "T" ? "up" : "down") : null);
  const staffOf = (v: Voice) => (layout === "grand" ? (v === "S" || v === "A" ? 1 : 2) : null);
  const voiceNo = (v: Voice) => (layout === "grand" ? { S: 1, A: 2, T: 5, B: 6 }[v] : 1);

  const notesFor = (v: Voice, m: number): string => {
    const out: string[] = [];
    const shown = new Map<string, number>(); // accidental state within the measure, per pitch letter + octave
    for (const sg of segs[v].filter((x) => x.measure === m)) {
      const ps = pieces(sg.len, q);
      ps.forEach((pc, k) => {
        const tieIn = sg.tieStop || k > 0;
        const tieOut = sg.tieStart || k < ps.length - 1;
        const x: string[] = [];
        const isStudent = !!sg.pitch && !!opts.given && sg.slice >= 0 && !opts.given[v][sg.slice];
        const color = isStudent && opts.studentColor ? ` color="${opts.studentColor}"` : "";
        x.push(`<note${color}>`);
        if (sg.pitch) {
          const p = sg.pitch;
          x.push(`<pitch><step>${p.step}</step>${p.alter ? `<alter>${p.alter}</alter>` : ""}<octave>${p.octave}</octave></pitch>`);
        } else {
          x.push(`<rest/>`);
        }
        x.push(`<duration>${pc.len}</duration>`);
        if (sg.pitch && tieIn) x.push(`<tie type="stop"/>`);
        if (sg.pitch && tieOut) x.push(`<tie type="start"/>`);
        x.push(`<voice>${voiceNo(v)}</voice><type>${pc.type}</type>${pc.dot ? "<dot/>" : ""}`);
        if (sg.pitch) {
          const p = sg.pitch;
          const key = `${p.step}${p.octave}`;
          const before = shown.get(key) ?? signatureAlter(ch.key, p.step);
          if (p.alter !== before && !tieIn) x.push(`<accidental>${ACCIDENTAL[p.alter] ?? "natural"}</accidental>`);
          shown.set(key, p.alter);
          const st = stem(v);
          if (st) x.push(`<stem>${st}</stem>`);
        }
        const sf = staffOf(v);
        if (sf) x.push(`<staff>${sf}</staff>`);
        const nots: string[] = [];
        if (sg.pitch && tieIn) nots.push(`<tied type="stop"/>`);
        if (sg.pitch && tieOut) nots.push(`<tied type="start"/>`);
        const lastPiece = sg.last && k === ps.length - 1;
        if (lastPiece && sg.slice >= 0 && ch.slices[sg.slice]?.phraseEnd && sg.pitch) nots.push(`<articulations><breath-mark/></articulations>`);
        if (nots.length) x.push(`<notations>${nots.join("")}</notations>`);
        const num = v === "B" && sg.first && k === 0 && sg.slice >= 0 ? opts.numerals?.[sg.slice] : null;
        if (num && sg.pitch) x.push(`<lyric number="1" placement="below"><syllabic>single</syllabic><text>${esc(num)}</text></lyric>`);
        x.push(`</note>`);
        out.push(x.join(""));
      });
    }
    return out.join("\n");
  };

  const attributes = (clefs: string) =>
    `<attributes><divisions>${q}</divisions><key><fifths>${fifths}</fifths><mode>${ch.key.mode}</mode></key>` +
    `<time><beats>${ch.meter.beats}</beats><beat-type>${ch.meter.beatUnit}</beat-type></time>${clefs}</attributes>`;
  const barline = (m: number) => (m === nMeasures - 1 ? `<barline location="right"><bar-style>light-heavy</bar-style></barline>` : "");

  const parts: { id: string; name: string; body: string }[] = [];
  if (layout === "grand") {
    const ms: string[] = [];
    for (let m = 0; m < nMeasures; m++) {
      const head = m === 0 ? attributes(`<staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef>`) : "";
      const back = `<backup><duration>${measureLen}</duration></backup>`;
      ms.push(`<measure number="${m + 1}">${head}\n${notesFor("S", m)}\n${back}\n${notesFor("A", m)}\n${back}\n${notesFor("T", m)}\n${back}\n${notesFor("B", m)}\n${barline(m)}</measure>`);
    }
    parts.push({ id: "P1", name: names.join(" · "), body: ms.join("\n") });
  } else {
    VOICES.forEach((v, vi) => {
      const clef =
        v === "B"
          ? `<clef><sign>F</sign><line>4</line></clef>`
          : v === "T"
            ? `<clef><sign>G</sign><line>2</line><clef-octave-change>-1</clef-octave-change></clef>`
            : `<clef><sign>G</sign><line>2</line></clef>`;
      const ms: string[] = [];
      for (let m = 0; m < nMeasures; m++) ms.push(`<measure number="${m + 1}">${m === 0 ? attributes(clef) : ""}\n${notesFor(v, m)}\n${barline(m)}</measure>`);
      parts.push({ id: `P${vi + 1}`, name: names[vi]!, body: ms.join("\n") });
    });
  }

  const partList =
    layout === "grand"
      ? `<score-part id="P1"><part-name print-object="no">${esc(parts[0]!.name)}</part-name></score-part>`
      : `<part-group type="start" number="1"><group-symbol>bracket</group-symbol></part-group>` +
        parts.map((p) => `<score-part id="${p.id}"><part-name>${esc(p.name)}</part-name></score-part>`).join("") +
        `<part-group type="stop" number="1"/>`;

  return [
    `<?xml version="1.0" encoding="UTF-8" standalone="no"?>`,
    `<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">`,
    `<score-partwise version="4.0">`,
    opts.title ? `<work><work-title>${esc(opts.title)}</work-title></work>` : "",
    `<identification>${opts.credit ? `<creator type="composer">${esc(opts.credit)}</creator>` : ""}<encoding><software>Plmmr</software><encoding-date>${new Date().toISOString().slice(0, 10)}</encoding-date></encoding></identification>`,
    `<part-list>${partList}</part-list>`,
    ...parts.map((p) => `<part id="${p.id}">\n${p.body}\n</part>`),
    `</score-partwise>`,
    "",
  ].join("\n");
}
