import { describe, expect, it } from "vitest";
import { type Chorale, type Slice, P, parseKey, frac, toMusicXML } from "@plmmr/music-core";

function chorale(cols: string[], durs: [number, number][], key = "C", beats = 4, phraseEndAt: number[] = []): Chorale {
  let on = frac(0);
  const slices: Slice[] = cols.map((satb, i) => {
    const [S, A, T, B] = satb.split(/\s+/).map((x) => (x === "_" ? null : P(x)));
    const d = frac(...durs[i]!);
    const s: Slice = { onset: on, duration: d, pitches: { S: S ?? null, A: A ?? null, T: T ?? null, B: B ?? null }, phraseEnd: phraseEndAt.includes(i) };
    on = frac(on.n * d.d + d.n * on.d, on.d * d.d);
    return s;
  });
  return { key: parseKey(key), meter: { beats, beatUnit: 4 }, slices };
}

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;

describe("MusicXML export", () => {
  const ch = chorale(["E5 G4 C4 C3", "F5 A4 C4 F3", "D5 G4 B3 G3", "C5 G4 E4 C3"], [[1, 2], [1, 2], [1, 2], [1, 2]], "C", 4, [1]);

  it("grand staff: one part, two staves, numerals as lyrics, breath mark", () => {
    const x = toMusicXML(ch, { layout: "grand", title: "Test", numerals: ["I", "IV", "V", "I"] });
    expect(count(x, /<part id=/g)).toBe(1);
    expect(x).toContain("<staves>2</staves>");
    expect(count(x, /<measure number=/g)).toBe(2);
    expect(count(x, /<note>/g)).toBe(16);
    expect(count(x, /<lyric /g)).toBe(4);
    expect(count(x, /<breath-mark\/>/g)).toBe(4); // one per voice on slice 2
    expect(x).toContain("<bar-style>light-heavy</bar-style>");
  });

  it("choral: four parts, tenor in treble-8vb", () => {
    const x = toMusicXML(ch, { layout: "choral", voiceNames: ["Sopraan", "Alt", "Tenor", "Bas"] });
    expect(count(x, /<part id=/g)).toBe(4);
    expect(x).toContain("<clef-octave-change>-1</clef-octave-change>");
    expect(x).toContain("<part-name>Sopraan</part-name>");
  });

  it("splits a note over the bar line into tied notes and keeps accidentals", () => {
    // 3/4: half, half (crosses the bar), half
    const c = chorale(["F#5 A4 D4 D3", "G5 B4 D4 G2", "F#5 A4 D4 D3"], [[1, 2], [1, 2], [1, 2]], "C", 3);
    const x = toMusicXML(c, { layout: "grand" });
    expect(count(x, /<tie type="start"\/>/g)).toBe(4);
    expect(count(x, /<accidental>sharp<\/accidental>/g)).toBeGreaterThanOrEqual(2);
  });

  it("writes rests for empty voices of an unfinished exercise", () => {
    const c = chorale(["E5 _ _ C3", "_ _ _ G2"], [[1, 2], [1, 2]]);
    expect(count(toMusicXML(c), /<rest\/>/g)).toBe(5); // 8 voice-slots, 3 written
  });
});
