import { random } from "../lib/random";

/* The ornament of the hall, drawn with nothing but small mirrors. Every one of them is a real piece with a place, a turn,
   a size and a shape. The patterns are my own, after the way such halls are made: stars, petals, pearls, vines. */
export const enum Cut { Round, Petal, Drop, Kite, Square, Triangle, Mango }
/** colours of glass: 0 silver, 1 ruby, 2 emerald, 3 sapphire, 4 amber */
export type Piece = { cut: Cut; x: number; y: number; a: number; w: number; h: number; tint: number };
const TAU = Math.PI * 2;

/** a flat drawing in metres */
export class Drawing {
  readonly list: Piece[] = []; private rnd; private grid = new Map<string, Piece[]>(); private readonly G = .06;
  constructor(seed = 3, readonly allowed: (x: number, y: number, r: number) => boolean = () => true) { this.rnd = random(seed); }
  put(cut: Cut, x: number, y: number, w: number, h = w, a = 0, tint = 0) {
    if (!this.allowed(x, y, Math.max(w, h))) return; const p = { cut, x, y, a, w, h, tint }; this.list.push(p);
    const r = Math.max(w, h), g = this.G; for (let i = Math.floor((x - r) / g); i <= Math.floor((x + r) / g); i++) for (let j = Math.floor((y - r) / g); j <= Math.floor((y + r) / g); j++) { const k = `${i},${j}`, l = this.grid.get(k); if (l) l.push(p); else this.grid.set(k, [p]); }
  }
  /** how far the next piece is (roughly: every piece counts as an ellipse) */
  room(x: number, y: number) {
    let best = .06; const g = this.G, i = Math.floor(x / g), j = Math.floor(y / g);
    for (let u = i - 1; u <= i + 1; u++) for (let v = j - 1; v <= j + 1; v++) for (const p of this.grid.get(`${u},${v}`) ?? []) { const c = Math.cos(p.a), s = Math.sin(p.a), dx = x - p.x, dy = y - p.y, X = (dx * c + dy * s) / p.w, Y = (-dx * s + dy * c) / p.h, l = Math.hypot(X, Y), d = l < 1e-6 ? -Math.min(p.w, p.h) : Math.hypot(dx, dy) * (1 - 1 / l); if (d < best) best = d; }
    return best;
  }
  /** gold dust between the shapes: tiny pearls, not too many */
  dust(x0: number, y0: number, x1: number, y1: number, many: number, big = .0062, small = .0034) { const { rnd } = this, n = Math.round((x1 - x0) * (y1 - y0) * many); for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0), r = small + (big - small) * rnd() ** 2; if (this.room(x, y) > r + .0045) this.put(Cut.Round, x, y, r); } }
  /** a vine that rolls up, with leaves on both sides. way: 1 or -1 */
  scroll(x: number, y: number, R: number, way: number, from: number, turns = 1.3, tint = 2) {
    const n = Math.round((turns * TAU * R * .72) / .0135); let next = .02;
    for (let i = 0; i <= n; i++) { const t = i / n, r = R * (1 - .74 * t ** .9), a = from + way * t * turns * TAU, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; this.put(Cut.Round, X, Y, .0046 * (1 - .3 * t));
      if (t >= next) { const L = R * (.165 - .075 * t), d = a + (way * Math.PI) / 2; next = t + .064 + .03 * t; for (const s of [-1, 1]) { const b = d + s * way * .85, w = L * .44; this.put(Cut.Mango, X + Math.cos(b) * L * 1.12, Y + Math.sin(b) * L * 1.12, w * -s * way, L * .82, b - Math.PI / 2, s > 0 ? tint : 0); } } }
    this.ring(Cut.Petal, x, y, 6, R * .125, R * .040, R * .070, from); this.put(Cut.Round, x, y, R * .046, undefined, 0, 1);
  }
  ring(cut: Cut, x: number, y: number, n: number, r: number, w: number, h = w, turn = 0, out = true, tint = 0) { for (let i = 0; i < n; i++) { const a = turn + (i / n) * TAU; this.put(cut, x + Math.cos(a) * r, y + Math.sin(a) * r, w, h, a - Math.PI / 2 + (out ? 0 : Math.PI), tint); } }
  /** a flower that is nothing but rings */
  rose(x: number, y: number, R: number, n = 16, tint = 1, turn = 0) {
    this.put(Cut.Round, x, y, R * .15, R * .15, 0, tint); this.ring(Cut.Round, x, y, n / 2, R * .225, R * .036, undefined, turn);
    this.ring(Cut.Petal, x, y, n / 2, R * .39, R * .072, R * .125, turn, true, 0); this.ring(Cut.Kite, x, y, n / 2, R * .47, R * .040, R * .075, turn + TAU / n, true, tint ? 4 : 0);
    this.ring(Cut.Round, x, y, n * 2, R * .605, R * .034, undefined, turn + TAU / n / 4); this.ring(Cut.Drop, x, y, n, R * .78, R * .086, R * .130, turn, false, 0); this.ring(Cut.Round, x, y, n, R * .945, R * .040, undefined, turn + TAU / n / 2, true, tint);
  }
  /** a star of eight in a square, again and again */
  lattice(x0: number, y0: number, x1: number, y1: number, a: number) {
    const i0 = Math.floor(x0 / a) - 1, i1 = Math.ceil(x1 / a) + 1, j0 = Math.floor(y0 / a) - 1, j1 = Math.ceil(y1 / a) + 1;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const x = i * a, y = j * a, odd = (i + j) & 1;
      this.put(Cut.Round, x, y, a * .088, a * .088, 0, 0); this.ring(Cut.Round, x, y, 16, a * .128, a * .0165, undefined, 0); this.ring(Cut.Petal, x, y, 8, a * .213, a * .040, a * .066, 0, true, 0); this.ring(Cut.Kite, x, y, 8, a * .248, a * .024, a * .042, TAU / 16, true, odd ? 1 : 2);
      this.ring(Cut.Round, x, y, 24, a * .325, a * .0165, undefined, TAU / 48); this.ring(Cut.Kite, x, y, 8, a * .405, a * .056, a * .062, 0, true, 0); this.ring(Cut.Triangle, x, y, 8, a * .385, a * .036, a * .034, TAU / 16, true, 4);
      const X = x + a / 2, Y = y + a / 2; this.put(Cut.Round, X, Y, a * .060, a * .060, 0, odd ? 3 : 1); this.ring(Cut.Petal, X, Y, 4, a * .125, a * .035, a * .058, 0); this.ring(Cut.Petal, X, Y, 4, a * .130, a * .030, a * .060, TAU / 8); }
  }
  /** a net of pearls with a flower in every mesh */
  diaper(x0: number, y0: number, x1: number, y1: number, w: number, h: number) {
    const i0 = Math.floor(x0 / w) - 1, i1 = Math.ceil(x1 / w) + 1, j0 = Math.floor(y0 / h) * 2 - 1, j1 = Math.ceil(y1 / h) * 2 + 1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (i + (j & 1) * .5) * w, y = (j * h) / 2, odd = ((i % 3) + 3 + (((j % 3) + 3) % 3)) % 3;
      // two sides of the mesh, bent like the neck of a swan
      for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const t = (k + .5) / 7, e = t + Math.sin(t * TAU) * .085; this.put(Cut.Round, x + s * e * w * .5, y - h * .5 + t * h * .5, w * (k === 3 ? .034 : .025)); }
      this.put(Cut.Kite, x, y - h * .5, w * .055, w * .075, 0, 0);
      this.put(Cut.Round, x, y - h * .02, w * .062, undefined, 0, 1 + ((odd + (j & 1)) % 3)); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + Math.PI / 2; this.put(Cut.Petal, x + Math.cos(a) * w * .165, y - h * .02 + Math.sin(a) * w * .165, w * .058, w * .092, a - Math.PI / 2, 0); }
      for (const s of [-1, 1]) this.put(Cut.Mango, x + s * w * .120, y - h * .245, w * .050 * s, w * .085, s * -.62, 2); this.put(Cut.Drop, x, y - h * .295, w * .040, w * .070, 0, 0); this.put(Cut.Drop, x, y + h * .235, w * .044, w * .070, 0, 0); for (const s of [-1, 1]) this.put(Cut.Round, x + s * w * .105, y + h * .185, w * .026); }
  }
  /** a band between two lines of little squares */
  band(x: number, y: number, long: number, wide: number, a = 0, tint = 1) {
    const c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number) => [x + c * u - s * v, y + s * u + c * v] as const, step = wide * .82, n = Math.max(1, Math.round(long / step)), d = long / n, small = wide * .20, m = Math.round(long / small);
    for (let i = 0; i < n; i++) { const u = (i + .5) * d, [X, Y] = at(u, 0); this.put(Cut.Round, X, Y, wide * .190, undefined, 0, i % 2 ? 0 : tint); for (let k = 0; k < 4; k++) { const b = a + (k / 4) * TAU + TAU / 8, q = wide * .235; this.put(Cut.Petal, X + Math.cos(b) * q * .98, Y + Math.sin(b) * q * .98, wide * .046, wide * .095, b - Math.PI / 2, 0); } const [p, q] = at(i * d, 0); this.put(Cut.Kite, p, q, wide * .070, wide * .22, a, 0); }
    for (let i = 0; i < m; i++) for (const v of [-1, 1]) { const [X, Y] = at((i + .5) * (long / m), v * wide * .425); this.put(Cut.Square, X, Y, wide * .070, wide * .050, a, 0); }
  }
  /** petals side by side, standing up like the edge of a lotus */
  frieze(x: number, y: number, long: number, h: number, a = 0, tint = 1) { const c = Math.cos(a), s = Math.sin(a), n = Math.round(long / (h * .62)), d = long / n; for (let i = 0; i < n; i++) { const u = (i + .5) * d; this.put(Cut.Drop, x + c * u - s * h * .43, y + s * u + c * h * .43, h * .24, h * .40, a, 0); this.put(Cut.Round, x + c * i * d - s * h * .86, y + s * i * d + c * h * .86, h * .085, undefined, 0, tint); this.put(Cut.Drop, x + c * i * d - s * h * .30, y + s * i * d + c * h * .30, h * .062, h * .19, a, 4); } }
}
