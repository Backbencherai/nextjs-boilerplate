import type { Golden } from "../home/plate";
import { inkLength, type Sig, type Who } from "../lib/ink";
import { clear, FIELD, H, name, run, spot, W, words, type Words } from "../pages/sign/engrave";
import type { Place } from "../home/gallery";

/* The gold plate for phones without depth: the same lines, cut into a picture of gold. */
const make = (h: number) => { const c = document.createElement("canvas"); c.width = W; c.height = h; return c; };
/** gold that was brushed around a point */
function gold(g: CanvasRenderingContext2D) {
  const f = g.createLinearGradient(0, 0, W, H); [["#8a5a22", 0], ["#e8bd6d", .16], ["#fff0c2", .30], ["#d39a48", .46], ["#a8702e", .62], ["#f0c878", .80], ["#8d5b24", 1]].forEach(([c, at]) => f.addColorStop(at as number, c as string)); g.fillStyle = f; g.fillRect(0, 0, W, H);
  if ("createConicGradient" in g) { const k = g.createConicGradient(.5, W / 2, H * .3); for (let i = 0; i <= 8; i++) k.addColorStop(i / 8, i % 2 ? "#ffffff30" : "#5a300033"); g.fillStyle = k; g.fillRect(0, 0, W, H); }
  g.lineWidth = 1; for (let i = 0; i < 520; i++) { g.strokeStyle = i % 3 ? "#ffffff0b" : "#4a260012"; g.beginPath(); g.arc(W / 2, H * .3, i * 2.5 + (i % 7) * .4, 0, 7); g.stroke(); }
}
export class FlatPlate implements Golden {
  readonly el = document.createElement("div"); zoom = 0; who: Who = "b"; private back = make(H); private a = make(H); private b = make(FIELD.h); private g1 = this.a.getContext("2d", { willReadFrequently: true })!; private g2 = this.b.getContext("2d", { willReadFrequently: true })!; private near = 0; private T = 0; private fit = 0;
  private runs: { who: Who; sig: Sig; text: string; from: number; at: number }[] = []; private last: (() => void) | null = null;
  constructor() { this.el.className = "fg"; const f = document.createElement("div"); f.className = "fg-i"; gold(this.back.getContext("2d")!); f.append(this.back, this.a, this.b); this.b.style.top = `${(FIELD.y / H) * 100}%`; this.el.append(f); clear(this.g2); }
  open(o: Words) { this.text(o); void Promise.all(["400 88px 'Rozha One'", "500 38px Anek", "400 90px Kalam"].map((f) => document.fonts.load(f).catch(() => []))).then(() => { this.text(o); this.last?.(); }); }
  text(o: Words) { words(this.g1, o); } close() { this.runs = []; this.last = null; }
  names(list: Partial<Record<Who, Sig>>, text: Record<Who, string>, fresh: Who[] = []) {
    const draw = (now: Who[]) => { clear(this.g2); for (const w of ["a", "b"] as const) { const s = list[w]; if (s && !now.includes(w)) name(this.g2, w, s, text[w]); } }; draw(fresh); this.last = () => draw([]); this.runs = []; let wait = .9;
    for (const w of ["a", "b"] as const) { const s = list[w]; if (s && fresh.includes(w)) { this.runs.push({ who: w, sig: s, text: text[w], from: 0, at: this.T + wait }); wait += 3; } } return wait - .4;
  }
  write(who: Who, s: number[], from: number) { run(this.g2, who, s, from, s.length / 3, 1); }
  again() { /* nothing cools down here */ } gleam() { this.el.classList.remove("gleam"); void this.el.offsetWidth; this.el.classList.add("gleam"); }
  find(cx: number, cy: number, who: Who): [number, number] { const r = this.back.getBoundingClientRect(), f = spot(who); return [(((cx - r.left) / r.width) * W - f.x) / f.w, (((cy - r.top) / r.height) * H - FIELD.y - f.y) / f.w]; }
  play(t: number, dt: number, room: Place) {
    this.T = t; for (const r of this.runs) { const k = Math.min(1, Math.max(0, (t - r.at) / 2.6)); if (k > r.from && inkLength(r.sig.ink) >= 0) { name(this.g2, r.who, r.sig, r.text, r.from, k, 1); r.from = k; } }
    // while somebody writes, the place for the name fills the picture
    this.near += (this.zoom - this.near) * (1 - Math.exp(-dt * 5)); const f = spot(this.who), i = this.el.firstElementChild as HTMLElement, fit = Math.round(Math.min(room.w * .86, (room.h - 58) * (W / H)));
    if (fit !== this.fit) { this.fit = fit; i.style.width = `${fit}px`; } const w = i.offsetWidth, h = i.offsetHeight, y = (FIELD.y + f.y + f.w * .235) / H - .5, s = 1 + (Math.max(1, Math.min((room.w * .98) / w, (room.h * .98) / (h * .28))) - 1) * this.near; i.style.transform = `scale(${s.toFixed(4)}) translateY(${(-y * h * this.near).toFixed(1)}px)`; return null;
  }
  /** a picture of it to keep */
  async picture(): Promise<Blob | null> {
    const c = make(H), g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(this.back, 0, 0); const d = g.getImageData(0, 0, W, H), p = d.data, a = this.g1.getImageData(0, 0, W, H).data, b = this.g2.getImageData(0, 0, W, FIELD.h).data, deep = (x: number, y: number) => { if (y < 0) return 0; const k = (y * W + x) * 4, q = y - FIELD.y; return Math.max(a[k], q >= 0 && q < FIELD.h ? b[(q * W + x) * 4] : 0) / 255; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const e = deep(x, y), u = Math.max(0, deep(x, y - 3) - e), k = (y * W + x) * 4; for (let n = 0; n < 3; n++) p[k + n] = p[k + n] * (1 - .82 * e) + [44, 18, 4][n] * .82 * e + (255 - p[k + n]) * .5 * u; } g.putImageData(d, 0, 0);
    const o = document.createElement("canvas"), q = o.getContext("2d")!, m = 54; o.width = W + m * 2; o.height = H + m * 2; q.fillStyle = "#1d0408"; q.fillRect(0, 0, o.width, o.height); q.lineWidth = 26; q.strokeStyle = "#a80f20"; q.strokeRect(30, 30, o.width - 60, o.height - 60); q.lineWidth = 5; q.strokeStyle = "#efc27a"; q.strokeRect(14, 14, o.width - 28, o.height - 28); q.drawImage(c, m, m); q.strokeRect(m, m, W, H); return new Promise((r) => o.toBlob(r, "image/jpeg", .93));
  }
}
