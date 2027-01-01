import { ShapeUtils, Vector2, type BufferGeometry } from "three";
import { work } from "./kit";

/* Writing, sawn out of wood. Any name in any script: it is written on a piece of paper, and the saw follows the edge. */
type P2 = [number, number];
const SIZE = 200;
export type Letter = { shape: BufferGeometry; /** where its middle is, and how wide and high it is */ x: number; y: number; w: number; h: number; text: string };
export type Name = { letters: Letter[]; w: number; /** how high the largest one is */ h: number; /** where the dot belongs: x, y, how large (its radius) */ dot: [number, number, number]; /** which dot that is */ kind: "bindu" | "i" | "stop" };

const clusters = (t: string) => { const S = (Intl as { Segmenter?: new (l: string, o: object) => { segment(t: string): Iterable<{ segment: string }> } }).Segmenter; return S ? Array.from(new S("hi", { granularity: "grapheme" }).segment(t), (s) => s.segment) : Array.from(t); };
/** where the dot of this name is: a bindu in Hindi, the dot of an i or a j, otherwise the full stop behind it */
export function without(name: string): { text: string; full: string; kind: Name["kind"] } {
  const n = name.normalize("NFC").trim(), a = n.search(/[\u0902\u0901]/); if (a >= 0) return { text: n.slice(0, a) + n.slice(a + 1), full: n, kind: "bindu" };
  const b = n.search(/[ij]/); if (b >= 0) return { text: n.slice(0, b) + (n[b] === "i" ? "\u0131" : "\u0237") + n.slice(b + 1), full: n, kind: "i" }; return { text: n, full: n + ".", kind: "stop" };
}
/** a name on paper: the writing without its dot, and where the dot goes. All numbers are parts of the font size, from the left end of the line and up from its base */
export function dotOf(name: string, font: string): { text: string; kind: Name["kind"]; w: number; x: number; y: number; r: number } {
  const S = 120, c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!, { text, full, kind } = without(name), set = () => { g.font = font.replace("SIZE", `${S}px`); g.textBaseline = "alphabetic"; }; set(); const w = Math.max(g.measureText(text).width, g.measureText(full).width), P = S * .5, W = Math.ceil(w + P * 2), H = Math.ceil(S * 2.2), B = S * 1.5;
  const paint = (t: string) => { c.width = W; c.height = H; set(); g.fillText(t, P, B); return g.getImageData(0, 0, W, H).data; }, a = paint(full), b = paint(text); let x = 0, y = 0, n = 0; for (let i = 3; i < a.length; i += 4) { const d = Math.max(0, a[i] - b[i]) / 255; if (d > .25) { const p = (i - 3) / 4; x += (p % W) * d; y += Math.floor(p / W) * d; n += d; } }
  c.width = c.height = 1; return n ? { text, kind, w: w / S, x: (x / n - P) / S, y: (B - y / n) / S, r: Math.sqrt(n / Math.PI) / S } : { text, kind, w: w / S, x: w / S, y: .08, r: .08 };
}
/** the edge of everything that is dark in a picture, as closed lines */
function trace(a: Uint8ClampedArray, w: number, h: number): P2[][] {
  const v = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : a[(y * w + x) * 4 + 3]), next = new Map<number, [number, number, number]>(), key = (x: number, y: number, side: number) => (y * (w + 2) + x) * 2 + side, L = 128;
  // on every small square of four dots the edge goes in on one side and out on another. side 0: between (x,y) and (x+1,y); 1: between (x,y) and (x,y+1)
  for (let y = -1; y < h; y++) for (let x = -1; x < w; x++) { const q = [v(x, y), v(x + 1, y), v(x + 1, y + 1), v(x, y + 1)], c = (q[0] >= L ? 1 : 0) | (q[1] >= L ? 2 : 0) | (q[2] >= L ? 4 : 0) | (q[3] >= L ? 8 : 0); if (!c || c === 15) continue;
    const t = (i: number, j: number) => (L - q[i]) / (q[j] - q[i]), X = x + 1, Y = y + 1, E: [number, number, number][] = [[X + (q[0] === q[1] ? 0 : t(0, 1)), Y, key(X, Y, 0)], [X + 1, Y + (q[1] === q[2] ? 0 : t(1, 2)), key(X + 1, Y, 1)], [X + (q[3] === q[2] ? 0 : t(3, 2)), Y + 1, key(X, Y + 1, 0)], [X, Y + (q[0] === q[3] ? 0 : t(0, 3)), key(X, Y, 1)]], go = (i: number, j: number) => next.set(E[i][2], [E[j][0], E[j][1], E[j][2]]);
    ({ 1: () => go(3, 0), 2: () => go(0, 1), 3: () => go(3, 1), 4: () => go(1, 2), 5: () => { go(3, 0); go(1, 2); }, 6: () => go(0, 2), 7: () => go(3, 2), 8: () => go(2, 3), 9: () => go(2, 0), 10: () => { go(0, 1); go(2, 3); }, 11: () => go(2, 1), 12: () => go(1, 3), 13: () => go(1, 0), 14: () => go(0, 3) } as Record<number, () => void>)[c](); }
  const out: P2[][] = []; while (next.size) { const first = next.keys().next().value as number, l: P2[] = []; let k = first; while (next.has(k)) { const [x, y, to] = next.get(k)!; next.delete(k); l.push([x - 1, y - 1]); k = to; } if (l.length > 8) out.push(l); } return out;
}
/** fewer points, the same shape */
function plain(l: P2[], e: number): P2[] {
  const keep = new Uint8Array(l.length), far = (a: number, b: number): void => { let m = 0, at = -1; const [ax, ay] = l[a], [bx, by] = l[b % l.length], d = Math.hypot(bx - ax, by - ay) || 1e-6; for (let i = a + 1; i < b; i++) { const [x, y] = l[i], q = d < 1e-3 ? Math.hypot(x - ax, y - ay) : Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / d; if (q > m) { m = q; at = i; } } if (m > e) { keep[at] = 1; far(a, at); far(at, b); } };
  let o = 0, best = 0; l.forEach((p, i) => { const d = Math.hypot(p[0] - l[0][0], p[1] - l[0][1]); if (d > best) { best = d; o = i; } }); keep[0] = keep[o] = 1; far(0, o); far(o, l.length); return l.filter((_, i) => keep[i]);
}
const soft = (l: P2[]): P2[] => l.map((p, i) => { const a = l[(i + l.length - 1) % l.length], b = l[(i + 1) % l.length], c = l[(i + l.length - 2) % l.length], d = l[(i + 2) % l.length]; return [p[0] * .4 + (a[0] + b[0]) * .2 + (c[0] + d[0]) * .1, p[1] * .4 + (a[1] + b[1]) * .2 + (c[1] + d[1]) * .1]; });
const inside = (p: P2, l: P2[]) => { let r = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [x, y] = l[i], [u, v] = l[j]; if (y > p[1] !== v > p[1] && p[0] < ((u - x) * (p[1] - y)) / (v - y) + x) r = !r; } return r; };

