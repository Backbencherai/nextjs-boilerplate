import { mulberry } from "../flower/words";

/* ──────────────────────────────────────────────────────────────
   Writing a god. The picture is read like a sheet of paper: where
   a lot happens (a face, a hand, a crown) the words are small and
   close together, on cloth and petals they are larger. Rows are
   filled edge to edge, and nothing is written on the dark.
   ────────────────────────────────────────────────────────────── */

/** eight numbers a word: x, y, height, language; stretch, when it arrives, two random ones */
export const STEP = 8;
const W = 120;
const H = 180;
/** how much of a word's cell the letters fill */
const PITCH = 0.62;

export type Sheet = { alpha: Float32Array; light: Float32Array; busy: Float32Array };

/** sums over any box of the picture, for free */
function sums(v: Float32Array) {
  const o = new Float32Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) {
    let row = 0;
    for (let x = 0; x < W; x++) {
      row += v[y * W + x];
      o[(y + 1) * (W + 1) + x + 1] = o[y * (W + 1) + x + 1] + row;
    }
  }
  return o;
}
function mean(o: Float32Array, x0: number, y0: number, x1: number, y1: number) {
  const a = Math.max(0, Math.min(W - 1, Math.floor(x0 * W)));
  const b = Math.max(0, Math.min(H - 1, Math.floor(y0 * H)));
  const c = Math.max(a + 1, Math.min(W, Math.ceil(x1 * W)));
  const d = Math.max(b + 1, Math.min(H, Math.ceil(y1 * H)));
  const w = W + 1;
  return (o[d * w + c] - o[b * w + c] - o[d * w + a] + o[b * w + a]) / ((c - a) * (d - b));
}

export function readSheet(img: HTMLImageElement): Sheet {
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data;
  const al = new Float32Array(W * H);
  const li = new Float32Array(W * H);
  const bu = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    al[i] = d[i * 4 + 3] / 255;
    li[i] = (Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) / 255) * al[i];
  }
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) bu[y * W + x] = Math.abs(li[y * W + x] - li[y * W + x - 1]) + Math.abs(li[y * W + x] - li[(y - 1) * W + x]);
  return { alpha: sums(al), light: sums(li), busy: sums(bu) };
}

type Fit = { byWidth: Uint16Array; asp: Float32Array };
export function sorted(asp: Float32Array): Fit {
  return { asp, byWidth: Uint16Array.from({ length: asp.length }, (_, i) => i).sort((a, b) => asp[a] - asp[b]) };
}

/** Write on a card (2 wide, 3 high) with rows of height `row`; `fine` marks a place that wants small words. */
function write(s: Sheet, row: number, f: Fit, seed: number, fine: (x: number, y: number) => number) {
  const r = mulberry(seed);
  const out: number[] = [];
  const ASP = 2 / 3;
  const n = f.byWidth.length;
  const least = f.asp[f.byWidth[0]];
  const line = (x0: number, y0: number, w: number, h: number) => {
    // x in card heights, so letters keep their shape
    const cell = h / PITCH;
    const from = out.length;
    let used = 0;
    for (let guard = 0; guard < 40; guard++) {
      const left = (w - used) / cell;
      if (left < least * 0.72) break;
      let k = f.byWidth[Math.floor(r() * n)];
      if (f.asp[k] > left * 1.1) {
        // the longest ones that still fit
        let hi = n - 1;
        while (hi > 0 && f.asp[f.byWidth[hi]] > left * 1.1) hi--;
        k = f.byWidth[Math.max(0, hi - Math.floor(r() * Math.min(hi + 1, 7)))];
      }
      const ww = f.asp[k] * cell;
      out.push(used + ww / 2, y0 + h / 2, cell, k, 1, 0, r(), r());
      used += ww;
    }
    const st = used ? Math.min(1.25, w / used) : 1;
    // stretch the row a touch so it ends where it should, and leave out what falls on the dark
    let to = from;
    for (let i = from; i < out.length; i += STEP) {
      const half = (f.asp[out[i + 3]] * cell * st) / 2;
      const cx = x0 + out[i] * st;
      const [a, b, c, d] = [(cx - half * 0.8) / ASP, y0, (cx + half * 0.8) / ASP, y0 + h];
      if (mean(s.alpha, a, b, c, d) < 0.5 || mean(s.light, a, b, c, d) < 0.05) continue;
      for (let j = 0; j < STEP; j++) out[to + j] = out[i + j];
      out[to] = cx / ASP;
      out[to + 4] = st;
      to += STEP;
    }
    out.length = to;
  };
  const block = (x: number, y: number, w: number, h: number, lv: number) => {
    const [a, c] = [x / ASP, (x + w) / ASP];
    if (a > 1 || c < 0 || y > 1 || mean(s.alpha, a, y, c, y + h) < 0.03) return;
    const busy = mean(s.busy, a, y, c, y + h) * fine((a + c) / 2, y + h / 2);
    if (lv < 2 && busy > (lv ? 0.17 : 0.095)) {
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) block(x + (i * w) / 2, y + (j * h) / 2, w / 2, h / 2, lv + 1);
      return;
    }
    line(x, y, w, h);
  };
  const wide = row * 15;
  for (let j = 0; j * row < 1; j++) {
    const off = r() * wide;
    for (let i = 0; i * wide - off < ASP; i++) block(i * wide - off, j * row, wide, row, 0);
  }
  return out;
}

/** about `want` words; exactly how many depends on the picture */
export function writeGod(s: Sheet, want: number, f: Fit, seed: number, fine: (x: number, y: number) => number = () => 1) {
  let row = 0.02;
  let got = write(s, row, f, seed, fine);
  for (let k = 0; k < 4; k++) {
    const n = got.length / STEP;
    if (n <= want && n > want * 0.96) break;
    row *= Math.sqrt(Math.max(n, 30) / (want * 0.98));
    got = write(s, row, f, seed, fine);
  }
  if (got.length / STEP > want) got.length = want * STEP;
  // from the seat upwards, the crown last
  const r = mulberry(seed + 9);
  for (let i = 0; i < got.length; i += STEP) got[i + 5] = Math.min(1, Math.max(0, (1 - got[i + 1]) * 0.72 + r() * 0.28));
  return got;
}

/** rings of words that turn behind his head */
export function writeHalo(rings: { r: number; h: number }[], f: Fit, seed: number) {
  const rnd = mulberry(seed);
  const out: number[] = [];
  rings.forEach((q, i) => {
    const cell = q.h / PITCH;
    const from = out.length;
    const all = Math.PI * 2 * q.r;
    let used = 0;
    for (;;) {
      const k = f.byWidth[Math.floor(rnd() * f.byWidth.length * 0.8)];
      const w = f.asp[k] * cell;
      if (used + w > all) break;
      out.push((used + w / 2) / q.r, q.r, cell, k, 1, 0.55 + 0.45 * rnd(), rnd(), i % 2 ? 0.75 : 0.25);
      used += w;
    }
    // close the circle
    for (let j = from; j < out.length; j += STEP) {
      out[j] *= all / used;
      out[j + 4] = all / used;
    }
  });
  return out;
}
