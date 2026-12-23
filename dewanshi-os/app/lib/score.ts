/* The sound of the opening: a heartbeat, one soft note for each new language,
   a swell, and a chord when it blooms. All made on the spot, nothing to download. */

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
// E♭ major pentatonic, climbing
const SCALE = [51, 53, 55, 58, 60, 63, 65, 67, 70, 72, 75, 77, 79, 82, 84, 87, 89, 91, 94];

export type Score = ReturnType<typeof createScore>;

export function createScore() {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  const c = new AC();
  const out = c.createGain();
  out.gain.value = 0.9;
  const lim = c.createDynamicsCompressor();
  lim.threshold.value = -14;
  lim.ratio.value = 6;
  out.connect(lim).connect(c.destination);

  // a room to ring in
  const echo = c.createDelay(1);
  echo.delayTime.value = 0.31;
  const back = c.createGain();
  back.gain.value = 0.42;
  const soft = c.createBiquadFilter();
  soft.type = "lowpass";
  soft.frequency.value = 2600;
  const wet = c.createGain();
  wet.gain.value = 0.34;
  echo.connect(soft).connect(back).connect(echo);
  soft.connect(wet).connect(out);
  const bus = c.createGain();
  bus.connect(out);
  bus.connect(echo);

  let beatTimer = 0;
  let noise: AudioBuffer | null = null;
  const hiss = () => {
    if (noise) return noise;
    noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return noise;
  };

  const bell = (m: number, vel: number, at = 0, len = 1.6) => {
    const t = c.currentTime + at;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    g.connect(bus);
    for (const [k, v] of [
      [1, 1],
      [2, 0.2],
      [3.01, 0.06],
    ]) {
      const o = c.createOscillator();
      o.frequency.value = hz(m) * k;
      const q = c.createGain();
      q.gain.value = v;
      o.connect(q).connect(g);
      o.start(t);
      o.stop(t + len + 0.05);
    }
  };

  const thump = (at: number, vel: number) => {
    const t = c.currentTime + at;
    const o = c.createOscillator();
    o.frequency.setValueAtTime(78, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.16);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.35);
  };

  return {
    resume: () => void c.resume().catch(() => {}),
    /** dhadak dhadak. `on` is called on each beat so the picture can beat with it */
    heart(on: () => void, every = 860) {
      clearInterval(beatTimer);
      const beat = () => {
        thump(0, 0.5);
        thump(0.24, 0.32);
        on();
      };
      beat();
      beatTimer = window.setInterval(beat, every);
    },
    /** one dhadak */
    beat(vel = 1) {
      thump(0, 0.62 * vel);
      thump(0.24, 0.4 * vel);
    },
    calm() {
      clearInterval(beatTimer);
    },
    /** language number k of n has just been written for the first time */
    word(k: number, n: number) {
      const f = k / n;
      const i = Math.min(SCALE.length - 1, Math.floor(f * (SCALE.length - 5)) + [0, 2, 4, 1, 3][k % 5]);
      bell(SCALE[i], 0.035 + 0.05 * f, 0, 1.1);
    },
    /** somebody has arrived: one soft bell, a little higher each time */
    note(k: number, vel = 1) {
      const m = SCALE[Math.min(SCALE.length - 1, 3 + k)];
      bell(m, 0.085 * vel, 0, 2.6);
      bell(m + 12, 0.02 * vel, 0.05, 1.8);
    },
    swell(sec: number) {
      const t = c.currentTime;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.075, t + sec);
      g.gain.exponentialRampToValueAtTime(0.0001, t + sec + 4.5);
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(220, t);
      lp.frequency.exponentialRampToValueAtTime(1900, t + sec);
      lp.frequency.exponentialRampToValueAtTime(400, t + sec + 4.5);
      g.connect(lp).connect(bus);
      [39, 51, 55, 58, 63].forEach((m, i) => {
        const o = c.createOscillator();
        o.type = "triangle";
        o.frequency.value = hz(m);
        o.detune.value = (i - 2) * 4;
        o.connect(g);
        o.start(t);
        o.stop(t + sec + 4.6);
      });
    },
    bloom() {
      [51, 58, 63, 67, 70, 75, 79, 82, 87].forEach((m, i) => bell(m, 0.13 - i * 0.007, i * 0.065, 3.4));
      thump(0, 0.6);
    },
    rush(sec: number, up = true) {
      const t = c.currentTime;
      const s = c.createBufferSource();
      s.buffer = hiss();
      s.loop = true;
      const f = c.createBiquadFilter();
      f.type = "bandpass";
      f.Q.value = 0.8;
      f.frequency.setValueAtTime(up ? 260 : 2600, t);
      f.frequency.exponentialRampToValueAtTime(up ? 2400 : 260, t + sec);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.10, t + sec * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + sec);
      s.connect(f).connect(g).connect(bus);
      s.start(t);
      s.stop(t + sec + 0.1);
    },
    /** a temple bell, struck once */
    temple(vel = 1) {
      const t = c.currentTime;
      const g = c.createGain();
      g.gain.value = 0.17 * vel;
      g.connect(bus);
      for (const [k, v, len] of [
        [0.5, 0.35, 6.5],
        [1, 1, 5.5],
        [1.006, 0.5, 5],
        [2.0, 0.5, 3.6],
        [2.74, 0.42, 2.6],
        [4.07, 0.22, 1.5],
        [5.43, 0.14, 0.9],
      ]) {
        const o = c.createOscillator();
        o.frequency.value = hz(70) * k;
        const q = c.createGain();
        q.gain.setValueAtTime(0.0001, t);
        q.gain.exponentialRampToValueAtTime(v, t + 0.004);
        q.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(q).connect(g);
        o.start(t);
        o.stop(t + len + 0.05);
      }
    },
    /** two heavy golden doors: the hinges, the stone under them, and the light behind */
    gate(sec = 3) {
      const t = c.currentTime;
      const s = c.createBufferSource();
      s.buffer = hiss();
      s.loop = true;
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.Q.value = 1.4;
      f.frequency.setValueAtTime(70, t);
      f.frequency.exponentialRampToValueAtTime(190, t + sec * 0.5);
      f.frequency.exponentialRampToValueAtTime(60, t + sec);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.42, t + 0.35);
      g.gain.setValueAtTime(0.42, t + sec * 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t + sec);
      s.connect(f).connect(g).connect(out);
      s.start(t);
      s.stop(t + sec + 0.1);
      thump(0.05, 0.7);
      thump(sec * 0.92, 0.55);
      // the light: a chord that opens with them
      [63, 67, 70, 75, 79, 82, 87].forEach((m, i) => bell(m, 0.05, 0.5 + i * sec * 0.105, 3.6));
    },
    /** the conch: one long breath */
    conch(sec = 3.4, vel = 1) {
      const t = c.currentTime;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.085 * vel, t + 0.5);
      g.gain.setValueAtTime(0.085 * vel, t + sec - 1.1);
      g.gain.exponentialRampToValueAtTime(0.0001, t + sec);
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.Q.value = 2.2;
      lp.frequency.setValueAtTime(420, t);
      lp.frequency.exponentialRampToValueAtTime(1150, t + sec * 0.5);
      lp.frequency.exponentialRampToValueAtTime(500, t + sec);
      lp.connect(g).connect(bus);
      const lfo = c.createOscillator();
      lfo.frequency.value = 5.2;
      const depth = c.createGain();
      depth.gain.setValueAtTime(0, t);
      depth.gain.linearRampToValueAtTime(7, t + 1.4);
      lfo.connect(depth);
      for (const [m, v, d] of [
        [63, 1, 0],
        [63, 0.7, 6],
        [75, 0.22, -4],
      ]) {
        const o = c.createOscillator();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(hz(m) * 0.955, t);
        o.frequency.exponentialRampToValueAtTime(hz(m), t + 0.65);
        o.detune.value = d;
        depth.connect(o.detune);
        const q = c.createGain();
        q.gain.value = v * 0.5;
        o.connect(q).connect(lp);
        o.start(t);
        o.stop(t + sec + 0.05);
      }
      const b = c.createBufferSource();
      b.buffer = hiss();
      b.loop = true;
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 900;
      const bg = c.createGain();
      bg.gain.value = 0.10;
      b.connect(bp).connect(bg).connect(g);
      b.start(t);
      b.stop(t + sec);
      lfo.start(t);
      lfo.stop(t + sec);
    },
    /** a tanpura under everything: sa, pa, sa */
    drone(sec: number, vel = 1) {
      const t = c.currentTime;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.075 * vel, t + Math.min(2, sec * 0.3));
      g.gain.setValueAtTime(0.075 * vel, t + sec * 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, t + sec);
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 900;
      lp.connect(g).connect(bus);
      [39, 46, 51, 51.05, 58].forEach((m, i) => {
        const o = c.createOscillator();
        o.type = i < 2 ? "triangle" : "sawtooth";
        o.frequency.value = hz(m);
        const q = c.createGain();
        const am = c.createOscillator();
        am.frequency.value = 0.19 + i * 0.07;
        const ad = c.createGain();
        ad.gain.value = i < 2 ? 0.25 : 0.09;
        q.gain.value = i < 2 ? 0.6 : 0.13;
        am.connect(ad).connect(q.gain);
        o.connect(q).connect(lp);
        o.start(t);
        am.start(t);
        o.stop(t + sec + 0.05);
        am.stop(t + sec + 0.05);
      });
    },
    /** one drop of water */
    drip(vel = 1) {
      const t = c.currentTime;
      for (const [at, f0, f1, v] of [
        [0, 520, 1480, 0.16],
        [0.09, 760, 1900, 0.07],
      ]) {
        const o = c.createOscillator();
        o.frequency.setValueAtTime(f0, t + at);
        o.frequency.exponentialRampToValueAtTime(f1, t + at + 0.07);
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t + at);
        g.gain.exponentialRampToValueAtTime(v * vel, t + at + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + at + 0.34);
        o.connect(g).connect(bus);
        o.start(t + at);
        o.stop(t + at + 0.4);
      }
    },
    /** falling for a long time: the wind gets louder and lower */
    fall(sec: number) {
      const t = c.currentTime;
      const s = c.createBufferSource();
      s.buffer = hiss();
      s.loop = true;
      const f = c.createBiquadFilter();
      f.type = "bandpass";
      f.Q.value = 0.55;
      f.frequency.setValueAtTime(1500, t);
      f.frequency.exponentialRampToValueAtTime(520, t + sec * 0.6);
      f.frequency.exponentialRampToValueAtTime(900, t + sec);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.035, t + sec * 0.25);
      g.gain.exponentialRampToValueAtTime(0.10, t + sec * 0.86);
      g.gain.exponentialRampToValueAtTime(0.0001, t + sec);
      s.connect(f).connect(g).connect(bus);
      s.start(t);
      s.stop(t + sec + 0.1);
      [87, 84, 82, 79, 77, 75, 72, 70, 67, 65, 63].forEach((m, i) => bell(m, 0.030, (i * sec * 0.8) / 11, 2.4));
    },
    spark(n = 6) {
      for (let i = 0; i < n; i++) bell([75, 79, 82, 87, 91, 94][i % 6], 0.05, i * 0.07, 1.5);
    },
    mute(on: boolean) {
      out.gain.cancelScheduledValues(c.currentTime);
      out.gain.setTargetAtTime(on ? 0 : 0.9, c.currentTime, 0.08);
    },
    end(sec = 1.2) {
      clearInterval(beatTimer);
      out.gain.setTargetAtTime(0, c.currentTime, sec / 3);
      window.setTimeout(() => void c.close().catch(() => {}), sec * 1000 + 600);
    },
  };
}
