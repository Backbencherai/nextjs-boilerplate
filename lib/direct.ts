import { P, type Place, type Reach } from "./athlete";
import { cadence, clamp01, clips, crouchStart, hurdle, locomote, overlay, skate, smooth, type ClipName, type Hold } from "./moves";
import { ballAt, lastIndex, lastOf, meet, plays, type Member, type Play, type V3 } from "./plays";
import type { Sport } from "./sports";
import { sweet } from "./tools";

/** Samples per second of every path worked out in advance. */
const HZ = 30;
const TAU = Math.PI * 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const turnTo = (a: number, b: number) => { const d = (((b - a) % TAU) + TAU * 1.5) % TAU - Math.PI; return a + d; };
type Key = { t: number; x: number; z: number; vx?: number; vz?: number };
type Event = { t: number; clip: ClipName; mirror: boolean; yaw: number; x: number; z: number; at?: V3 };
type Track = { x: Float32Array; z: Float32Array; vx: Float32Array; vz: Float32Array; yaw: Float32Array; phase: Float32Array; ly: Float32Array; lp: Float32Array };

/** How fast a player is still moving through each action, and how fast the action itself was written to travel. */
const through: Partial<Record<ClipName, number>> = { kick: 1.5, pass: 1.1, hit: 0.9, spike: 1.2, jumpthrow: 1.8, bowl: 3, chestpass: 0.7, throwball: 0.7 };
const drift: Partial<Record<ClipName, number>> = { bowl: 1.6, jumpthrow: 0.9 };
/** Actions made by the feet, and those made with two hands. */
const byFoot = new Set<ClipName>(["kick", "pass", "dive", "tag", "pump", "block"]);
const twoHands = new Set<ClipName>(["dig", "setball", "chestpass", "receive", "jumpshot"]);
const rallies = new Set(["tennis", "pickleball", "padel", "badminton", "squash"]);

const smoothPath = (a: Float32Array, k: number) => {
  // Run both ways, so the result is smooth without lagging behind.
  for (let i = 1; i < a.length; i++) a[i] = lerp(a[i], a[i - 1], k);
  for (let i = a.length - 2; i >= 0; i--) a[i] = lerp(a[i], a[i + 1], k);
};
const unwrap = (a: Float32Array) => { for (let i = 1; i < a.length; i++) a[i] = turnTo(a[i - 1], a[i]); };

/** Turns a written play into the exact place, heading and pose of every player at any moment. */
export class Director {
  readonly play: Play;
  readonly cast: Member[];
  /** Where the winners gather, and who made the point. */
  readonly hero: number;
  readonly party: [number, number];
  private tracks: Track[];
  private events: Event[][];
  private rally: boolean;
  private n: number;
  private flow: [Float32Array, Float32Array];

  constructor(readonly sport: Sport) {
    const play = (this.play = plays[sport.kit]);
    this.cast = play.cast;
    this.rally = rallies.has(sport.kit);
    this.n = Math.ceil(play.len * HZ) + 1;
    const T = play.touches, cast = play.cast;
    const scorer = play.score ? lastOf(T, (q) => q.by != null && q.t <= play.score!.t + 0.01 && cast[q.by].team === play.score!.team) : undefined;
    this.hero = scorer?.by ?? 0;
    const half = sport.size[1] / 2;
    this.party = scorer ? [scorer.at[0] * 0.95 + 1, Math.min(half * 0.6, scorer.at[2] + play.view.span * 0.2)] : [0, 0];

    // Players drift with the play, not with every bounce of the ball.
    this.flow = [new Float32Array(this.n), new Float32Array(this.n)];
    const b: V3 = [0, 0, 0];
    for (let j = 0; j < this.n && T.length; j++) { ballAt(play, Math.min(j / HZ, (play.score?.t ?? 99) + 0.3), b); this.flow[0][j] = b[0]; this.flow[1][j] = b[2]; }
    for (let k = 0; k < 2; k++) for (const f of this.flow) smoothPath(f, 0.93);

    this.events = cast.map((m, i) => {
      const out: Event[] = [];
      T.forEach((q, k) => {
        if (q.by !== i || !q.clip) return;
        const yaw = this.heading(k), [l0, a] = meet[q.clip], l = q.mirror ? -l0 : l0;
        out.push({ t: q.t, clip: q.clip, mirror: !!q.mirror, yaw, x: q.at[0] - l * Math.cos(yaw) - a * Math.sin(yaw), z: q.at[2] + l * Math.sin(yaw) - a * Math.cos(yaw), at: q.at });
      });
      for (const a of m.acts ?? []) out.push({ t: a.t, clip: a.clip, mirror: !!a.mirror, yaw: a.face ?? NaN, x: NaN, z: NaN });
      if (this.rally && play.score && m.team === play.score.team) out.push({ t: play.score.t + (i === this.hero ? 0.75 : 1.05), clip: "pump", mirror: i !== this.hero, yaw: NaN, x: NaN, z: NaN });
      return out.sort((a, b) => a.t - b.t);
    });
    this.tracks = cast.map((m, i) => (m.special === "skate" ? this.skater(i) : m.special === "hurdle" ? this.runner(i) : this.path(m, i)));
  }

