import { LANGUAGES } from "../../data/languages";

/* ──────────────────────────────────────────────────────────────
   22,000 "I love you"s, laid out like thread.

   Every word is one of the 117 phrases. They are woven in rows
   across real petals (so a petal is solid text, edge to edge),
   up the stem, over the leaves, and a few hundred just float.
   Nothing here touches the GPU: it is only where each word goes.
   ────────────────────────────────────────────────────────────── */

export const TOTAL = 22000;
const SHARE = { petals: 18900, green: 2300, stem: 560, air: 240 };

/** how tall one row of text is, compared with the height of its cell in the atlas */
const PITCH = 0.62;

export function mulberry(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ── the atlas: every phrase drawn once, with its real width ── */

export type Atlas = { canvas: HTMLCanvasElement; rects: Float32Array; aspect: Float32Array };

export function drawAtlas(family: string): Atlas {
  const W = 2048;
  const CELL = 88;
  const PAD = 10;
  const cv = document.createElement("canvas");
  const g = cv.getContext("2d", { willReadFrequently: false })!;
  const n = LANGUAGES.length;
  const rects = new Float32Array(n * 4);
  const aspect = new Float32Array(n);
  const spot: { x: number; y: number; w: number; size: number; mid: number }[] = [];
  let x = 0;
  let y = 0;
  g.textBaseline = "middle";
  LANGUAGES.forEach((l) => {
    let size = 60;
    g.font = `600 ${size}px ${family}`;
    const m = g.measureText(l.text);
    const [up, down] = [m.actualBoundingBoxAscent, m.actualBoundingBoxDescent];
    // too wide, or too tall: some scripts have signs far above or below the letters
    const k = Math.min(1, 760 / m.width, (CELL - 6) / (up + down || 1));
    size *= k;
    const w = m.width * k;
    // in the middle of its cell, moved just enough to keep every tail and every dot
    const mid = Math.max(up * k + 3, Math.min(CELL - 3 - down * k, CELL / 2 + 2));
    const cell = Math.ceil(w) + PAD * 2;
    if (x + cell > W) {
      x = 0;
      y += CELL;
    }
    spot.push({ x, y, w: cell, size, mid });
    x += cell;
  });
  const H = y + CELL;
  cv.width = W;
  cv.height = H;
  g.fillStyle = "#000";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  LANGUAGES.forEach((l, i) => {
    const s = spot[i];
    g.font = `600 ${s.size}px ${family}`;
    g.fillText(l.text, s.x + s.w / 2, s.y + s.mid);
    rects.set([(s.x + 2) / W, s.y / H, (s.x + s.w - 2) / W, (s.y + CELL) / H], i * 4);
    aspect[i] = (s.w - 4) / CELL;
  });
  return { canvas: cv, rects, aspect };
}

/* ── the plant: petals, sepals and leaves are all the same kind of blade ── */

export type Blade = {
  th: number; // which way it faces
  L: number; // length
  W: number; // half width at its widest
  green: number;
  r0: number; // where it starts: radius, height, offset from the middle
  y0: number;
  bx: number;
  bz: number;
  a0: number; // angle from straight up, closed and open
  a1: number;
  k0: number; // how much it bends along its length, closed and open
  k1: number;
  tip: number; // extra curl at the tip once open
  ruf: number; // ruffled edge
  ph: number;
  ord: number; // 0 = heart of the flower, 1 = outermost petal
};

export const STEM = 3.9;
export const stemAt = (y: number): [number, number] => [0.17 * Math.sin(y * 0.62), 0.08 * Math.sin(y * 0.95)];

export const PETALS = 46;

export function growBlades(): Blade[] {
  const r = mulberry(117);
  const out: Blade[] = [];
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const ss = (a: number, b: number, t: number) => {
    const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  for (let i = 0; i < PETALS; i++) {
    const t = i / (PETALS - 1);
    const j = () => (r() - 0.5) * 2;
    out.push({
      // the golden angle: how a real flower spaces its petals
      th: i * 2.399963 + j() * 0.09,
      L: (0.46 + 1.06 * Math.pow(t, 0.85)) * (1 + j() * 0.05),
      W: (0.24 + 0.6 * Math.pow(t, 0.8)) * (1 + j() * 0.06),
      green: 0,
      r0: 0.012 + 0.07 * t,
      y0: 0.12 * (1 - t),
      bx: 0,
      bz: 0,
      a0: 0.62 + 0.34 * t,
      k0: -(1.42 + 0.34 * t),
      a1: 0.34 + 1.0 * Math.pow(t, 1.1) + j() * 0.06,
      k1: mix(-1.25, 0.05, ss(0.05, 0.95, t)) + j() * 0.08,
      tip: mix(0.15, 0.95, ss(0.15, 0.7, t)) * (0.8 + r() * 0.4),
      ruf: 0.05 + 0.08 * t,
      ph: r() * 6.28,
      ord: t,
    });
  }
  for (let i = 0; i < 6; i++) {
    out.push({ th: i * 1.0472 + 0.3, L: 0.78, W: 0.16, green: 1, r0: 0.045, y0: -0.095, bx: 0, bz: 0, a0: 1.3, k0: -1.55, a1: 1.9, k1: 0.5, tip: 0.3, ruf: 0.01, ph: i, ord: 1 });
  }
  const leaf = (y: number, th: number, L: number, W: number, a: number, k: number) => {
    const [bx, bz] = stemAt(y);
    out.push({ th, L, W, green: 1, r0: 0.03, y0: y, bx, bz, a0: a * 0.75, k0: k * 0.8, a1: a, k1: k, tip: 0.35, ruf: 0.03, ph: th, ord: 1 });
  };
  leaf(-0.95, 0.35, 1.35, 0.25, 0.72, 0.85);
  leaf(-1.55, 3.5, 1.5, 0.28, 0.66, 0.95);
  leaf(-2.25, 1.35, 1.2, 0.22, 0.8, 0.8);
  leaf(-2.7, 5.0, 1.25, 0.23, 0.74, 0.9);
  return out;
}

/** the outline of a blade: narrow at the base, broad near the top, round at the end. The shader has the same line. */
export const widthAt = (u: number) => Math.pow(u, 0.42) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 5)));

