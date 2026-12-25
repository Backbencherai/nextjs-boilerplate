/* A tiny music box, synthesised with WebAudio: an original, gentle
   I–vi–IV–V melody in E♭. Used only when the real song can't play
   (no mp3, YouTube blocked or not embeddable), so the site is never silent. */

type AC = typeof AudioContext;

export type MusicBox = {
  /** call inside the tap: creates/resumes the audio context */
  unlock: () => void;
  start: () => void;
  stop: (fadeMs?: number) => void;
  setMuted: (m: boolean) => void;
  readonly running: boolean;
};

const LEVEL = 0.42;

// chord roots (midi) per bar: E♭ – Cm – A♭ – B♭, twice
const BARS: { root: number; third: number; fifth: number }[] = [
  { root: 51, third: 55, fifth: 58 }, // E♭
  { root: 48, third: 51, fifth: 55 }, // Cm
  { root: 44, third: 48, fifth: 51 }, // A♭
  { root: 46, third: 50, fifth: 53 }, // B♭
];

// melody: [eighth index within 8 bars, midi, length in eighths]
const MELODY: [number, number, number][] = [
  [0, 79, 3], [3, 77, 1], [4, 75, 4],
  [8, 75, 2], [10, 74, 2], [12, 75, 2], [14, 79, 2],
  [16, 77, 3], [19, 75, 1], [20, 72, 4],
  [24, 74, 2], [26, 75, 2], [28, 77, 4],
  [32, 79, 3], [35, 82, 1], [36, 80, 4],
  [40, 79, 2], [42, 77, 2], [44, 75, 4],
  [48, 72, 2], [50, 75, 2], [52, 77, 2], [54, 79, 2],
  [56, 75, 6],
];
const ARP = [0, 2, 1, 2, 0, 2, 1, 2]; // which chord tone on each eighth: root, fifth, tenth…

/** `shift` moves the whole tune up or down (in half tones), `bpm` is how fast it goes */
export function createMusicBox({ shift = 0, bpm = 72 }: { shift?: number; bpm?: number } = {}): MusicBox | null {
  const EIGHTH = 60 / bpm / 2;
  const hz = (m: number) => 440 * Math.pow(2, (m + shift - 69) / 12);
  if (typeof window === "undefined") return null;
  const Ctor: AC | undefined = window.AudioContext || (window as unknown as { webkitAudioContext?: AC }).webkitAudioContext;
  if (!Ctor) return null;

  let ctx: AudioContext | null = null;
  let master: GainNode;
  let dry: GainNode;
  let timer = 0;
  let step = 0;
  let next = 0;
  let running = false;
  let muted = false;

  const build = () => {
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // soft echo for space
    const delay = ctx.createDelay(1);
    delay.delayTime.value = EIGHTH * 1.5;
    const fb = ctx.createGain();
    fb.gain.value = 0.3;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 2400;
    const wet = ctx.createGain();
    wet.gain.value = 0.3;
    delay.connect(tone).connect(fb).connect(delay);
    delay.connect(wet).connect(master);

    dry = ctx.createGain();
    dry.connect(master);
    dry.connect(delay);
  };

  const bell = (t: number, midi: number, vel: number, len = 2.2) => {
    const c = ctx!;
    const out = c.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(vel, t + 0.006);
    out.gain.exponentialRampToValueAtTime(0.0001, t + len);
    out.connect(dry);
    const f = hz(midi);
    ([[1, 1], [2, 0.22], [3.01, 0.07], [4.2, 0.03]] as const).forEach(([mult, g]) => {
      const o = c.createOscillator();
      o.type = "sine";
      o.frequency.value = f * mult;
      const og = c.createGain();
      og.gain.value = g;
      o.connect(og).connect(out);
      o.start(t);
      o.stop(t + len + 0.05);
    });
  };

  const pad = (t: number, bar: (typeof BARS)[number], len: number) => {
    const c = ctx!;
    const out = c.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(0.05, t + 0.9);
    out.gain.linearRampToValueAtTime(0.0001, t + len + 0.6);
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 900;
    out.connect(lp).connect(dry);
    [bar.root - 12, bar.fifth - 12, bar.third].forEach((m, i) => {
      const o = c.createOscillator();
      o.type = "triangle";
      o.frequency.value = hz(m);
      o.detune.value = i === 1 ? 4 : -3;
      o.connect(out);
      o.start(t);
      o.stop(t + len + 0.7);
    });
  };

  const schedule = () => {
    const c = ctx!;
    while (next < c.currentTime + 0.4) {
      const inLoop = step % 64;
      const bar = BARS[Math.floor(inLoop / 8) % 4];
      const e = inLoop % 8;
      if (e === 0) pad(next, bar, EIGHTH * 8);
      const tones = [bar.root + 12, bar.fifth + 12, bar.third + 24];
      bell(next, tones[ARP[e]], e === 0 ? 0.11 : 0.07, 1.8);
      for (const [at, midi, len] of MELODY) if (at === inLoop) bell(next, midi, 0.16, Math.max(1.6, len * EIGHTH * 2.2));
      next += EIGHTH;
      step++;
    }
  };

  const ramp = (to: number, ms: number) => {
    if (!ctx) return;
    const g = master.gain;
    const now = ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(to, now + ms / 1000);
  };

  return {
    unlock() {
      try {
        const nav = navigator as Navigator & { audioSession?: { type: string } };
        if (nav.audioSession) nav.audioSession.type = "playback"; // play even with the iPhone silent switch on
      } catch {}
      if (!ctx) build();
      ctx!.resume().catch(() => {});
      // a silent blip inside the gesture fully unlocks iOS
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      g.gain.value = 0;
      o.connect(g).connect(ctx!.destination);
      o.start();
      o.stop(ctx!.currentTime + 0.02);
    },
    start() {
      if (!ctx) build();
      if (running) return;
      running = true;
      ctx!.resume().catch(() => {});
      step = 0;
      next = ctx!.currentTime + 0.12;
      schedule();
      timer = window.setInterval(schedule, 120);
      ramp(muted ? 0 : LEVEL, 2500);
    },
    stop(fadeMs = 1500) {
      if (!running) return;
      running = false;
      ramp(0, fadeMs);
      window.setTimeout(() => {
        if (running) return;
        clearInterval(timer);
        void ctx?.suspend().catch(() => {}); // start() wakes it up again
      }, fadeMs + 100);
    },
    setMuted(m) {
      muted = m;
      if (running) ramp(m ? 0 : LEVEL, 400);
    },
    get running() {
      return running;
    },
  };
}