  /** Which way a player faces as they meet touch `k`. */
  private heading(k: number): number {
    const T = this.play.touches, q = T[k], m = this.cast[q.by!];
    if (q.face != null) return q.face;
    if (!q.clip && T[k + 1]?.by === q.by && (T[k + 1].clip || T[k + 1].face != null) && q.how === "hold") return this.heading(k + 1);
    if (this.sport.kit === "squash") return -Math.PI / 2;
    if (this.rally || (this.sport.kit === "volleyball" && q.clip !== "setball")) return m.home[0] < 0 ? Math.PI / 2 : -Math.PI / 2;
    const to = q.clip === "receive" ? T[k - 1] : T[k + 1];
    return to ? Math.atan2(to.at[0] - q.at[0], to.at[2] - q.at[2]) : 0;
  }

  private path(m: Member, i: number): Track {
    const { n, play } = this, T = play.touches, [fx0, fz0] = this.flow;
    const win = play.score && m.team === play.score.team && !this.rally && m.home[0] > -this.sport.size[0] * 0.4 && this.sport.kit !== "cricket" && this.sport.kit !== "box" && this.sport.kit !== "kabaddi" ? play.score.t + 0.45 + (i % 5) * 0.12 : Infinity;
    const ring = i === this.hero ? 0 : 1.05 + (i % 3) * 0.4, spot = i * 2.4;
    const base = (t: number, o: { x: number; z: number }) => {
      if (m.way) {
        const w = m.way;
        let k = 0;
        while (k < w.length - 2 && t > w[k + 1][0]) k++;
        const f = clamp01((t - w[k][0]) / (w[k + 1][0] - w[k][0]));
        o.x = lerp(w[k][1], w[k + 1][1], f); o.z = lerp(w[k][2], w[k + 1][2], f);
      } else {
        o.x = m.home[0]; o.z = m.home[1];
        if (T.length && m.roam) { const j = Math.min(n - 1, Math.round(t * HZ)); o.x += (fx0[j] - fx0[0]) * m.roam; o.z += (fz0[j] - fz0[0]) * m.roam; }
      }
      return o;
    };
    // Fixed appointments: every time this player meets or carries the ball.
    const keys: Key[] = [];
    T.forEach((q, k) => {
      if (q.by !== i) return;
      const yaw = this.heading(k), [l0, a] = q.clip ? meet[q.clip] : q.how === "hold" ? this.held(m) : q.how === "dribble" ? [-0.34, 0.36] : meet[m.tool ? "hit" : "pass"], l = q.mirror ? -l0 : l0;
      const v = q.clip ? through[q.clip] ?? 0.15 : undefined, fx = Math.sin(yaw), fz = Math.cos(yaw);
      const key: Key = { t: q.t, x: q.at[0] - l * Math.cos(yaw) - a * fx, z: q.at[2] + l * Math.sin(yaw) - a * fz };
      if (q.clip === "receive" || (q.clip == null && q.how === "carry")) {
        // Taken in stride: already moving the way the ball will be taken.
        const nx = T[k + 1];
        if (nx?.by === i) { key.vx = (nx.at[0] - q.at[0]) / (nx.t - q.t) * 0.85; key.vz = (nx.at[2] - q.at[2]) / (nx.t - q.t) * 0.85; }
      } else if (v != null) { key.vx = fx * v; key.vz = fz * v; }
      if (this.sport.kit === "cricket" || this.sport.kit === "box") if (!q.clip && q.how === "hold") return;
      keys.push(key);
    });
    const spots: Key[] = [], o = { x: 0, z: 0 }, STEP = 0.4;
    const near = (t: number) => {
      const a = lastOf(keys, (k) => k.t <= t), c = keys.find((k) => k.t > t);
      return [a, c] as const;
    };
    const owns = (t: number) => { const k = lastIndex(T, (q) => q.t <= t); return k >= 0 && T[k].by === i && T[k + 1]?.by === i; };
    for (let t = 0; t <= play.len + STEP; t += STEP) {
      if (owns(t) && !(m.way && T[0].how === "hold")) continue;
      const [a, c] = near(t);
      base(t, o);
      if (t > win) {
        // Off to celebrate.
        const [cx, cz] = this.party, last = lastOf(spots, (k) => k.t <= win), from = last && (!a || last.t > a.t) ? last : a, sx = from?.x ?? o.x, sz = from?.z ?? o.z, tx = cx + Math.cos(spot) * ring, tz = cz + Math.sin(spot) * ring * 0.8, far = Math.hypot(tx - sx, tz - sz);
        const f = smooth(((t - win) * 4.6) / (far * 1.4 + 1.2));
        o.x = lerp(sx, tx, f); o.z = lerp(sz, tz, f);
      } else {
        const hold = (k: Key | undefined, d: number) => (k ? smooth((d - 0.12) / Math.min(2.8, Math.max(0.7, Math.hypot(k.x - o.x, k.z - o.z) / 2.4 + 0.35))) : 1);
        const wa = hold(a, t - (a?.t ?? 0)), wc = hold(c, (c?.t ?? 0) - t);
        const mix = a && c ? { x: lerp(a.x, c.x, (t - a.t) / (c.t - a.t)), z: lerp(a.z, c.z, (t - a.t) / (c.t - a.t)) } : a ?? c;
        if (mix && !m.way) { const w = Math.min(wa, wc); o.x = lerp(mix.x, o.x, w); o.z = lerp(mix.z, o.z, w); }
      }
      if ((a && t - a.t < 0.3 && t <= win) || (c && c.t - t < 0.3)) continue;
      spots.push({ t, x: o.x, z: o.z });
    }
    const all = [...keys, ...spots].sort((p, q) => p.t - q.t);
    // Where no speed is given, take it from the neighbours, never overshooting.
    const slope = (k: number, ax: "x" | "z") => {
      const p = all[k - 1], q = all[k], r = all[k + 1];
      if (!p || !r) return 0;
      const a = (q[ax] - p[ax]) / (q.t - p.t || 1), c = (r[ax] - q[ax]) / (r.t - q.t || 1);
      return a * c <= 0 ? 0 : (2 * a * c) / (a + c);
    };
    all.forEach((k, j) => { k.vx ??= slope(j, "x"); k.vz ??= slope(j, "z"); });
    const tr = this.blank();
    let k = 0;
    for (let j = 0; j < n; j++) {
      const t = j / HZ;
      while (k < all.length - 2 && t > all[k + 1].t) k++;
      const a = all[k], c = all[k + 1] ?? a, h = Math.max(1e-3, c.t - a.t), u = clamp01((t - a.t) / h), u2 = u * u, u3 = u2 * u;
      const h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = 3 * u2 - 2 * u3, h3 = u3 - u2;
      tr.x[j] = h0 * a.x + h1 * h * a.vx! + h2 * c.x + h3 * h * c.vx!;
      tr.z[j] = h0 * a.z + h1 * h * a.vz! + h2 * c.z + h3 * h * c.vz!;
    }
    return this.finish(tr, m, i);
  }