/* ── weaving ── */

export type Words = {
  blades: Blade[];
  /** phrase, blade (-1 stem, -2 air), u, v */
  a: Float32Array;
  /** height, when it is written (0…1), two random numbers */
  b: Float32Array;
  aspect: Float32Array;
};

/** the order the languages join in: ours first, then the rest of the world */
export function joining(n: number) {
  const r = mulberry(31);
  const first = [0, 62, 65, 66].filter((i) => i < n);
  const rest = Array.from({ length: n }, (_, i) => i).filter((i) => !first.includes(i));
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [...first, ...rest];
}

type Emit = (blade: number, u: number, v: number, phrase: number) => void;

/** `known`: only use the languages that have joined by then */
function weave(blades: Blade[], from: number, to: number, h: number, aspect: Float32Array, seed: number, known: number[], emit: Emit) {
  const r = mulberry(seed);
  const n = known.length;
  let count = 0;
  const line: number[] = [];
  for (let b = from; b < to; b++) {
    const B = blades[b];
    const rows = Math.max(3, Math.round(B.L / (h * PITCH)));
    for (let j = 0; j < rows; j++) {
      const u = (j + 0.5) / rows;
      const half = B.W * widthAt(u);
      const span = half * 2;
      line.length = 0;
      let used = 0;
      let miss = 0;
      while (miss < 5) {
        const p = known[Math.floor(r() * n)];
        const w = h * aspect[p];
        if (used + w > span) {
          miss++;
          continue;
        }
        line.push(p);
        used += w;
      }
      if (!line.length) continue;
      const gap = (span - used) / line.length;
      let x = -half + gap / 2;
      for (const p of line) {
        const w = h * aspect[p];
        emit(b, u, (x + w / 2) / half, p);
        x += w + gap;
        count++;
      }
    }
  }
  return count;
}

