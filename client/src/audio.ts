// Original synthesized audio (Web Audio): meadow ambience, reeds, water, guardian tells and UI cues.
// Enabled by the first tap/click (browser autoplay policy).
import type { Species } from "../../shared/constants";

type Pos = { x: number; z: number } | null;

export class Audio {
  ctx: AudioContext | null = null;
  master!: GainNode;
  private noiseBuf!: AudioBuffer;
  private waterGain!: GainNode;
  private reedGain!: GainNode;
  private listener = { x: 0, z: 0, yaw: 0 };
  volume = 0.8;
  private nextChirp = 0;
  private stepAcc = 0;

  enable() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    this.ctx = ctx;
    this.master = ctx.createGain(); this.master.gain.value = this.volume; this.master.connect(ctx.destination);
    const len = ctx.sampleRate * 2;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = i % 2 ? w : last * 3.5; }
    // wind: lowpassed noise with slow swell
    const wind = this.loopNoise(); const wf = ctx.createBiquadFilter(); wf.type = "lowpass"; wf.frequency.value = 380;
    const wg = ctx.createGain(); wg.gain.value = 0.12; wind.connect(wf).connect(wg).connect(this.master);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = 0.07; lfo.connect(lg).connect(wg.gain); lfo.start();
    // reeds rustle (high band) and pond water (band) modulated by proximity
    const reeds = this.loopNoise(); const rf = ctx.createBiquadFilter(); rf.type = "highpass"; rf.frequency.value = 3200;
    this.reedGain = ctx.createGain(); this.reedGain.gain.value = 0; reeds.connect(rf).connect(this.reedGain).connect(this.master);
    const water = this.loopNoise(); const bf = ctx.createBiquadFilter(); bf.type = "bandpass"; bf.frequency.value = 900; bf.Q.value = 2.5;
    const wlfo = ctx.createOscillator(); wlfo.frequency.value = 3.1; const wl = ctx.createGain(); wl.gain.value = 350; wlfo.connect(wl).connect(bf.frequency); wlfo.start();
    this.waterGain = ctx.createGain(); this.waterGain.gain.value = 0; water.connect(bf).connect(this.waterGain).connect(this.master);
  }

  setVolume(v: number) { this.volume = v; if (this.ctx) this.master.gain.value = v; }

  private loopNoise() {
    const s = this.ctx!.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; s.start(); return s;
  }

  /** Per-frame: listener pose and ambience mix. */
  update(dt: number, x: number, z: number, yaw: number, nearPond: number, nearReeds: number) {
    this.listener = { x, z, yaw };
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.waterGain.gain.setTargetAtTime(0.05 * nearPond, t, 0.3);
    this.reedGain.gain.setTargetAtTime(0.03 * nearReeds * (0.6 + Math.sin(t * 0.8) * 0.4), t, 0.3);
    if (t > this.nextChirp) { this.nextChirp = t + 2 + Math.random() * 6; this.songbird(); }
    void dt;
  }

  private spatial(pos: Pos, maxDist = 40): [GainNode, number] | null {
    if (!this.ctx) return null;
    const g = this.ctx.createGain();
    let vol = 1;
    if (pos) {
      const dx = pos.x - this.listener.x, dz = pos.z - this.listener.z;
      const d = Math.hypot(dx, dz);
      if (d > maxDist) return null;
      vol = 1 / (1 + d * 0.18);
      const p = this.ctx.createStereoPanner();
      // camera yaw: forward = (-sin, -cos); right = (cos, -sin)
      const right = (dx * Math.cos(this.listener.yaw) - dz * Math.sin(this.listener.yaw)) / Math.max(1, d);
      p.pan.value = Math.max(-1, Math.min(1, right));
      g.connect(p).connect(this.master);
    } else g.connect(this.master);
    return [g, vol];
  }

  private noiseBurst(pos: Pos, dur: number, type: BiquadFilterType, freq: number, q: number, vol: number, attack = 0.005) {
    const sp = this.spatial(pos); if (!sp) return;
    const [g, v] = sp; const ctx = this.ctx!, t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g); s.start(t, Math.random()); s.stop(t + dur + 0.05);
    return f;
  }

  private tone(pos: Pos, type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0) {
    const sp = this.spatial(pos); if (!sp) return;
    const [g, v] = sp; const ctx = this.ctx!, t = ctx.currentTime + delay;
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); o.start(t); o.stop(t + dur + 0.05);
  }

  private songbird() {
    const x = this.listener.x + (Math.random() - 0.5) * 50, z = this.listener.z + (Math.random() - 0.5) * 50;
    const base = 2600 + Math.random() * 1600;
    for (let i = 0; i < 2 + Math.floor(Math.random() * 4); i++) this.tone({ x, z }, "sine", base * (1 + Math.random() * 0.2), base * 0.8, 0.09, 0.05, i * 0.13);
  }

  step(dt: number, speed: number, gravel: boolean, water: boolean, crouch: boolean) {
    if (!this.ctx || speed < 0.3) { this.stepAcc = 0; return; }
    this.stepAcc += dt * (1.2 + speed * 0.45);
    if (this.stepAcc < 1) return;
    this.stepAcc = 0;
    const v = crouch ? 0.25 : speed > 5 ? 0.9 : 0.55;
    if (water) this.noiseBurst(null, 0.18, "bandpass", 700, 1.5, v * 0.5);
    else if (gravel) { this.noiseBurst(null, 0.12, "highpass", 2500, 0.7, v * 0.8); this.noiseBurst(null, 0.08, "bandpass", 5200, 3, v * 0.4); }
    else this.noiseBurst(null, 0.07, "lowpass", 600, 0.7, v * 0.35);
  }

  /** Guardian warning tell: hiss / tail-fan gobble / stamp boom. */
  warn(sp: Species, pos: Pos) {
    if (sp === "goose") { const f = this.noiseBurst(pos, 0.85, "bandpass", 4200, 1.2, 0.9, 0.05); if (f && this.ctx) f.frequency.linearRampToValueAtTime(3000, this.ctx.currentTime + 0.8); }
    else if (sp === "turkey") { for (let i = 0; i < 7; i++) this.tone(pos, "square", 520 + (i % 2) * 90, 380, 0.07, 0.18, i * 0.075); this.noiseBurst(pos, 0.4, "highpass", 2000, 0.5, 0.3, 0.1); }
    else { this.tone(pos, "sine", 70, 45, 0.6, 0.9); this.noiseBurst(pos, 0.12, "lowpass", 200, 1, 0.9); this.noiseBurst(pos, 0.12, "lowpass", 200, 1, 0.9, 0.3); }
  }
  alarm(sp: Species, pos: Pos) { // egg alarm: honk / gobble / boom
    if (sp === "goose") { this.tone(pos, "sawtooth", 420, 300, 0.32, 0.4); this.tone(pos, "sawtooth", 440, 310, 0.3, 0.35, 0.36); }
    else if (sp === "turkey") for (let i = 0; i < 9; i++) this.tone(pos, "sawtooth", 700 - i * 20, 500, 0.06, 0.22, i * 0.06);
    else { this.tone(pos, "sine", 95, 55, 0.9, 0.9); this.tone(pos, "sine", 90, 50, 0.9, 0.8, 0.7); }
  }
  warnBeep() { this.tone(null, "triangle", 1250, 1250, 0.12, 0.25); this.tone(null, "triangle", 1250, 1250, 0.12, 0.25, 0.18); }
  pickup() { this.tone(null, "triangle", 520, 880, 0.15, 0.35); }
  drop(pos: Pos) { this.noiseBurst(pos, 0.25, "lowpass", 300, 1, 0.9); this.tone(pos, "sine", 160, 60, 0.25, 0.5); }
  deposit() { [660, 830, 990].forEach((f, i) => this.tone(null, "sine", f, f, 0.25, 0.3, i * 0.09)); }
  hatch(pos: Pos) {
    for (let i = 0; i < 6; i++) this.noiseBurst(pos, 0.03, "highpass", 3000, 1, 0.6, 0.001 + i * 0.0001);
    for (let i = 0; i < 3; i++) this.tone(pos, "sine", 3000, 3600, 0.08, 0.2, 0.3 + i * 0.12);
  }
  coin() { this.tone(null, "sine", 1568, 1568, 0.1, 0.2); this.tone(null, "sine", 2093, 2093, 0.18, 0.2, 0.08); }
  deny() { this.tone(null, "square", 220, 180, 0.15, 0.15); }
  belt() { this.noiseBurst(null, 0.4, "bandpass", 300, 3, 0.2, 0.05); }
  marked() { [784, 988, 1175, 1568].forEach((f, i) => this.tone(null, "triangle", f, f, 0.3, 0.22, i * 0.12)); }
}