  private blank(): Track {
    const f = () => new Float32Array(this.n);
    return { x: f(), z: f(), vx: f(), vz: f(), yaw: f(), phase: f(), ly: f(), lp: f() };
  }

  /** Works out speed, heading, stride and gaze along a finished path. */
  private finish(tr: Track, m: Member, i: number): Track {
    const { n, play } = this, b: V3 = [0, 0, 0], ev = this.events[i];
    for (let j = 0; j < n; j++) {
      const a = Math.max(0, j - 1), c = Math.min(n - 1, j + 1);
      tr.vx[j] = ((tr.x[c] - tr.x[a]) * HZ) / (c - a); tr.vz[j] = ((tr.z[c] - tr.z[a]) * HZ) / (c - a);
    }
    smoothPath(tr.vx, 0.25); smoothPath(tr.vz, 0.25);
    const end = play.score?.t ?? Infinity, side = m.home[0] < 0 ? Math.PI / 2 : -Math.PI / 2, net = this.sport.kit === "squash" ? -Math.PI / 2 : side;
    const racket = this.rally || this.sport.kit === "volleyball", bat = m.hold === "bat";
    for (let j = 0; j < n; j++) {
      const t = j / HZ, sp = Math.hypot(tr.vx[j], tr.vz[j]);
      if (play.touches.length) ballAt(play, t, b); else { b[0] = this.sport.kit === "kabaddi" ? (m.team ? 0 : 6) : 0; b[2] = 0; if (this.sport.kit === "kabaddi" && m.team && this.tracks?.[0]) { b[0] = this.tracks[0].x[j]; b[2] = this.tracks[0].z[j]; } }
      if (t > end + 0.4 && !this.rally && m.team === play.score!.team && i !== this.hero) { b[0] = this.party[0]; b[2] = this.party[1]; }
      if (t > end + 1.6 && i === this.hero && !this.rally) { b[0] = tr.x[j]; b[2] = tr.z[j] + 9; }
      const toBall = Math.atan2(b[0] - tr.x[j], b[2] - tr.z[j]);
      let yaw: number;
      if (bat) yaw = 0;
      else if (racket && t < end + 0.5) yaw = net + clamp01(Math.abs(turnTo(net, toBall) - net) / 0.7) * 0.42 * Math.sign(turnTo(net, toBall) - net);
      else {
        const w = smooth((sp - (m.hold === "wide" || m.hold === "chain" ? 4 : 2.1)) / 2);
        const run = Math.atan2(tr.vx[j], tr.vz[j]);
        yaw = w <= 0 ? toBall : toBall + (turnTo(toBall, run) - toBall) * w;
      }
      tr.yaw[j] = yaw;
    }
    unwrap(tr.yaw);
    smoothPath(tr.yaw, 0.78);
    const facing = [
      ...play.touches.flatMap((q, k) => (q.by === i && !q.clip ? [{ t: q.t, yaw: this.heading(k), from: -0.1, to: 0.12 }] : [])),
      ...ev.filter((e) => !Number.isNaN(e.yaw)).map((e) => ({ t: e.t, yaw: e.yaw, from: Math.max(-0.7, clips[e.clip].from), to: Math.min(0.45, clips[e.clip].to) })),
    ];
    for (const e of facing) {
      for (let j = 0; j < n; j++) {
        const t = j / HZ - e.t, w = Math.min(smooth((t - e.from + 0.4) / 0.4), smooth((e.to + 0.5 - t) / 0.5));
        if (w > 0) tr.yaw[j] = tr.yaw[j] + (turnTo(tr.yaw[j], e.yaw) - tr.yaw[j]) * w;
      }
      unwrap(tr.yaw);
    }
    for (const e of ev) if (Number.isNaN(e.x)) { const j = Math.min(n - 1, Math.round(e.t * HZ)); e.x = tr.x[j]; e.z = tr.z[j]; if (Number.isNaN(e.yaw)) e.yaw = tr.yaw[j]; }
    let ph = (i * 0.37) % 1;
    for (let j = 0; j < n; j++) {
      const t = j / HZ, sp = Math.hypot(tr.vx[j], tr.vz[j]);
      ph += cadence(sp) / HZ;
      tr.phase[j] = ph;
      if (play.touches.length) ballAt(play, t, b); else { b[0] = tr.x[j] + Math.sin(tr.yaw[j]) * 5; b[1] = 1.4; b[2] = tr.z[j] + Math.cos(tr.yaw[j]) * 5; }
      if (t > end + 1.2 && !this.rally) { const near = i === this.hero ? 9 : 0; b[0] = m.team === play.score!.team ? (near ? tr.x[j] : this.party[0]) : b[0]; b[1] = m.team === play.score!.team ? 1.9 : 0; b[2] = m.team === play.score!.team ? (near ? tr.z[j] + 9 : this.party[1]) : b[2]; }
      const dx = b[0] - tr.x[j], dz = b[2] - tr.z[j], d = Math.hypot(dx, dz);
      const near = smooth((d - 0.5) / 0.8);
      tr.ly[j] = Math.max(-1.2, Math.min(1.2, turnTo(0, Math.atan2(dx, dz) - tr.yaw[j]))) * lerp(0.4, 1, near);
      tr.lp[j] = Math.max(-0.75, Math.min(0.6, Math.atan2(1.62 - b[1], Math.max(0.7, d))));
    }
    smoothPath(tr.ly, 0.72); smoothPath(tr.lp, 0.72);
    return tr;
  }

