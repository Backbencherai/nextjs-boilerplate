"use client";
/* Sound, synthesised live (nothing to download): your engine, your partner's engine getting louder as they
   come close, rushing wind with speed, rain, and a soft chime when love arrives. */

type Eng = { osc: OscillatorNode; sub: OscillatorNode; gain: GainNode; filter: BiquadFilterNode; pan: StereoPannerNode };

export class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private me: Eng | null = null;
  private partner: Eng | null = null;
  private wind: { gain: GainNode; filter: BiquadFilterNode } | null = null;
  private rain: GainNode | null = null;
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
    } catch {
      this.ctx = null;
    }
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