/** the row height that uses up almost exactly `want` words */
function fit(blades: Blade[], from: number, to: number, want: number, aspect: Float32Array, seed: number, known: number[]) {
  let lo = 0.008;
  let hi = 0.12;
  for (let k = 0; k < 15; k++) {
    const h = (lo + hi) / 2;
    if (weave(blades, from, to, h, aspect, seed, known, () => {}) > want) lo = h;
    else hi = h;
  }
  return hi;
}

export function layWords(aspect: Float32Array): Words {
  const r = mulberry(22000);
  const blades = growBlades();
  const n = aspect.length;
  const a = new Float32Array(TOTAL * 4);
  const b = new Float32Array(TOTAL * 4);
  let i = 0;
  const put = (phrase: number, blade: number, u: number, v: number, h: number, birth: number) => {
    if (i >= TOTAL) return;
    a.set([phrase, blade, u, v], i * 4);
    b.set([h, Math.min(0.93, Math.max(0, birth)), r(), r()], i * 4);
    i++;
  };

  // a language joins, and from then on it is written again and again
  const order = joining(n);
  const joins = new Float32Array(n);
  order.forEach((p, k) => (joins[p] = 0.8 * Math.pow(k / (n - 1), 0.9)));
  const pick = (l: number[]) => l[Math.floor(r() * l.length)];
  const early = order.slice(0, Math.ceil(n * 0.12));
  const some = order.slice(0, Math.ceil(n * 0.42));

  // leaves and sepals, then the stem, then petals (written while the stem is still growing)
  const hg = fit(blades, PETALS, blades.length, SHARE.green, aspect, 5, some);
  weave(blades, PETALS, blades.length, hg, aspect, 5, some, (bl, u, v, p) => i < SHARE.green && put(p, bl, u, v, hg, Math.max(joins[p], bl < PETALS + 6 ? 0.18 : 0.2 + (bl - PETALS - 6) * 0.05) + u * 0.16 + r() * 0.14));
  while (i < SHARE.green) put(pick(some), PETALS + Math.floor(r() * 10), 0.15 + r() * 0.75, r() * 1.6 - 0.8, hg, 0.4 + r() * 0.3);

  const s0 = i;
  while (i < s0 + SHARE.stem) {
    const u = r();
    const p = pick(early);
    put(p, -1, u, r() * 2 - 1, 0.03, Math.max(joins[p], 0.01 + (1 - u) * 0.32) + r() * 0.05);
  }

  const p0 = i;
  const hp = fit(blades, 0, PETALS, SHARE.petals, aspect, 9, order);
  weave(blades, 0, PETALS, hp, aspect, 9, order, (bl, u, v, p) => {
    if (i < p0 + SHARE.petals) put(p, bl, u, v, hp, joins[p] + (0.93 - joins[p]) * (0.12 + 0.88 * (0.34 * u + 0.66 * r())));
  });
  while (i < p0 + SHARE.petals) put(pick(order), Math.floor(r() * PETALS), 0.2 + r() * 0.7, r() * 1.6 - 0.8, hp, 0.82 + r() * 0.1);

  while (i < TOTAL) put(pick(order), -2, r(), r(), 0.05 + r() * 0.05, 0.82 + r() * 0.1);
  return { blades, a, b, aspect };
}

/** 4 texels a blade, in the order the shader reads them */
export function packBlades(bl: Blade[]) {
  const d = new Float32Array(bl.length * 16);
  bl.forEach((B, i) => d.set([B.th, B.L, B.W, B.green, B.r0, B.y0, B.bx, B.bz, B.a0, B.a1, B.k0, B.k1, B.tip, B.ruf, B.ph, B.ord], i * 16));
  return d;
}