  private skater(i: number): Track {
    // Two laps of the oval in one play, so the loop never shows.
    const tr = this.blank(), R = 7.5 + ((i % 3) - 1) * 1.15, S = 20, lap = 2 * S + TAU * R, { n } = this;
    for (let j = 0; j < n; j++) {
      let s = ((((j / HZ) * 2) / this.play.len + [0, 0.045, 0.11, 0.42, 0.47, 0.7, 0.93][i % 7]) % 1) * lap;
      let x: number, z: number, yaw: number;
      if (s < S) { x = -S / 2 + s; z = R; yaw = Math.PI / 2; }
      else if ((s -= S) < Math.PI * R) { const a = s / R; x = S / 2 + Math.sin(a) * R; z = Math.cos(a) * R; yaw = Math.PI / 2 + a; }
      else if ((s -= Math.PI * R) < S) { x = S / 2 - s; z = -R; yaw = Math.PI * 1.5; }
      else { const a = (s - S) / R; x = -S / 2 - Math.sin(a) * R; z = -Math.cos(a) * R; yaw = Math.PI * 1.5 + a; }
      tr.x[j] = x; tr.z[j] = z; tr.yaw[j] = yaw; tr.phase[j] = (j / HZ) * 0.5 * Math.round(this.play.len * 1.1) / (this.play.len * 0.55) + i * 0.3;
      tr.ly[j] = 0.12; tr.lp[j] = 0.02;
    }
    unwrap(tr.yaw);
    return tr;
  }