/** high: how high a capital letter is, in centimetres. thick: the board it is sawn out of */
export function sawn(name: string, font: string, high: number, thick: number, fine = 1): Name {
  const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!, { text, full, kind } = without(name), set = () => { g.font = `${font.replace("SIZE", `${SIZE}px`)}`; g.textBaseline = "alphabetic"; g.fillStyle = "#000"; }; set(); const pad = SIZE * .6, W = Math.ceil(Math.max(g.measureText(text).width, g.measureText(full).width) + pad * 2), H = Math.ceil(SIZE * 2.3), base = SIZE * 1.5;
  const paint = (t: string, x = 0) => { c.width = W; c.height = H; set(); g.fillText(t, pad + x, base); return g.getImageData(0, 0, W, H).data; };
  // the dot: what the full name has and the other one has not
  const A = paint(full), B = paint(text); let sx = 0, sy = 0, n = 0; for (let i = 3; i < A.length; i += 4) { const d = Math.max(0, A[i] - B[i]) / 255; if (d > .25) { const p = (i - 3) / 4; sx += (p % W) * d; sy += Math.floor(p / W) * d; n += d; } }
  const cap = (() => { const m = g.measureText(kind === "bindu" || /[\u0900-\u097F]/.test(text) ? "\u0926" : "H"); return m.actualBoundingBoxAscent || SIZE * .7; })(), k = high / cap, mid = W / 2, X = (x: number) => (x - mid) * k, Y = (y: number) => (base - y) * k;
  const letters: Letter[] = []; let before = ""; const parts = clusters(text); parts.forEach((t) => { const x0 = g.measureText(before + t).width - g.measureText(t).width; before += t; if (!t.trim()) return; const loops = trace(paint(t, x0), W, H).map((l) => plain(soft(l), .55 / fine).map(([x, y]): P2 => [X(x), Y(y)])).filter((l) => l.length > 3 && Math.abs(ShapeUtils.area(l.map(([x, y]) => new Vector2(x, y)))) > .01 * high * high); if (!loops.length) return;
    const area = loops.map((l) => Math.abs(ShapeUtils.area(l.map(([x, y]) => new Vector2(x, y))))), deep = loops.map((l, i) => loops.filter((o, j) => j !== i && area[j] > area[i] && inside(l[0], o)).length), all = loops.flat(), x = all.map((p) => p[0]), y = all.map((p) => p[1]), lx = Math.min(...x), hx = Math.max(...x), ly = Math.min(...y), hy = Math.max(...y), cx = (lx + hx) / 2;
    const shape = work((w) => loops.forEach((l, i) => { if (deep[i] % 2) return; const holes = loops.filter((o, j) => deep[j] === deep[i] + 1 && area[j] < area[i] && inside(o[0], l)); const put = (p: P2[]) => p.map(([a, b]): P2 => [a - cx, b]); w.saw(put(l), thick, Math.min(.16, thick * .12), 0, 0, holes.map(put)); })); letters.push({ shape, x: cx, y: 0, w: hx - lx, h: hy - ly, text: t }); });
  c.width = c.height = 1; const lo = Math.min(...letters.map((l) => l.x - l.w / 2), n ? X(sx / n) - Math.sqrt(n / Math.PI) * k : 0), hi = Math.max(...letters.map((l) => l.x + l.w / 2), n ? X(sx / n) + Math.sqrt(n / Math.PI) * k : 0), off = (lo + hi) / 2; for (const l of letters) l.x -= off;
  return { letters, w: hi - lo, h: Math.max(...letters.map((l) => l.h)), dot: n ? [X(sx / n) - off, Y(sy / n), Math.sqrt(n / Math.PI) * k] : [hi - off + high * .2, high * .12, high * .1], kind };
}
