import { LANGUAGES } from "../data/languages";
import { dice } from "./wordart";

/* ──────────────────────────────────────────────────────────────
   The first thing anyone sees: a light in the dark, a ribbon of "I love
   you" that winds itself around it until it is a seed, and a field that is
   written full of the same words. A flat canvas and some geometry, so it is
   there at once, on every phone.
   ────────────────────────────────────────────────────────────── */

type G = CanvasRenderingContext2D;
type Spr = { x: number; y: number; w: number };
type Box = { x: number; y: number; w: number; h: number };
/** a slice of a word on the skin: words are bent around it, so each is cut into narrow strips */
type Strip = { u: number; th: number; o: number; r: number; y: number; mr: number; my: number; rise: number; k: number; sx: number; sy: number; sw: number };

const EM = 44; // the words are painted once at this size
const LINE = 60;
const PITCH = 0.17; // we look down on it a little
const TAU = Math.PI * 2;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};

/** a seed: a long point at the top, round at the bottom. t runs from the top (0) to the bottom (π) */
const skin = (t: number) => ({ r: 1.02 * Math.sin(t) * Math.pow(Math.sin(t / 2), 1.7), y: Math.cos(t) });
/** the tip leans over a little, like something that is about to grow */
const lean = (y: number) => 0.085 * Math.max(0, (y - 0.25) / 0.75) ** 2;

export class Seed {
  /** 0 only a light, 1 wound up */
  born = 0;
  /** how bright everything is */
  light = 0;
  /** how fast the words in the air are drawn in */
  pull = 1;
  /** 0 hanging, 1 under the ground */
  fall = 0;
  /** a ring of light in the field: how far, how strong */
  ring = 0;
  ringA = 0;

  private lookX = 0;
  private lookY = 0;
  private g: G;
  private w = 0;
  private h = 0;
  private k = 1;
  private at = { x: 0, y: 0, s: 100, floor: 0 };
  private keep: Box[] = [];
  private white: HTMLCanvasElement;
  private pink: HTMLCanvasElement;
  private spr: Spr[] = [];
  private strips: Strip[] = [];
  private lanes: { lane: number; slot: number; k: number; a: number; s: Spr }[] = [];
  private dust: { x: number; y: number; v: number; r: number; t: number }[] = [];
  private field: HTMLCanvasElement | null = null;
  /** the same field without a dark place for the text: only seen when the text is gone */
  private whole: HTMLCanvasElement | null = null;
  private mote: HTMLCanvasElement;
  private wave: [HTMLCanvasElement, HTMLCanvasElement] | null = null;
  private slow = 0;
  private most = 2;
  private body: HTMLCanvasElement | null = null;
  private front: HTMLCanvasElement | null = null;
  private rays: HTMLCanvasElement | null = null;
  private turn = 0.4;
  private flow = 0;
  private time = 0;
  private px = 0;
  private py = 0;
  private raf = 0;
  private last = 0;

  constructor(private c: HTMLCanvasElement, font: string) {
    this.g = c.getContext("2d")!;
    // every phrase that is short enough to bend around it, painted once
    const seen = new Set<string>();
    const all = LANGUAGES.map((l) => l.text).filter((t) => Array.from(t).length <= 15 && !seen.has(t) && !!seen.add(t));
    const q = canvas(8, 8).getContext("2d")!;
    q.font = `700 ${EM}px ${font}`;
    let [x, y] = [0, 0];
    for (const t of all) {
      const w = Math.ceil(q.measureText(t).width) + 8;
      if (x + w > 2048) [x, y] = [0, y + LINE];
      this.spr.push({ x, y, w });
      x += w + 4;
    }
    const write = (color: string) => {
      const p = canvas(2048, y + LINE);
      const g = p.getContext("2d")!;
      g.font = `700 ${EM}px ${font}`;
      g.fillStyle = color;
      g.textBaseline = "middle";
      all.forEach((t, i) => g.fillText(t, this.spr[i].x + 4, this.spr[i].y + LINE / 2 + 2));
      return p;
    };
    this.white = write("#fff");
    this.pink = write("#ffc3cf");
    this.wind();
    this.mote = canvas(32, 32);
    const d = this.mote.getContext("2d")!;
    const v = d.createRadialGradient(16, 16, 0, 16, 16, 16);
    v.addColorStop(0, "rgba(255,226,206,1)");
    v.addColorStop(0.3, "rgba(255,150,160,.4)");
    v.addColorStop(1, "rgba(255,120,150,0)");
    d.fillStyle = v;
    d.fillRect(0, 0, 32, 32);
  }