  /** Where the hurdles stand along the straight. */
  static hurdles = Array.from({ length: 6 }, (_, k) => -13.5 + k * 9.14);
  private runner(i: number): Track {
    const tr = this.blank(), top = 8.15 - ((i * 5) % 8) * 0.075, H = Director.hurdles, gun = 1.3 + ((i * 3) % 7) * 0.012;
    let x = -26, v = 0;
    const lift = (q: number) => { const k = H.findIndex((h) => q < h + 1.2); return k < 0 ? null : H[k]; };
    for (let j = 0; j < this.n; j++) {
      const t = j / HZ;
      const past = x > 43 ? 1 : 0;
      v += ((t < gun ? 0 : past ? 1.7 : top) - v) * (1 - Math.exp(-(past ? 1.05 : 1.55) / HZ));
      x += v / HZ;
      tr.x[j] = x; tr.z[j] = this.cast[i].home[1]; tr.vx[j] = v; tr.yaw[j] = Math.PI / 2;
      const h = lift(x), k = h == null ? -1 : H.indexOf(h);
      // Three strides between hurdles, landing on the leading foot.
      if (x < H[0] - 2.1) tr.phase[j] = -1 + 0.74 + ((x - (H[0] - 2.1)) / 9.4) * 4;
      else if (h != null) { const from = (k ? H[k - 1] + 1.2 : h - 2.1), take = h - 2.1; tr.phase[j] = 2 * k + (x < take ? -2 + ((x - from) / (take - from)) * 1.74 : -0.26 + ((x - take) / 3.3) * 0.26); }
      else tr.phase[j] = (tr.phase[j - 1] ?? 0) + cadence(v) / HZ;
      tr.ly[j] = 0; tr.lp[j] = t < gun ? 0.5 : 0.05;
    }
    smoothPath(tr.lp, 0.8);
    return tr;
  }

  private held(m: Member): [number, number] { return m.tool ? [0.12, 0.44] : m.hold === "relaxed" || this.sport.kit === "cricket" || this.sport.kit === "box" ? [-0.16, 0.24] : [-0.02, 0.44]; }

