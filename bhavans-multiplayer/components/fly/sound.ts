"use client";
/* Sound: your engine and your partner's (synthesised live, getting louder as they come close), rushing wind,
   rain and a soft chime when love arrives; plus the real world, from field recordings (Wikimedia Commons):
   birdsong over the fields, insects at dusk, the hum of the train, and the zoo's lions, elephants and zebras,
   heard from where they really are (in 3D, arriving late from far away, as sound does). */

const SFX = ["birds", "cicadas", "train", "lion", "elephant", "zebra", "peacock", "horn"] as const;
export type Sfx = (typeof SFX)[number];
const BED = { birds: 0.32, cicadas: 0.16, train: 0.5 } as const; // loudness of each looping bed at full level
type Bed = keyof typeof BED;

type Eng = { osc: OscillatorNode; sub: OscillatorNode; gain: GainNode; filter: BiquadFilterNode; pan: StereoPannerNode };

export class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private me: Eng | null = null;
  private partner: Eng | null = null;
  private wind: { gain: GainNode; filter: BiquadFilterNode } | null = null;
  private rain: GainNode | null = null;
  private world: BiquadFilterNode | null = null; // ambience and calls pass through here (muffled inside a car)
  private bufs = new Map<Sfx, AudioBuffer>();
  private beds: Partial<Record<Bed, GainNode>> = {};
  private ear = { x: 0, y: 0, z: 0 };
  volume = 0.7;

  start() {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      this.ctx = ctx;
      const master = ctx.createGain();
      master.gain.value = this.volume;
      master.connect(ctx.destination);
      this.master = master;
      this.me = this.engine(0.22);
      this.partner = this.engine(0);
      const noise = this.noise();
      const wf = ctx.createBiquadFilter();
      wf.type = "bandpass";
      wf.frequency.value = 600;
      wf.Q.value = 0.6;
      const wg = ctx.createGain();
      wg.gain.value = 0;
      noise.connect(wf).connect(wg).connect(master);
      this.wind = { gain: wg, filter: wf };
      const rf = ctx.createBiquadFilter();
      rf.type = "highpass";
      rf.frequency.value = 2500;
      const rg = ctx.createGain();
      rg.gain.value = 0;
      noise.connect(rf).connect(rg).connect(master);
      this.rain = rg;
      const world = ctx.createBiquadFilter();
      world.type = "lowpass";
      world.frequency.value = 20000;
      world.connect(master);
      this.world = world;
      void this.load();
    } catch {
      this.ctx = null;
    }
  }

  private async load() {
    const ctx = this.ctx;
    if (!ctx) return;
    await Promise.all(
      SFX.map(async (n) => {
        try {
          const data = await (await fetch(`/sfx/${n}.mp3`)).arrayBuffer();
          this.bufs.set(n, await ctx.decodeAudioData(data));
        } catch {
          /* (that one stays silent) */
        }
      })
    );
  }

  /** Where your ears are (the camera) and which way they face. */
  listen(px: number, py: number, pz: number, fx: number, fy: number, fz: number, ux: number, uy: number, uz: number) {
    const L = this.ctx?.listener as (AudioListener & { setPosition?: (...a: number[]) => void; setOrientation?: (...a: number[]) => void }) | undefined;
    if (!L) return;
    this.ear = { x: px, y: py, z: pz };
    if (L.positionX) {
      L.positionX.value = px;
      L.positionY.value = py;
      L.positionZ.value = pz;
      L.forwardX.value = fx;
      L.forwardY.value = fy;
      L.forwardZ.value = fz;
      L.upX.value = ux;
      L.upY.value = uy;
      L.upZ.value = uz;
    } else {
      L.setPosition?.(px, py, pz);
      L.setOrientation?.(fx, fy, fz, ux, uy, uz);
    }
  }

  /** The looping backgrounds (0..1 each), and how muffled the outside world is (0 open air, 1 sealed cabin). */
  ambience(level: Partial<Record<Bed, number>>, muffle: number) {
    const ctx = this.ctx;
    if (!ctx || !this.world) return;
    const t = ctx.currentTime;
    for (const k of Object.keys(BED) as Bed[]) {
      const want = Math.max(0, Math.min(1, level[k] ?? 0));
      let g = this.beds[k];
      if (!g) {
        const b = this.bufs.get(k);
        if (!b || want <= 0) continue;
        const src = ctx.createBufferSource();
        src.buffer = b;
        src.loop = true;
        g = ctx.createGain();
        g.gain.value = 0;
        src.connect(g).connect(k === "train" ? this.master! : this.world);
        src.start(0, Math.random() * b.duration);
        this.beds[k] = g;
      }
      g.gain.setTargetAtTime(want * BED[k], t, 0.8);
    }
    this.world.frequency.setTargetAtTime(20000 * Math.pow(1 - Math.min(0.95, muffle), 3) + 700, t, 0.15);
  }

  /** A real sound from a place in the world: it fades with distance and arrives late from far away. */
  emit(name: Sfx, x: number, y: number, z: number, vol = 1, near = 40) {
    const ctx = this.ctx;
    const b = this.bufs.get(name);
    if (!ctx || !b || !this.world) return;
    const d = Math.hypot(x - this.ear.x, y - this.ear.y, z - this.ear.z);
    if (d > near * 60) return;
    const src = ctx.createBufferSource();
    src.buffer = b;
    src.playbackRate.value = 0.96 + Math.random() * 0.08;
    const pn = ctx.createPanner();
    pn.panningModel = "equalpower";
    pn.distanceModel = "inverse";
    pn.refDistance = near;
    pn.rolloffFactor = 1.2;
    pn.maxDistance = 10000;
    if (pn.positionX) {
      pn.positionX.value = x;
      pn.positionY.value = y;
      pn.positionZ.value = z;
    } else (pn as PannerNode & { setPosition: (a: number, b: number, c: number) => void }).setPosition(x, y, z);
    const g = ctx.createGain();
    g.gain.value = vol;
    // far away, the air takes the treble off too
    const air = ctx.createBiquadFilter();
    air.type = "lowpass";
    air.frequency.value = Math.max(900, 18000 / (1 + d / 250));
    src.connect(g).connect(air).connect(pn).connect(this.world);
    src.start(ctx.currentTime + Math.min(3, d / 343));
  }

  private noise() {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < d.length; i++) {
      b = 0.97 * b + 0.03 * (Math.random() * 2 - 1);
      d[i] = b * 6 + (Math.random() * 2 - 1) * 0.15;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.start();
    return src;
  }

  private engine(level: number): Eng {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    const sub = ctx.createOscillator();
    sub.type = "square";
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 500;
    filter.Q.value = 2;
    const gain = ctx.createGain();
    gain.gain.value = level;
    const pan = ctx.createStereoPanner();
    osc.connect(filter);
    const sg = ctx.createGain();
    sg.gain.value = 0.5;
    sub.connect(sg).connect(filter);
    filter.connect(gain).connect(pan).connect(this.master!);
    osc.start();
    sub.start();
    return { osc, sub, gain, filter, pan };
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1);
  }

  /** rpm 0..1, speed m/s; partner: rpm, distance (m), pan -1..1 (null = not around); cockpit muffles less. */
  update(rpm: number, speed: number, partner: { rpm: number; dist: number; pan: number } | null, rain: number, alive: boolean) {
    const ctx = this.ctx;
    if (!ctx || !this.me || !this.partner || !this.wind || !this.rain) return;
    const t = ctx.currentTime;
    const f = 38 + rpm * 70;
    this.me.osc.frequency.setTargetAtTime(f, t, 0.08);
    this.me.sub.frequency.setTargetAtTime(f / 2, t, 0.08);
    this.me.filter.frequency.setTargetAtTime(300 + rpm * 1400, t, 0.1);
    this.me.gain.gain.setTargetAtTime(alive ? 0.07 + rpm * 0.16 : 0, t, 0.1);
    if (partner) {
      const near = Math.max(0, 1 - partner.dist / 900);
      const pf = 38 + partner.rpm * 70;
      this.partner.osc.frequency.setTargetAtTime(pf * 1.04, t, 0.1);
      this.partner.sub.frequency.setTargetAtTime(pf * 0.52, t, 0.1);
      this.partner.filter.frequency.setTargetAtTime(250 + partner.rpm * 900 * near, t, 0.15);
      this.partner.gain.gain.setTargetAtTime(near * near * 0.2, t, 0.15);
      this.partner.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, partner.pan)), t, 0.1);
    } else this.partner.gain.gain.setTargetAtTime(0, t, 0.2);
    const w = Math.min(1, speed / 70);
    this.wind.gain.gain.setTargetAtTime(w * w * 0.12, t, 0.2);
    this.wind.filter.frequency.setTargetAtTime(400 + w * 1200, t, 0.2);
    this.rain.gain.setTargetAtTime(rain * 0.05, t, 0.4);
  }

  /** a soft two-note bell */
  chime(high = false) {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    (high ? [880, 1318.5] : [659.3, 987.8]).forEach((fr, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = fr;
      g.gain.setValueAtTime(0, t + i * 0.12);
      g.gain.linearRampToValueAtTime(0.16, t + i * 0.12 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.12 + 1.2);
      o.connect(g).connect(this.master!);
      o.start(t + i * 0.12);
      o.stop(t + i * 0.12 + 1.3);
    });
  }

  /** a distant boom (fireworks, thunder, a crash) */
  boom(strength = 1) {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 180;
    const g = ctx.createGain();
    g.gain.value = 0.5 * strength;
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
  }

  stop() {
    void this.ctx?.close();
    this.ctx = null;
  }
}