  /* one long thread, from the bottom up, turning as it climbs */
  private wind() {
    const r = dice(22);
    const ROWS = 18;
    const N = 260;
    const len = [0];
    for (let i = 1; i <= N; i++) {
      const a = skin(Math.PI * (1 - (i - 1) / N));
      const b = skin(Math.PI * (1 - i / N));
      len.push(len[i - 1] + Math.hypot(a.r - b.r, a.y - b.y));
    }
    const total = len[N];
    const pitch = total / ROWS;
    const tOf = (d: number) => {
      let i = 0;
      while (i < N - 1 && len[i + 1] < d) i++;
      const f = (d - len[i]) / (len[i + 1] - len[i] || 1);
      return Math.PI * (1 - (i + f) / N);
    };
    const big = (pitch * 0.94) / LINE;
    let d = pitch * 0.5;
    let th = 0;
    let last = -1;
    while (d < total * 0.985) {
      const rad = Math.max(0.03, skin(tOf(d)).r);
      let i = Math.floor(r() * this.spr.length);
      if (i === last) i = (i + 1) % this.spr.length;
      last = i;
      const s = this.spr[i];
      // near both ends the words get smaller, so there is always more than one on the way round
      const k = Math.min(big, (rad * 2.7) / s.w);
      const ang = ((s.w + 12) * k) / rad;
      const n = Math.max(1, Math.ceil(ang / 0.17));
      for (let j = 0; j < n; j++) {
        const o = ((j + 0.5) / n - 0.5) * s.w * k;
        const dd = d + (pitch * (ang / 2 + o / rad)) / TAU;
        const t = tOf(Math.min(total * 0.995, dd));
        const { r: rr, y } = skin(t);
        const [a, b] = [skin(t - 0.012), skin(t + 0.012)];
        const l = Math.hypot(a.r - b.r, a.y - b.y) || 1;
        this.strips.push({ u: d / total, th: th + ang / 2, o, r: rr, y, mr: (a.r - b.r) / l, my: (a.y - b.y) / l, rise: pitch / (TAU * Math.max(rr, 0.1)), k, sx: s.x + (s.w * j) / n, sy: s.y, sw: s.w / n });
      }
      th += ang;
      d += (pitch * ang) / TAU;
    }
  }

  /** where it hangs, how tall it is, where the ground is, and what has to stay readable */
  place(x: number, y: number, s: number, floor: number, keep: Box[]) {
    const [w, h] = [this.c.clientWidth, this.c.clientHeight];
    if (!w || !h) return;
    const k = (this.k = Math.min(this.most, window.devicePixelRatio || 1));
    [this.w, this.h] = [w, h];
    if (this.c.width !== Math.round(w * k) || this.c.height !== Math.round(h * k)) [this.c.width, this.c.height] = [Math.round(w * k), Math.round(h * k)];
    this.at = { x, y, s, floor };
    this.keep = keep;
    const r = dice(5);
    this.lanes = [];
    for (let lane = 0; lane < 11; lane++) for (let slot = 0; slot < 5; slot++) if (r() < 0.62) this.lanes.push({ lane, slot, k: 0.3 + r() * 0.12, a: 0.55 + r() * 0.45, s: this.spr[Math.floor(r() * this.spr.length)] });
    this.dust = Array.from({ length: Math.round(clamp((w * h) / 11000, 30, 76)) }, () => ({ x: (r() - 0.5) * 2, y: r(), v: 0.3 + r() * 0.8, r: 0.5 + r() ** 2 * 1.4, t: r() * 6.28 }));
    const S = Math.ceil(s * 2.5 * k);
    [this.body, this.front] = [canvas(S, S), canvas(S, S)];
    this.wave = null;
    this.shine();
    this.sow();
    this.draw();
  }