  private at(i: number, t: number) {
    const q = Math.min(this.n - 1.001, Math.max(0, t * HZ)), j = Math.floor(q), f = q - j, tr = this.tracks[i];
    return (a: Float32Array) => a[j] + (a[j + 1] - a[j]) * f || 0;
  }
  /** Where a player stands: x, z and heading. */
  spot(i: number, t: number, out: Place) {
    const tr = this.tracks[i], v = this.at(i, t);
    out.x = v(tr.x); out.z = v(tr.z); out.yaw = v(tr.yaw);
    return out;
  }

  /**
   * How far a close-up of the scorer must swing round so that nobody stands in the way while it lasts.
   * `yaw` is where the camera would like to stand, `drift` how fast it circles, `d` how far off it is,
   * `reach` how far from the middle of the court it may go.
   */
  clear(from: number, to: number, yaw: number, drift: number, d: number, reach: [number, number]) {
    const h: Place = { x: 0, z: 0, yaw: 0, k: 1 }, p: Place = { ...h };
    let best = 0, least = Infinity;
    for (let k = 0; k < 24; k++) {
      // Nearest first: 0, a little one way, a little the other way, and so on round the scorer.
      const swing = Math.ceil(k / 2) * (k % 2 ? 0.26 : -0.26);
      let hidden = Math.abs(swing) * 0.04;
      for (let t = from; t <= to && hidden < least; t += 0.2) {
        this.spot(this.hero, t, h);
        const a = yaw + swing + (t - from) * drift, sx = Math.sin(a), sz = Math.cos(a);
        if (swing && (Math.abs(h.x + sx * d) > reach[0] || Math.abs(h.z + sz * d) > reach[1])) hidden = Infinity;
        // A net between the two is in the way as well.
        let room = this.rally && (h.x + sx * d) * h.x < 0 ? 0.6 : 0;
        for (let i = 0; i < this.cast.length; i++) {
          if (i === this.hero) continue;
          this.spot(i, t, p);
          const dx = p.x - h.x, dz = p.z - h.z, along = dx * sx + dz * sz;
          // Someone right beside the lens fills the picture without hiding anyone.
          if (Math.hypot(dx - sx * d, dz - sz * d) < 3.8 && along < d) room = Math.max(room, 0.35);
          if (along > 0.3 && along < d + 0.6) room = Math.max(room, 0.45 + 0.5 * Math.max(0, 1 - along / d) - Math.abs(dx * sz - dz * sx));
        }
        // The face says more than the back.
        hidden += room + 0.13 * (1 - Math.sin(h.yaw) * sx - Math.cos(h.yaw) * sz);
      }
      if (hidden < least) { least = hidden; best = swing; }
    }
    return best;
  }

  /** Body size, since no two players are quite the same height. */
  scale(i: number) { return (this.cast[i].sex === "f" ? 1.04 : 1.09) * (1 + (((i * 7) % 5) - 2) * 0.012); }

  private who: Place = { x: 0, z: 0, yaw: 0, k: 1 };
  /** The ball at a moment, whether it is flying, at someone's feet or in their hands. */
  ball(t: number, out: V3): V3 {
    const T = this.play.touches;
    ballAt(this.play, t, out);
    if (!T.length) return out;
    let k = lastIndex(T, (q) => q.t <= t);
    if (k < 0) k = 0;
    const a = T[k], b = T[k + 1];
    if (a.by == null || !b || b.by !== a.by || (a.how !== "carry" && a.how !== "hold" && a.how !== "dribble")) return out;
    const m = this.cast[a.by], w = this.spot(a.by, t, this.who), since = t - a.t, left = b.t - t, r = this.sport.ball.r;
    let l: number, f: number, y = out[1];
    if (a.how === "carry") {
      const taps = Math.max(1, Math.round((b.t - a.t) / 0.72)), s = Math.sin(Math.PI * taps * (since / (b.t - a.t)));
      const e = smooth(Math.min(since, left) / 0.3);
      const [ml, mf] = meet[m.tool ? "hit" : "pass"], [el, ef] = b.clip && left < since ? meet[b.clip] : [ml, mf];
      l = lerp(el, -0.03, e); f = lerp(ef, (m.tool ? 0.74 : 0.5) + (m.tool ? 0.05 : 0.34) * s * s, e); y = r;
    } else if (a.how === "dribble") { l = -0.34; f = 0.36; }
    else { [l, f] = this.held(m); y = lerp(a.at[1], m.tool ? 1.06 : this.sport.kit === "cricket" || this.sport.kit === "box" ? 1.12 : 1.22, smooth(since / 0.3)); }
    const cx = w.x + l * Math.cos(w.yaw) + f * Math.sin(w.yaw), cz = w.z - l * Math.sin(w.yaw) + f * Math.cos(w.yaw);
    const toss = b.clip === "serve" ? 0.72 : b.clip === "smash" ? 0.8 : 0.42, u = a.how === "hold" ? clamp01(1 - left / toss) : a.how === "dribble" ? smooth(1 - left / 0.3) : 0;
    const start = a.how === "hold" ? 1 - smooth(since / 0.3) : 0, g = a.how === "hold" && toss > 0.5 ? u : smooth(u);
    out[0] = lerp(lerp(cx, a.at[0], start), b.at[0], g);
    out[2] = lerp(lerp(cz, a.at[2], start), b.at[2], g);
    if (a.how === "hold") out[1] = lerp(y, b.at[1], g) + (toss > 0.5 ? (9.81 * toss * toss * u * (1 - u)) / 2 : 0);
    else out[1] = y;
    return out;
  }

