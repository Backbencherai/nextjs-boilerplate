import { DYE, type Dye } from "./cloth";
import { FONT } from "./faces";
import { leaning, T0, TILE } from "./table";

/* The head of every room: a woven band of small tiles, seen from above. A wave runs through it, and what lies there then
   says where one is. Drawn flat, but it falls exactly like the big ones. */
export type Stripe = { /** ground, second, third, light */ c: [Dye, Dye, Dye, Dye]; kind: "diamond" | "heart" | "chevron" | "dot"; ink?: string };
const HEART = ["01010", "11111", "11111", "01110", "00100"], shade = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16), q = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))); return `rgb(${q.join()})`; };
/** the colour of every stitch. rows count from the top; the border runs along the lower edge */
function stitches(W: number, L: number, s: Stripe): string[][] {
  const [A, B, C, D] = s.c.map((q) => DYE[q]), F = L - 4, cy = (F - 1) / 2, cx = (W - 1) / 2;
  return Array.from({ length: L }, (_, y) => Array.from({ length: W }, (_, x) => {
    const X = Math.round(Math.abs(x - cx)); if (y >= F) { const r = y - F; if (r === 0 || r === 3) return r === 3 ? B : D; const z = X % 4; return r === 1 ? (z === 0 ? C : B) : z === 2 ? C : B; }
    // tone in tone, so that the letters stay what one sees first
    const soft = shade(A, -.20), up = shade(A, .13), Y = Math.round(Math.abs(y - cy)); if (s.kind === "diamond") { const r = Math.abs((X % 10) - 5) + Y; return r === 1 ? up : r === 3 ? soft : r === 0 ? up : A; } if (s.kind === "chevron") { const v = (Y + Math.abs((X % 8) - 4)) % 6; return v < 2 ? soft : v === 3 ? up : A; }
    if (s.kind === "heart") { const i = x % 9, j = y - Math.floor((F - 5) / 2); return i < 5 && j >= 0 && j < 5 && HEART[j][i] === "1" ? soft : A; } return (x + y * 2) % 5 === 0 ? soft : A;
  }));
}
const REST = T0.rest, H = TILE.h / TILE.d, T = TILE.t / TILE.d, OFF = H * Math.sin(REST) + T * Math.cos(REST), SPAN = 9;
export class Band {
  private lies: HTMLCanvasElement; private stands: HTMLCanvasElement; private art: HTMLCanvasElement; private rows: number; readonly cols: number; private cell: string[][]; private dy: number; private g: CanvasRenderingContext2D; readonly end: number;
  /** W, H: in dots of the canvas; d: how far apart the tiles stand; top: what is hidden behind the edge of the screen; mid: where the middle of the letters is, px: how large they are, wide: how wide they may be */
  constructor(readonly canvas: HTMLCanvasElement, readonly W: number, readonly HH: number, readonly d: number, stripe: Stripe, text: string, o: { mid: number; px: number; wide: number }) {
    canvas.width = W; canvas.height = HH; this.g = canvas.getContext("2d")!; this.dy = (d * TILE.w) / TILE.d; const n = (this.rows = Math.ceil(HH / this.dy)), m = (this.cols = Math.ceil(W / d) + 3), cell = (this.cell = stitches(m, n, stripe)), y0 = HH - n * this.dy; this.end = m + SPAN + 5;
    const page = () => { const c = document.createElement("canvas"); c.width = W; c.height = HH; return [c, c.getContext("2d")!] as const; }, [art, a] = page(), [lies, l] = page(), [stands, s] = page(); this.art = art; this.lies = lies; this.stands = stands;
    // what is painted on their backs
    for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { a.fillStyle = cell[j][i]; a.fillRect(this.x(i), y0 + j * this.dy, d + .6, this.dy + .6); }
    a.textAlign = "center"; a.textBaseline = "alphabetic"; let px = o.px; a.font = `${px}px ${FONT}, serif`; const w = a.measureText(text).width; if (w > o.wide) px *= o.wide / w; a.font = `${px}px ${FONT}, serif`; const y = o.mid + a.measureText("H").actualBoundingBoxAscent / 2; const write = (g: CanvasRenderingContext2D, k: number) => { g.save(); g.textAlign = "center"; g.font = `${px}px ${FONT}, serif`; g.globalAlpha = k; g.fillStyle = stripe.ink ?? "#fff6e2"; g.fillText(text, W / 2, y); g.restore(); }; a.fillStyle = stripe.ink ? "rgba(255,240,200,.5)" : "rgba(40,0,14,.45)"; a.fillText(text, W / 2 + d * .04, y + d * .20); write(a, 1);
    // the light on them: a dark line where the one before rests, a bright edge at the top end
    const c = document.createElement("canvas"), cw = (c.width = Math.max(4, Math.round(d))), ch = (c.height = Math.max(4, Math.round(this.dy))), k = c.getContext("2d")!, u = cw / 10; let G = k.createLinearGradient(0, 0, cw, 0); G.addColorStop(0, "rgba(28,0,12,.62)"); G.addColorStop(.13, "rgba(28,0,12,.24)"); G.addColorStop(.42, "rgba(28,0,12,0)"); G.addColorStop(.62, "rgba(255,255,255,0)"); G.addColorStop(.86, "rgba(255,255,255,.17)"); G.addColorStop(.93, "rgba(255,255,255,.52)"); G.addColorStop(1, "rgba(255,255,255,.12)"); k.fillStyle = G; k.fillRect(0, 0, cw, ch);
    G = k.createLinearGradient(0, 0, 0, ch); const e = Math.min(.3, .75 / ch * u); G.addColorStop(0, "rgba(28,0,12,.42)"); G.addColorStop(e, "rgba(255,255,255,.12)"); G.addColorStop(e * 2.2, "rgba(255,255,255,0)"); G.addColorStop(1 - e * 1.6, "rgba(28,0,12,0)"); G.addColorStop(1, "rgba(28,0,12,.46)"); k.fillStyle = G; k.fillRect(0, 0, cw, ch);
    l.drawImage(art, 0, 0); for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { l.drawImage(c, this.x(i), y0 + j * this.dy, d, this.dy); const r = (((i * 73 + j * 151) * 7919) % 101) / 101 - .5; l.fillStyle = r > 0 ? `rgba(255,255,255,${r * .12})` : `rgba(20,0,10,${-r * .18})`; l.fillRect(this.x(i), y0 + j * this.dy, d, this.dy); }
    // the letters stay easy to read: the light only plays on them a little
    write(l, .62);
    // upright one only sees the upper edges, and the dark between them
    s.fillStyle = "#4a3f42"; s.fillRect(0, 0, W, HH); for (let j = 0; j < n; j++) for (let i = 0; i < m + 1; i++) { this.top(s, i, j, (i - 1 - OFF) * d, T * d, 0); }
    this.y0 = y0;
  }
  private y0 = 0;
  /** where the visible piece of this one begins when it lies */
  private x(i: number) { return (i - 2) * this.d; }
  private top(g: CanvasRenderingContext2D, i: number, j: number, x: number, w: number, lift: number) { const c = this.cell[j]?.[Math.min(this.cols - 1, i)] ?? "#fff", y = this.y0 + j * this.dy, b = Math.max(.5, this.dy * .06); g.fillStyle = shade(c, .10); g.fillRect(x, y + b, w, this.dy - 2 * b); g.fillStyle = `rgba(255,255,255,${.42 - .2 * lift})`; g.fillRect(x, y + b, Math.max(.7, w * .22), this.dy - 2 * b); }
  /** wave: how many of them have been reached. Less than nothing: all stand */
  draw(wave: number) {
    const { g, d, HH, dy, y0 } = this; if (wave >= this.end) { g.drawImage(this.lies, 0, 0); return; } g.drawImage(this.stands, 0, 0); if (wave <= 0) return;
    // the ones that are at rest already, in one go
    const done = Math.floor(wave - SPAN - 3), X = this.x(done + 1); if (done > 0) g.drawImage(this.lies, 0, 0, X, HH, 0, 0, X, HH);
    for (let j = 0; j < this.rows; j++) { const late = 1.1 * Math.sin(j * 1.3) + 1.2 * ((j * 37) % 7) / 7, y = y0 + j * dy; for (let i = Math.min(this.cols - 1, Math.ceil(wave) + 1); i > Math.max(-1, done); i--) {
      const p = wave - i - late - .6 * (((i * 53 + j * 29) % 11) / 11), th = leaning(p), s = Math.sin(th) / Math.sin(REST), foot = (i - 1 - OFF) * d; if (th <= 0) continue; const R = foot + H * Math.sin(th) * d, t = T * Math.cos(th) * d, L = Math.max(foot, R - d);
      // its shadow, its back, its upper edge
      g.fillStyle = `rgba(20,4,12,${.30 * (1 - s)})`; g.fillRect(R + t, y, d * .8 * (1 - s) + 1, dy); g.drawImage(this.art, this.x(i), y, d, dy, L, y, R - L + .5, dy); g.fillStyle = `rgba(24,0,12,${.62 * (1 - s)})`; g.fillRect(L, y, R - L + .5, dy); this.top(g, i, j, R, Math.max(t, .8), s);
    } }
  }
}
