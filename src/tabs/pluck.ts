// Fretline's own pluck: plays a tab note or chord (standard tuning, with the
// capo) so 1 by 1 can sound each note clearly while the video waits.
import { pluckSamples } from "../tuner/tones";
import type { TabNote } from "./tab";

/** MIDI note of each open string (1 = high e … 6 = low E). */
const OPEN_MIDI = [0, 64, 59, 55, 50, 45, 40];
/** Natural harmonics: how far above the open string they sound. */
const HARMONIC: Record<number, number> = { 12: 12, 7: 19, 19: 19, 5: 24, 24: 24, 4: 28, 9: 28 };

export function noteFreq(n: Pick<TabNote, "string" | "fret" | "tech">, capo = 0): number {
  const up = n.tech === "harmonic" ? (HARMONIC[n.fret] ?? n.fret) : n.fret;
  const midi = OPEN_MIDI[n.string] + up + capo;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * When each note of a column starts (seconds after the first): together
 * notes at once, a strummed chord rolled across the strings (down = low to
 * high, up = high to low).
 */
export function rollTimes(notes: Pick<TabNote, "string" | "strum">[], gap = 0.03): number[] {
  const strum = notes.find((n) => n.strum)?.strum;
  if (!strum) return notes.map(() => 0);
  const order = notes.map((n, i) => ({ s: n.string, i })).sort((a, b) => (strum === "down" ? b.s - a.s : a.s - b.s));
  const at = new Array<number>(notes.length).fill(0);
  order.forEach((o, k) => (at[o.i] = k * gap));
  return at;
}

let ctx: AudioContext | null = null;
const cache = new Map<string, AudioBuffer>();
let playing: { src: AudioScheduledSourceNode; gain: GainNode }[] = [];

function context(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

function pluckBuffer(ac: AudioContext, freq: number): AudioBuffer {
  const key = freq.toFixed(2);
  let buf = cache.get(key);
  if (!buf) {
    const samples = pluckSamples(freq, ac.sampleRate, 2.2);
    buf = ac.createBuffer(1, samples.length, ac.sampleRate);
    buf.getChannelData(0).set(samples);
    cache.set(key, buf);
  }
  return buf;
}

/** A slap on muted strings: a short thump. */
function slapBuffer(ac: AudioContext): AudioBuffer {
  let buf = cache.get("slap");
  if (!buf) {
    const n = Math.round(ac.sampleRate * 0.09);
    buf = ac.createBuffer(1, n, ac.sampleRate);
    const d = buf.getChannelData(0);
    let seed = 777;
    let lp = 0;
    for (let i = 0; i < n; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const noise = (seed / 0x7fffffff) * 2 - 1;
      lp += 0.25 * (noise - lp);
      d[i] = lp * Math.exp(-i / (ac.sampleRate * 0.018)) * 1.6;
    }
    cache.set("slap", buf);
  }
  return buf;
}

export function stopPluck(): void {
  if (!ctx) return;
  const t = ctx.currentTime;
  for (const p of playing) {
    p.gain.gain.setValueAtTime(p.gain.gain.value, t);
    p.gain.gain.linearRampToValueAtTime(0, t + 0.05);
    try {
      p.src.stop(t + 0.06);
    } catch {
      /* already stopped */
    }
  }
  playing = [];
}

/** The sound engine, woken up (a tap must have happened first). */
export async function audio(): Promise<AudioContext> {
  const ac = context();
  if (ac.state !== "running") await ac.resume().catch(() => {});
  return ac;
}

/** Play a column at an exact moment on the audio clock (`when`, seconds). */
export function scheduleColumn(ac: AudioContext, notes: TabNote[], capo: number, when: number): void {
  const at = rollTimes(notes);
  const level = 0.85 / Math.sqrt(Math.max(1, notes.length));
  notes.forEach((n, i) => {
    const src = ac.createBufferSource();
    src.buffer = n.tech === "mute" ? slapBuffer(ac) : pluckBuffer(ac, noteFreq(n, capo));
    const gain = ac.createGain();
    gain.gain.value = level;
    src.connect(gain).connect(ac.destination);
    src.onended = () => (playing = playing.filter((p) => p.src !== src));
    playing.push({ src, gain });
    src.start(Math.max(ac.currentTime, when + at[i]));
  });
}

/** A metronome click at `when` (louder and higher on the first beat). */
export function scheduleClick(ac: AudioContext, when: number, accent: boolean, volume = 0.6): void {
  const osc = ac.createOscillator();
  osc.frequency.value = accent ? 1760 : 1175;
  const gain = ac.createGain();
  const t = Math.max(ac.currentTime, when);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume * (accent ? 1 : 0.65), t + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
  osc.connect(gain).connect(ac.destination);
  const src = osc;
  osc.onended = () => (playing = playing.filter((p) => p.src !== src));
  playing.push({ src, gain });
  osc.start(t);
  osc.stop(t + 0.06);
}

/** Play one column of the tab (a note, notes together, or a strum). */
export async function playColumn(notes: TabNote[], capo = 0): Promise<void> {
  if (!notes.length) return;
  stopPluck();
  const ac = await audio();
  scheduleColumn(ac, notes, capo, ac.currentTime + 0.02);
}

/** A pitch (MIDI number) with the pluck sound, at `when` on the audio clock. */
export function scheduleMidi(ac: AudioContext, midi: number, when: number, level = 0.6): void {
  const src = ac.createBufferSource();
  src.buffer = pluckBuffer(ac, 440 * Math.pow(2, (midi - 69) / 12));
  const gain = ac.createGain();
  gain.gain.value = level;
  src.connect(gain).connect(ac.destination);
  src.onended = () => (playing = playing.filter((p) => p.src !== src));
  playing.push({ src, gain });
  src.start(Math.max(ac.currentTime, when));
}

/** Play pitches one after another (`gap` seconds apart), or together (a soft strum). */
export async function playMidis(midis: number[], gap = 0.5, together = false): Promise<number> {
  stopPluck();
  const ac = await audio();
  const t0 = ac.currentTime + 0.03;
  const level = together ? 0.75 / Math.sqrt(midis.length) : 0.6;
  midis.forEach((m, i) => scheduleMidi(ac, m, t0 + (together ? i * 0.025 : i * gap), level));
  return together ? 1.5 : midis.length * gap + 0.8;
}

/** Play groups of pitches one after another (chords strummed softly, or single notes), `gap` seconds apart. */
export async function playGroups(groups: number[][], gap = 1): Promise<number> {
  stopPluck();
  const ac = await audio();
  const t0 = ac.currentTime + 0.03;
  groups.forEach((g, k) => {
    const level = g.length > 1 ? 0.75 / Math.sqrt(g.length) : 0.6;
    g.forEach((m, i) => scheduleMidi(ac, m, t0 + k * gap + i * 0.025, level));
  });
  return groups.length * gap + 0.8;
}