  private b: V3 = [0, 0, 0];
  private alt = new Float32Array(64);
  /** Fills in one player's pose. Returns false once `reach` needs nothing. */
  pose(i: number, t: number, p: Float32Array, place: Place, reach: Reach) {
    const m = this.cast[i], tr = this.tracks[i], v = this.at(i, t), play = this.play, kit = this.sport.kit;
    place.x = v(tr.x); place.z = v(tr.z); place.yaw = v(tr.yaw);
    reach.r = reach.l = 0;
    place.k = this.scale(i);
    if (m.special === "skate") {
      const turn = Math.abs(place.x) > 10 ? smooth((Math.abs(place.x) - 10) / 2.5) : 0;
      skate(p, v(tr.phase), -turn);
      p[P.hy] = v(tr.ly) + turn * 0.3;
      return;
    }
    const k0 = place.k = this.scale(i), sin = Math.sin(place.yaw), cos = Math.cos(place.yaw), vx = v(tr.vx) / k0, vz = v(tr.vz) / k0, sp = Math.hypot(vx, vz);
    const side = vx * cos - vz * sin, ahead = vx * sin + vz * cos, phase = v(tr.phase), crouch = (m.crouch ?? 0) * (1 - smooth((sp - 2.5) / 3));
    const own: Hold = m.hold ?? "relaxed", end = play.score?.t ?? Infinity, won = play.score && m.team === play.score.team;
    if (m.special === "hurdle") {
      locomote(p, side, ahead, phase, 0, "relaxed", t, i);
      const H = Director.hurdles;
      for (const h of H) { const d = place.x - h; if (d > -4.2 && d < 2.8) hurdle(p, d < 0 ? d / 2.1 : d / 1.2); }
      crouchStart(p, 1 - smooth((t - 1.25) / 0.55));
      if (place.x > 42.2 && i === this.first()) { this.alt.fill(0); locomote(this.alt as Float32Array, side, ahead, phase, 0, "cheer", t, i); for (let k = 0; k < 34; k++) p[k] = lerp(p[k], this.alt[k], smooth((place.x - 42.2) / 2.5)); p[P.up] = 0; }
      p[P.hp] = lerp(v(tr.lp), p[P.hp], 0.3);
      return;
    }
    locomote(p, side, ahead, phase, crouch, own, t, i * 1.7);
    // A bat or stick hangs by the leg at rest and points at the sky in celebration.
    const carry = (q: Float32Array, how: Hold) => {
      if ((m.tool !== "bat" && m.tool !== "stick") || (how !== "relaxed" && how !== "cheer")) return;
      q[P.tx] = 0.14; q[P.ty] = how === "cheer" ? 0.95 : -0.82; q[P.tz] = how === "cheer" ? 0.2 : 0.5;
      if (how === "relaxed") { q[P.rx] = Math.max(q[P.rx], 0.13); q[P.re] = 0.25; }
    };
    carry(p, own);
    // After the point, winners throw their arms up and the others drop theirs.
    const done = t - end - (m.after ? 0.9 : won ? 0.5 + (i % 5) * 0.12 : 0.7);
    const next: Hold | null = m.after ?? (this.rally ? "relaxed" : won ? (i === this.hero && done < 2.4 && kit !== "basketball" && m.tool !== "bat" ? "wings" : "cheer") : "relaxed");
    if (done > 0 && kit !== "kabaddi" && !(m.hold === "bat" && kit !== "cricket" && kit !== "box")) {
      const w = smooth(done / 0.45);
      locomote(this.alt, side, ahead, phase, m.after ? 0 : 0.05, next === "cheer" && m.after ? "cheer" : next, t, i * 1.7);
      if (m.after) this.alt[P.up] = 0;
      carry(this.alt, next);
      const grip = p[P.two];
      for (let k = 0; k < 34; k++) p[k] = lerp(p[k], this.alt[k], w);
      p[P.two] = lerp(grip, this.alt[P.two], smooth(done / 0.18));
    }
    const hy = v(tr.ly), hp = v(tr.lp) + (done > 1 && !won && !m.after ? 0.28 : 0);
    for (const e of this.events[i]) {
      const c = clips[e.clip], dt = t - e.t;
      if (dt < c.from - c.fadeIn || dt > c.to + c.fadeOut) continue;
      overlay(p, e.clip, dt, e.mirror);
      // Planted feet stay where they were put while the body moves over them.
      const w = Math.min(smooth((dt - c.from + c.fadeIn) / c.fadeIn), smooth((c.to + c.fadeOut - dt) / c.fadeOut)), go = drift[e.clip] ?? 0;
      let dx = e.x - place.x + Math.sin(e.yaw) * go * dt, dz = e.z - place.z + Math.cos(e.yaw) * go * dt;
      const far = Math.hypot(dx, dz), cap = far > 0.42 ? 0.42 / far : 1;
      dx *= cap * w; dz *= cap * w;
      const l = dx * cos - dz * sin, f = dx * sin + dz * cos;
      p[P.ax] += l; p[P.bx] -= l; p[P.az] += f; p[P.bz] += f;
      if (e.at && !byFoot.has(e.clip) && Math.abs(dt) < 0.15) {
        reach.x = e.at[0]; reach.y = e.at[1]; reach.z = e.at[2];
        reach.r = smooth(1 - Math.abs(dt) / 0.15);
        reach.l = twoHands.has(e.clip) ? reach.r * (e.clip === "jumpshot" && dt > -0.05 ? 0.3 : 1) : 0;
        reach.len = m.tool ? sweet[m.tool] : 0.1;
      }
    }
    if (m.hold !== "bat" || sp < 0.5) { p[P.hy] = hy; p[P.hp] = lerp(p[P.hp], hp, 0.85); } else { p[P.hy] = hy; }
    // Hands stay on a ball that is being held or bounced.
    const T = play.touches, k = lastIndex(T, (q) => q.t <= t), a = T[k], n = T[k + 1];
    if (a && n && a.by === i && n.by === i && (a.how === "hold" || a.how === "dribble")) {
      const b = this.ball(t, this.b), left = n.t - t, inn = k ? smooth((t - a.t + 0.1) / 0.15) : 1;
      reach.x = b[0]; reach.y = b[1]; reach.z = b[2];
      if (a.how === "dribble") { reach.y += this.sport.ball.r; reach.len = 0.02; reach.r = Math.max(smooth((b[1] - 0.6) / 0.22), smooth(1 - left / 0.25)); reach.l = smooth(1 - left / 0.25); }
      else if (m.tool) { reach.l = smooth((left - (n.clip === "serve" ? 0.62 : n.clip === "smash" ? 0.7 : 0.34)) / 0.14); if (left > 0.15) reach.r = 0; }
      else {
        const one = n.clip === "throwball" || n.clip === "jumpthrow" || n.clip === "bowl" || n.clip === "smash";
        reach.len = 0.1; reach.r = n.clip === "smash" ? smooth((left - 0.66) / 0.14) : inn;
        reach.l = one ? (n.clip === "bowl" ? 0 : inn * smooth((left - (n.clip === "smash" ? 0.7 : 0.36)) / 0.16)) : inn;
      }
    }
  }

  private lead = -1;
  /** The runner who reaches the line first. */
  private first() {
    if (this.lead < 0) {
      let best = 1e9;
      this.tracks.forEach((tr, i) => { const j = tr.x.findIndex((x) => x > 42.2); if (j >= 0 && j - tr.x[j] / 100 < best) { best = j - tr.x[j] / 100; this.lead = i; } });
    }
    return this.lead;
  }
}
