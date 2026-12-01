import { type Chorale, type Voice, VOICES, fracToNumber, midi } from "@plmmr/music-core";

/**
 * Minimal Web Audio playback: one soft organ-like tone per voice. No samples, no dependency —
 * enough to hear voice leading. A sampled piano/choir can replace this behind the same interface.
 */
let ctx: AudioContext | null = null;
let active: { stop: () => void } | null = null;

const VOICE_GAIN: Record<Voice, number> = { S: 0.2, A: 0.14, T: 0.14, B: 0.18 };

function tone(ac: AudioContext, out: AudioNode, freq: number, start: number, dur: number, gain: number) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(gain, start + 0.03);
  g.gain.setValueAtTime(gain, start + Math.max(0.05, dur - 0.08));
  g.gain.linearRampToValueAtTime(0, start + dur);
  g.connect(out);
  const partials = [1, 2, 3];
  const amps = [1, 0.35, 0.12];
  const oscs = partials.map((p, i) => {
    const o = ac.createOscillator();
    o.type = "sine";
    o.frequency.value = freq * p;
    const pg = ac.createGain();
    pg.gain.value = amps[i]!;
    o.connect(pg).connect(g);
    o.start(start);
    o.stop(start + dur + 0.02);
    return o;
  });
  return oscs;
}

export interface PlayOptions {
  /** Quarter notes per minute. */
  bpm: number;
  muted: Partial<Record<Voice, boolean>>;
  from?: number;
  onSlice?: (i: number | null) => void;
}

export function stop() {
  active?.stop();
  active = null;
}

export function play(chorale: Chorale, opts: PlayOptions) {
  stop();
  ctx ??= new AudioContext();
  const ac = ctx;
  void ac.resume();
  const master = ac.createGain();
  master.gain.value = 0.8;
  master.connect(ac.destination);
  const wholeSec = (60 / opts.bpm) * 4;
  const t0 = ac.currentTime + 0.08;
  const from = opts.from ?? 0;
  const startOnset = fracToNumber(chorale.slices[from]?.onset ?? { n: 0, d: 1 });
  const timers: number[] = [];
  const oscs: OscillatorNode[] = [];
  chorale.slices.forEach((s, i) => {
    if (i < from) return;
    const start = t0 + (fracToNumber(s.onset) - startOnset) * wholeSec;
    const dur = fracToNumber(s.duration) * wholeSec * 0.97;
    for (const v of VOICES) {
      const p = s.pitches[v];
      if (!p || opts.muted[v]) continue;
      const f = 440 * Math.pow(2, (midi(p) - 69) / 12);
      oscs.push(...tone(ac, master, f, start, dur, VOICE_GAIN[v]));
    }
    timers.push(window.setTimeout(() => opts.onSlice?.(i), (start - ac.currentTime) * 1000));
  });
  const last = chorale.slices[chorale.slices.length - 1];
  const end = last ? t0 + (fracToNumber(last.onset) + fracToNumber(last.duration) - startOnset) * wholeSec : t0;
  timers.push(window.setTimeout(() => opts.onSlice?.(null), (end - ac.currentTime) * 1000 + 50));
  active = {
    stop: () => {
      timers.forEach((t) => clearTimeout(t));
      const now = ac.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0, now + 0.05);
      oscs.forEach((o) => {
        try {
          o.stop(now + 0.06);
        } catch {
          /* already stopped */
        }
      });
      opts.onSlice?.(null);
    },
  };
}