  /** the light that comes out between the words */
  private shine() {
    const R = 256;
    const c = canvas(R * 2, R * 2);
    const g = c.getContext("2d")!;
    const r = dice(77);
    g.translate(R, R);
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 40; i++) {
      const a = r() * TAU;
      const w = 0.03 + r() ** 2 * 0.13;
      const l = R * (0.6 + r() * 0.4);
      const q = g.createRadialGradient(0, 0, 0, 0, 0, l);
      q.addColorStop(0, "rgba(255,170,160,.2)");
      q.addColorStop(0.4, "rgba(255,100,140,.075)");
      q.addColorStop(1, "rgba(255,90,130,0)");
      g.fillStyle = q;
      // soft edges: the same beam three times, each a little narrower
      for (const f of [1, 0.66, 0.33]) {
        g.beginPath();
        g.moveTo(0, 0);
        g.arc(0, 0, l, a - w * f, a + w * f);
        g.fill();
      }
    }
    this.rays = c;
  }

  /** the field: lines of words lying on the ground, all the way to the dark */
  private sow() {
    const { x, floor, s } = this.at;
    const k = this.k;
    const top = floor - s * 0.6; // where the ground meets the sky
    const H = this.h - top;
    if (H <= 8) return void (this.field = null);
    const c = canvas(this.w * k, H * k);
    const g = c.getContext("2d")!;
    g.scale(k, k);
    const r = dice(9);
    let y = H + s * 0.1;
    let row = 0;
    while (y > 7 && row < 60) {
      const tall = y * 0.112;
      const sx = (tall / LINE) * 2.3;
      let px = -r() * 300 * sx;
      while (px < this.w) {
        const q = this.spr[Math.floor(r() * this.spr.length)];
        g.globalAlpha = 0.6 + r() * 0.4;
        g.drawImage(this.white, q.x, q.y, q.w, LINE, px, y - tall, q.w * sx, tall);
        px += (q.w + 18) * sx;
      }
      y -= tall * 0.98;
      row++;
    }
    g.globalAlpha = 1;
    // lit from above by the seed: warm close to it, wine further out, then nothing
    let R = clamp(this.w * 0.6, s * 2.5, s * 4.6);
    let low = this.h;
    // text under the seed ends the field, text beside it keeps it narrow
    for (const b of this.keep) {
      if (b.y + b.h < top) continue;
      if (b.x < x && b.x + b.w > x) low = Math.min(low, b.y);
      else R = Math.min(R, Math.max(b.x - x, x - b.x - b.w) + 14);
    }
    low -= top;
    const lit = (stops: [number, string][], mode: GlobalCompositeOperation) => {
      g.save();
      g.globalCompositeOperation = mode;
      g.translate(x, floor - top);
      g.scale(1, 0.36);
      const q = g.createRadialGradient(0, 0, 0, 0, 0, R);
      stops.forEach(([a, b]) => q.addColorStop(a, b));
      g.fillStyle = q;
      g.fillRect(-this.w * 2, -H * 8, this.w * 4, H * 16);
      g.restore();
    };
    const all = canvas(c.width, c.height);
    const q2 = all.getContext("2d")!;
    q2.drawImage(c, 0, 0);
    q2.globalCompositeOperation = "source-atop";
    q2.fillStyle = "#ffb3bf";
    q2.fillRect(0, 0, c.width, c.height);
    this.whole = all;
    lit([[0, "#ffe9d6"], [0.14, "#ffb0b8"], [0.38, "#dc4a74"], [1, "#7d1c40"]], "source-atop");
    lit([[0, "rgba(0,0,0,1)"], [0.22, "rgba(0,0,0,.84)"], [0.5, "rgba(0,0,0,.42)"], [0.78, "rgba(0,0,0,.12)"], [1, "rgba(0,0,0,0)"]], "destination-in");
    // it melts away towards the sky, and it is dark again before there is something else to read
    g.globalCompositeOperation = "destination-in";
    const f = g.createLinearGradient(0, 0, 0, H);
    const at = (y: number) => clamp(y / H);
    f.addColorStop(0, "rgba(0,0,0,0)");
    f.addColorStop(at(Math.min(s * 0.42, low * 0.4)), "rgba(0,0,0,1)");
    f.addColorStop(at(Math.max(low * 0.45, low - s * 0.75)), "rgba(0,0,0,1)");
    f.addColorStop(at(low - 6), "rgba(0,0,0,0)");
    g.fillStyle = f;
    g.fillRect(0, 0, this.w, H);
    this.field = c;
  }

  look(x: number, y: number) {
    [this.lookX, this.lookY] = [clamp(x, -1, 1), clamp(y, -1, 1)];
  }

  start() {
    if (this.raf) return;
    this.last = performance.now();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      // the flower is worked out while this is on: after a pause it goes on, it doesn't jump
      const dt = Math.min(0.04, (now - this.last) / 1000);
      this.last = now;
      this.time += dt;
      this.turn += dt * (0.3 + (this.pull - 1) * 0.4);
      this.flow += dt * 0.055 * this.pull;
      this.px += (this.lookX - this.px) * Math.min(1, dt * 4);
      this.py += (this.lookY - this.py) * Math.min(1, dt * 4);
      for (const d of this.dust) {
        d.y += dt * 0.05 * d.v;
        if (d.y > 1) [d.y, d.x] = [0, (Math.random() - 0.5) * 2];
      }
      // a phone that can't keep up gets a smaller picture, not a slower one
      if (this.born > 0.05 && this.most > 1) {
        this.slow = dt > 0.026 ? this.slow + 1 : Math.max(0, this.slow - 1);
        if (this.slow > 24) {
          this.slow = 0;
          this.most = Math.max(1, Math.min(this.most, this.k) * 0.72);
          const { x, y, s, floor } = this.at;
          this.place(x, y, s, floor, this.keep);
        }
      }
      this.draw();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** dhadak, dhadak: the same two beats the film goes on with */
  private beat() {
    const t = (this.time % 1.72) / 1.72;
    const hit = (at: number, w: number) => (t < at || t > at + w ? 0 : Math.sin(((t - at) / w) * Math.PI) ** 2);
    return hit(0, 0.17) + hit(0.17, 0.2) * 0.6;
  }

  draw() {
    const { g, k } = this;
    const { x: X, y: Y, s: S, floor } = this.at;
    const { body: bc, front } = this;
    if (!this.w || !bc || !front) return;
    const L = this.light;
    const born = this.born;
    const drop = this.fall * this.fall;
    const beat = this.beat() * (1 - this.fall);
    const cx = X + this.px * S * 0.05;
    const cy = Y + Math.sin(this.time * 0.9) * S * 0.03 * (1 - this.fall) + drop * (floor - Y + S * 1.15);
    const size = S * (1 + beat * 0.03) * (1 - drop * 0.42);
    const shut = (1 - drop) ** 1.4;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, this.w, this.h);

    const glow = (q: G, x: number, y: number, r: number, stops: [number, string][], a: number, sq = 1) => {
      if (a <= 0.003 || r <= 0) return;
      q.save();
      q.globalAlpha = Math.min(1, a);
      q.translate(x, y);
      q.scale(1, sq);
      const v = q.createRadialGradient(0, 0, 0, 0, 0, r);
      stops.forEach(([p, c]) => v.addColorStop(p, c));
      q.fillStyle = v;
      q.fillRect(-r, -r, r * 2, r * 2);
      q.restore();
    };

    /* the ground */
    const lit = L * (0.74 + beat * 0.22 + drop * 0.2) * (0.4 + 0.6 * born);
    const top = floor - S * 0.6;
    if (this.field) {
      g.globalAlpha = Math.min(1, lit);
      g.drawImage(this.field, 0, top, this.w, this.h - top);
      g.globalAlpha = 1;
      g.globalCompositeOperation = "lighter";
      glow(g, X, floor, S * 1.9, [[0, "rgba(255,150,130,.36)"], [0.3, "rgba(230,60,110,.15)"], [1, "rgba(160,20,70,0)"]], lit, 0.3);
      if (this.ringA > 0.01 && this.whole) {
        // where it went in, a ring of light runs out over the ground, past us, and lights the words on its way
        const F = S * 3;
        const r = this.ring * F * 3.4;
        const loop = (c: G, q: number) => {
          for (let i = 0; i <= 90; i++) {
            const a = (i / 90) * TAU;
            const f = F / Math.max(F * 0.12, F - q * Math.sin(a));
            const [x, y] = [X + q * Math.cos(a) * f, top + S * 0.6 * f];
            if (i) c.lineTo(x, y);
            else c.moveTo(x, y);
          }
          c.closePath();
        };
        // drawn very small and stretched, so its edges are soft; then the words are kept only where it is
        const H = this.h - top;
        this.wave ??= [canvas(this.w / 9, H / 9), canvas((this.w * k) / 2, (H * k) / 2)];
        const [mask, words] = this.wave;
        const a = mask.getContext("2d")!;
        a.setTransform(1, 0, 0, 1, 0, 0);
        a.clearRect(0, 0, mask.width, mask.height);
        a.setTransform(mask.width / this.w, 0, 0, mask.height / H, 0, (-top * mask.height) / H);
        a.fillStyle = "#ff6a8e";
        for (const w of [1, 0.8, 0.6, 0.42, 0.26, 0.12]) {
          const wide = (S * 0.5 + r * 0.3) * w;
          a.globalAlpha = 0.26;
          a.beginPath();
          loop(a, r + wide * 0.4);
          if (r - wide > 1) loop(a, r - wide);
          a.fill("evenodd");
        }
        const b = words.getContext("2d")!;
        b.globalCompositeOperation = "copy";
        b.imageSmoothingQuality = "high";
        b.drawImage(mask, 0, 0, words.width, words.height);
        b.globalCompositeOperation = "source-in";
        b.drawImage(this.whole, 0, 0, words.width, words.height);
        g.imageSmoothingQuality = "high";
        g.globalAlpha = this.ringA * 0.3;
        g.drawImage(mask, 0, top, this.w, H);
        g.globalAlpha = this.ringA;
        g.drawImage(words, 0, top, this.w, H);
        g.globalAlpha = 1;
      }
    }

    /* the light around it */
    g.globalCompositeOperation = "lighter";
    glow(g, cx, cy, S * 3.2, [[0, "rgba(255,92,128,.34)"], [0.25, "rgba(226,44,92,.19)"], [0.6, "rgba(150,20,66,.06)"], [1, "rgba(120,10,50,0)"]], L * (0.85 + beat * 0.35) * shut);
    if (this.rays)
      for (const [w, a] of [[0.05, 0.55], [-0.035, 0.45]]) {
        g.save();
        g.translate(cx, cy + S * 0.2);
        g.rotate(this.time * w);
        const R = S * (2.4 + beat * 0.12);
        g.globalAlpha = Math.min(1, L * a * (0.35 + 0.65 * born) * (1 + beat * 0.5) * shut);
        g.drawImage(this.rays, -R, -R, R * 2, R * 2);
        g.restore();
      }

    /* pollen, going up */
    for (const d of this.dust) {
      const y = floor - d.y * (floor + 20);
      const x = X + d.x * this.w * 0.55 + Math.sin(this.time * 0.5 * d.v + d.t) * 14;
      const a = Math.sin(d.y * Math.PI) * (0.4 + 0.4 * Math.sin(this.time * 1.7 * d.v + d.t)) * L * this.clear(x, y, 10);
      if (a < 0.02) continue;
      g.globalAlpha = Math.min(1, a);
      g.drawImage(this.mote, x - d.r * 4, y - d.r * 4, d.r * 8, d.r * 8);
    }
    g.globalAlpha = 1;

    /* the words on their way: they come from far off along eleven curves that never meet, and get smaller
       the closer they are, so none of them is ever on top of another */
    const far = Math.max(this.w, this.h * 0.9) * 0.72;
    const span = Math.log(far / (S * 0.72)) + 0.2;
    for (const l of this.lanes) {
      const q = 1 - (((l.slot + (l.lane % 2) * 0.5) / 5 + this.flow) % 1);
      const r = S * 0.72 * Math.exp(q * span);
      const a = (l.lane / 11) * TAU + 0.3 + q * span * 0.42 + this.time * 0.012;
      const x = cx + Math.cos(a) * r + this.px * r * 0.05;
      const y = cy + S * 0.1 + Math.sin(a) * r * 0.86 + this.py * r * 0.04;
      const w = l.k * r;
      const h = (LINE / l.s.w) * w;
      // never cut in half by the edge of the screen
      const edge = clamp((Math.min(x, this.w - x) - w * 0.5 + 6) / 40) * clamp((y - h * 0.5 + 4) / 26);
      const fade = clamp(q / 0.22) * clamp((1 - q) / 0.14) * clamp((top + S * 0.3 - y) / (S * 0.4)) * edge;
      const v = fade * L * l.a * (0.5 - 0.3 * q) * this.clear(x, y, w * 0.5) * (1 - this.fall) * (0.3 + 0.7 * born);
      if (v < 0.02) continue;
      g.globalAlpha = v;
      g.drawImage(this.pink, l.s.x, l.s.y, l.s.w, LINE, x - w / 2, y - h / 2, w, h);
    }
    g.globalAlpha = 1;

    /* the seed itself, painted on its own sheets so its light only falls on its own words */
    const W = bc.width;
    const m = W / 2;
    const D = W / k;
    const u = size * k;
    const turn = this.turn + this.px * 0.5;
    const pitch = PITCH + this.py * 0.12;
    const [sp, cp] = [Math.sin(pitch), Math.cos(pitch)];
    const roll = Math.sin(this.time * 0.6) * 0.035 + this.fall * 0.1;
    const [sr, cr] = [Math.sin(roll), Math.cos(roll)];
    // from its own space to the screen: tilt, lean, roll
    const X2 = (x: number, y: number) => x * cr + y * sr;
    const Y2 = (x: number, y: number) => y * cr - x * sr;
    const f = front.getContext("2d")!;
    const b = bc.getContext("2d")!;
    b.setTransform(1, 0, 0, 1, 0, 0);
    f.setTransform(1, 0, 0, 1, 0, 0);
    b.clearRect(0, 0, W, W);
    f.clearRect(0, 0, W, W);

    const strip = (q: G, img: HTMLCanvasElement, s: Strip, t: number, ox: number, oy: number, un: number, scale: number, side: number, a0: number) => {
      // while it is on its way it goes round in a wide circle, one word behind the other
      const v = ease(t);
      const rho = s.r + (1 - v) * (1.1 + 2.3 * (1 - t));
      const th = s.th + s.o / Math.max(rho, 0.05) + turn;
      const [sn, cs] = [Math.sin(th), Math.cos(th)];
      const y = s.y + (1 - v) * 0.42;
      const my = s.my * v + (1 - v);
      const mr = s.mr * v;
      // facing us?
      const nz = my * cs * cp - mr * sp;
      if (side > 0 ? nz <= 0.01 : nz > 0.01) return;
      const z = rho * cs;
      const yy = y * cp - z * sp;
      const fz = 1 / (1 - (y * sp + z * cp) * 0.12);
      const xx = rho * sn + lean(y) * v;
      const h = un * s.k * fz * scale;
      const ex = cs;
      const ey = s.rise * v * my + sn * sp;
      const ux = mr * sn;
      const uy = my * cp - mr * cs * sp;
      const [px, py] = [ox + X2(xx, yy) * un * fz, oy - Y2(xx, yy) * un * fz];
      let a = a0 * (side > 0 ? clamp(nz / 0.3) : clamp(-nz / 0.3) * 0.3);
      // on its way it dims where something has to be read
      if (t < 1) a *= this.clear(px / k, py / k, 4);
      if (a < 0.02) return;
      q.globalAlpha = a;
      q.setTransform(X2(ex, ey) * h, -Y2(ex, ey) * h, -X2(ux, uy) * h, Y2(ux, uy) * h, px, py);
      // a hair wider than it is, so there are no seams
      q.drawImage(img, s.sx, s.sy, s.sw, LINE, -s.sw / 2 - 0.4, -LINE / 2, s.sw + 0.8, LINE);
    };
    const tOf = (s: Strip) => clamp((born * 1.4 - s.u) / 0.4);

    // what is still in the air, behind it
    if (born < 1) {
      g.save();
      for (const s of this.strips) {
        const t = tOf(s);
        if (t > 0 && t < 1) strip(g, this.pink, s, t, cx * k, cy * k, size * k, 1, -1, L * clamp(t * 5));
      }
      g.restore();
      g.setTransform(k, 0, 0, k, 0, 0);
    }
    g.globalCompositeOperation = "source-over";

    // its skin, as far up as it is wound
    const up = born >= 1 ? 1 : clamp((born * 1.4 - 0.4) / 1);
    if (up > 0.02) {
      const N = 44;
      const end = Math.PI * (1 - Math.min(1, up * 1.0));
      const side: [number, number][] = [];
      for (let i = 0; i <= N; i++) {
        const t = Math.PI + (end - Math.PI) * (i / N);
        const q = skin(t);
        side.push([q.r * 0.975, q.y]);
      }
      const at = (x: number, y: number): [number, number] => {
        const [a, c] = [x + lean(y), y * cp];
        return [m + X2(a, c) * u, m - Y2(a, c) * u];
      };
      b.beginPath();
      side.forEach(([r, y]) => b.lineTo(...at(-r, y)));
      const [er, ey] = side[N];
      // the open edge at the top, nearer to us than its middle
      for (let i = 0; i <= 16; i++) {
        const a = Math.PI + (i / 16) * Math.PI;
        const [x, z] = [Math.cos(a) * er, -Math.sin(a) * er];
        b.lineTo(...at(x, ey - (z * sp) / cp));
      }
      [...side].reverse().forEach(([r, y]) => b.lineTo(...at(r, y)));
      b.closePath();
      const lo = u * 0.36;
      const q = b.createRadialGradient(m, m + lo, 0, m, m + lo * 0.4, u * 1.16);
      q.addColorStop(0, "#ff8f7d");
      q.addColorStop(0.2, "#f4586f");
      q.addColorStop(0.44, "#c4204f");
      q.addColorStop(0.72, "#7a0a32");
      q.addColorStop(1, "#3c0319");
      b.fillStyle = q;
      b.fill();
      b.globalCompositeOperation = "source-atop";
      // light from above on the left, dark on the side that turns away
      const s1 = b.createRadialGradient(m - u * 0.3, m - u * 0.02, 0, m - u * 0.3, m - u * 0.02, u * 0.62);
      s1.addColorStop(0, "rgba(255,214,206,.4)");
      s1.addColorStop(1, "rgba(255,200,200,0)");
      b.fillStyle = s1;
      b.fillRect(0, 0, W, W);
      const s2 = b.createLinearGradient(m - u * 0.2, 0, m + u * 0.8, 0);
      s2.addColorStop(0, "rgba(40,0,18,0)");
      s2.addColorStop(1, "rgba(40,0,18,.72)");
      b.fillStyle = s2;
      b.fillRect(0, 0, W, W);
      b.globalCompositeOperation = "source-over";
    }

    f.save();
    for (const s of this.strips) if (tOf(s) >= 1) strip(f, this.white, s, 1, m, m, u, 1, 1, 1);
    f.restore();
    f.setTransform(1, 0, 0, 1, 0, 0);
    f.globalAlpha = 1;
    // white where the light from above touches them, rose where the skin turns away
    f.globalCompositeOperation = "source-atop";
    const v = f.createRadialGradient(m - u * 0.26, m - u * 0.02, 0, m - u * 0.26, m - u * 0.02, u * 1.35);
    v.addColorStop(0, "#fffdf8");
    v.addColorStop(0.36, "#ffe7e2");
    v.addColorStop(0.62, "#ffa9b8");
    v.addColorStop(0.84, "#ea4b76");
    v.addColorStop(1, "#a01c48");
    f.fillStyle = v;
    f.fillRect(0, 0, W, W);
    f.globalCompositeOperation = "source-over";
    // the light in it swells with every beat, behind the letters, so they stay readable
    b.globalCompositeOperation = "source-atop";
    glow(b, m, m + u * 0.36, u * 0.7, [[0, "rgba(255,226,190,.95)"], [0.34, "rgba(255,140,120,.5)"], [1, "rgba(255,70,110,0)"]], up * (0.4 + beat * 0.6 + drop));
    b.globalCompositeOperation = "source-over";
    b.drawImage(front, 0, 0);

    if (this.fall > 0.3 && this.fall < 1) {
      g.globalCompositeOperation = "lighter";
      glow(g, X, floor, S * 1.15, [[0, "rgba(255,220,190,.9)"], [0.4, "rgba(255,110,130,.5)"], [1, "rgba(255,70,110,0)"]], L * Math.sin(((this.fall - 0.3) / 0.7) * Math.PI), 0.24);
      g.globalCompositeOperation = "source-over";
    }
    g.save();
    if (this.fall > 0.02) {
      // it goes into the ground, not over it
      g.beginPath();
      g.rect(0, 0, this.w, floor);
      g.ellipse(X, floor, S, S * 0.2, 0, 0, TAU);
      g.clip();
    }
    // the light that was there first; the words close around it
    g.globalCompositeOperation = "lighter";
    glow(g, cx, cy + S * 0.36, S * (0.8 + beat * 0.12), [[0, "rgba(255,240,222,1)"], [0.1, "rgba(255,190,166,.9)"], [0.4, "rgba(240,70,110,.36)"], [1, "rgba(200,30,80,0)"]], L * (1 - up) ** 1.2);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = L;
    g.drawImage(bc, cx - D / 2, cy - D / 2, D, D);
    g.globalCompositeOperation = "lighter";
    glow(g, cx, cy + S * 0.3, size * 1.25, [[0, "rgba(255,130,130,.34)"], [0.5, "rgba(255,70,110,.12)"], [1, "rgba(255,60,110,0)"]], L * up * (0.35 + beat * 0.8 + drop));
    g.restore();

    // and what is in the air on our side of it
    if (born < 1) {
      g.save();
      g.globalCompositeOperation = "source-over";
      for (const s of this.strips) {
        const t = tOf(s);
        if (t > 0 && t < 1) strip(g, this.pink, s, t, cx * k, cy * k, size * k, 1, 1, L * clamp(t * 5));
      }
      g.restore();
      g.setTransform(k, 0, 0, k, 0, 0);
    }
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
  }

  /** 0 on top of something that has to be read, 1 well away from it */
  private clear(x: number, y: number, half: number) {
    let a = 1;
    for (const r of this.keep) {
      const dx = Math.max(r.x - x - half, x - half - r.x - r.w, 0);
      const dy = Math.max(r.y - y, y - r.y - r.h, 0);
      a = Math.min(a, clamp((Math.hypot(dx, dy) - 8) / 36));
    }
    return a;
  }
}
