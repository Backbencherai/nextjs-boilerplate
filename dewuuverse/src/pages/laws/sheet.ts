import { PAD, type Signs } from "../../lib/ink";
import { both, dayOf, type Paper } from "./keep";
import { drawInk, handName, PEN } from "./pen";

/* The laws as a sheet out of a star atlas: the sky with their two first letters as constellations, the laws below, and room for two names. */
export const W = 1200, H = 2130;
type G = CanvasRenderingContext2D;
const LINE_Y = 1890, SIGN_W = 440, LEFT = 96, RIGHT = W - 96 - SIGN_W, GOLD = "#f0c987", CREAM = "#fff1df", BIG = "Unbounded, sans-serif", TEXT = 'Figtree, "Noto Sans Devanagari", sans-serif';

/** letters made of stars: corners on a field of 4 by 6, joined by lines */
const STARS: Record<string, string> = { A: "06 13 20 33 46|13 33", B: "00 06|00 21 32 23 03|23 34 35 26 06", C: "41 20 02 04 26 45", D: "00 06|00 21 42 44 25 06", E: "40 00 03 06 46|03 33", F: "40 00 03 06|03 33", G: "41 20 02 04 26 45 43 23", H: "00 03 06|40 43 46|03 43", I: "20 23 26", J: "30 34 26 05", K: "00 03 06|40 03 46", L: "00 03 06 46", M: "06 00 23 40 46", N: "06 00 23 46 40", O: "20 02 04 26 44 42 20", P: "06 00 31 32 23 03", Q: "20 02 04 26 44 42 20|24 46", R: "06 03 00 31 32 23 03|23 46", S: "41 20 01 23 45 26 05", T: "00 20 40|20 23 26", U: "00 04 26 44 40", V: "00 13 26 33 40", W: "00 16 23 36 40", X: "00 23 46|40 23 06", Y: "00 23 40|23 26", Z: "00 40 23 06 46" };
const first = (name: string) => { const c = name.normalize("NFD").replace(/[^A-Za-z]/g, "").charAt(0).toUpperCase(); return STARS[c] ?? "20 32 44 25 06 13 20"; };

function lines(g: G, text: string, w: number) { const out: string[] = []; let row = ""; for (const word of text.split(/\s+/)) { const n = row ? `${row} ${word}` : word; if (g.measureText(n).width > w && row) { out.push(row); row = word; } else row = n; } if (row) out.push(row); return out; }
function star(g: G, x: number, y: number, r: number, color = CREAM) { const f = g.createRadialGradient(x, y, 0, x, y, r * 5); f.addColorStop(0, `${color}`); f.addColorStop(.12, `${color}cc`); f.addColorStop(.35, `${color}22`); f.addColorStop(1, `${color}00`); g.fillStyle = f; g.fillRect(x - r * 5, y - r * 5, r * 10, r * 10); g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, r * .62, 0, 7); g.fill(); }
/** words along a circle */
function around(g: G, text: string, x: number, y: number, r: number, mid: number, gap = 0) { const each = [...text].map((c) => ({ c, w: g.measureText(c).width + gap })), all = each.reduce((a, b) => a + b.w, 0); let a = mid - all / r / 2; g.textAlign = "center"; for (const { c, w } of each) { a += w / r / 2; g.save(); g.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); g.rotate(a + Math.PI / 2); g.fillText(c, 0, 0); g.restore(); a += w / r / 2; } }

/** a golden star that is pressed on when both have signed */
export function seal(g: G, x: number, y: number, r: number, k = 1) {
  g.save(); g.translate(x, y); const z = 1 + (1 - k) * 1.3; g.scale(z, z); g.rotate(-.12); g.globalAlpha = Math.min(1, k * 2.4); g.shadowColor = "#02041a"; g.shadowBlur = r * .3; g.shadowOffsetY = r * .08;
  g.beginPath(); for (let i = 0; i < 56; i++) { const a = (i / 56) * 6.2832, d = i % 2 ? r * .88 : r; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); const f = g.createLinearGradient(-r, -r, r, r); for (const [p, c] of [[0, "#8d5f22"], [.18, "#f0cf8c"], [.33, "#fff4d0"], [.48, "#d9a552"], [.62, "#a87630"], [.8, "#f6dc9c"], [1, "#a06c28"]] as [number, string][]) f.addColorStop(p, c); g.fillStyle = f; g.fill(); g.shadowColor = "transparent";
  g.strokeStyle = "#7a4f1b"; g.lineWidth = r * .02; for (const q of [.78, .74, .47]) { g.beginPath(); g.arc(0, 0, r * q, 0, 7); g.stroke(); } g.fillStyle = "#6a4214"; g.font = `700 ${r * .155}px ${BIG}`; g.textBaseline = "middle"; around(g, "FOREVER AND EVER * SIGNED BY TWO *", 0, 0, r * .605, -Math.PI / 2, r * .0165);
  const heart = (o: number, c: string) => { g.fillStyle = c; g.beginPath(); g.moveTo(o, r * .30 + o); g.bezierCurveTo(-r * .44 + o, -r * .02 + o, -r * .22 + o, -r * .36 + o, o, -r * .12 + o); g.bezierCurveTo(r * .22 + o, -r * .36 + o, r * .44 + o, -r * .02 + o, o, r * .30 + o); g.fill(); }; heart(r * .018, "#fff1c4"); heart(0, "#7a4d18"); g.restore();
}

export class Sheet {
  signs: Signs = {}; upto = { a: 1, b: 1 }; seal = 0; private base = document.createElement("canvas");
  constructor(readonly canvas: HTMLCanvasElement, private p: Paper) { canvas.width = this.base.width = W; canvas.height = this.base.height = H; }
  async load() {
    await Promise.all(["600 60px Unbounded", "500 30px Figtree", "600 30px Figtree", "400 60px Kalam"].map((f) => document.fonts.load(f).catch(() => null))); const g = this.base.getContext("2d")!, { p } = this; let q = 41; const r = () => (q = (Math.imul(q, 48271) >>> 0) % 2147483647) / 2147483647;
    let f: CanvasGradient = g.createRadialGradient(W / 2, 560, 60, W / 2, 760, 1330); f.addColorStop(0, "#26326f"); f.addColorStop(.45, "#151d4b"); f.addColorStop(1, "#090d28"); g.fillStyle = f; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 1500; i++) { g.globalAlpha = .12 + r() * .5; g.fillStyle = r() > .7 ? "#ffd9b0" : "#cfdcff"; const s = .6 + Math.pow(r(), 6) * 2.4; g.beginPath(); g.arc(r() * W, r() * H, s, 0, 7); g.fill(); } g.globalAlpha = 1;
    // two thin lines around everything
    g.strokeStyle = GOLD; g.lineWidth = 2; g.strokeRect(34, 34, W - 68, H - 68); g.globalAlpha = .5; g.lineWidth = 1; g.strokeRect(46, 46, W - 92, H - 92); g.globalAlpha = 1;
    g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = GOLD; g.font = `600 36px ${TEXT}`; g.fillText(p.top, W / 2, 118); g.fillStyle = CREAM; let s = 62; do { g.font = `600 ${s}px ${BIG}`; s -= 2; } while (g.measureText(p.title).width > W - 170); g.fillText(p.title, W / 2, 196);
    this.sky(g, W / 2, 528, 262, r);
    // the laws
    const x = 168, top = 900, room = LINE_Y - 215 - top; let z = 50; let rows: string[][] = []; for (; z > 20; z--) { g.font = `500 ${z}px ${TEXT}`; rows = p.list.map((t) => lines(g, t, W - x - 96)); const n = rows.reduce((a, b) => a + b.length, 0); if (n * z * 1.24 + (rows.length - 1) * z * .46 <= room) break; }
    let y = top; rows.forEach((t, i) => { g.textAlign = "right"; g.fillStyle = GOLD; g.font = `600 ${z * .86}px ${BIG}`; g.fillText(String(i + 1), x - 26, y); g.textAlign = "left"; g.fillStyle = CREAM; g.font = `500 ${z}px ${TEXT}`; for (const l of t) { g.fillText(l, x, y); y += z * 1.24; } y += z * .46; });
    g.textAlign = "center"; for (const [lx, name, under] of [[LEFT, p.a, p.under[0]], [RIGHT, p.b, p.under[1]]] as [number, string, string][]) { g.strokeStyle = GOLD; g.lineWidth = 2; g.beginPath(); g.moveTo(lx, LINE_Y); g.lineTo(lx + SIGN_W, LINE_Y); g.stroke(); g.fillStyle = CREAM; g.font = `600 38px ${BIG}`; g.fillText(name, lx + SIGN_W / 2, LINE_Y + 52, SIGN_W); g.fillStyle = "#c9d0f2"; g.font = `500 34px ${TEXT}`; g.fillText(under, lx + SIGN_W / 2, LINE_Y + 94, SIGN_W); }
    this.draw();
  }
  /** the map of the sky */
  private sky(g: G, x: number, y: number, R: number, r: () => number) {
    g.save(); let f: CanvasGradient = g.createRadialGradient(x, y - 40, 20, x, y, R); f.addColorStop(0, "#34438c"); f.addColorStop(1, "#111a49"); g.fillStyle = f; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.strokeStyle = GOLD; g.fillStyle = GOLD;
    for (const [q, w, a] of [[1, 2.4, 1], [1.035, 1, .8], [1.125, 1, .8], [1.14, 2.4, 1], [.72, 1, .32], [.44, 1, .32]]) { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.arc(x, y, R * q, 0, 7); g.stroke(); }
    for (let i = 0; i < 180; i++) { const a = (i / 180) * 6.2832, l = i % 15 ? (i % 5 ? .018 : .03) : .05; g.globalAlpha = i % 5 ? .5 : .9; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + Math.cos(a) * R * 1.035, y + Math.sin(a) * R * 1.035); g.lineTo(x + Math.cos(a) * R * (1.035 + l), y + Math.sin(a) * R * (1.035 + l)); g.stroke(); } g.globalAlpha = .26; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; g.beginPath(); g.moveTo(x + Math.cos(a) * R * .10, y + Math.sin(a) * R * .10); g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); g.stroke(); }
    g.setLineDash([9, 8]); g.globalAlpha = .55; g.beginPath(); g.ellipse(x, y, R * .86, R * .62, -.4, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; g.font = `600 19px ${TEXT}`; g.textBaseline = "middle"; "January February March April May June July August September October November December".split(" ").forEach((m, i) => around(g, m, x, y, R * 1.092, -Math.PI / 2 + ((i + .5) / 12) * 6.2832, 1.4));
    g.beginPath(); g.arc(x, y, R, 0, 7); g.clip(); for (let i = 0; i < 620; i++) { const a = r() * 6.2832, d = Math.sqrt(r()) * R, band = Math.abs(Math.sin(a - .9) * d) / R; if (r() < band * 1.2) continue; g.globalAlpha = .25 + r() * .6; g.fillStyle = r() > .75 ? "#ffd9b0" : "#dfe7ff"; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, .7 + Math.pow(r(), 8) * 2.6, 0, 7); g.fill(); } g.globalAlpha = 1;
    // both first letters, as neighbours
    const one = (name: string, cx: number, cy: number, h: number, turn: number) => { const at = (c: string) => { const u = (+c[0] - 2) * h * .155, v = (+c[1] - 3) * (h / 6), j = Math.sin(+c[0] * 7.3 + +c[1] * 3.1) * h * .018; return [cx + u * Math.cos(turn) - v * Math.sin(turn) + j, cy + u * Math.sin(turn) + v * Math.cos(turn) - j]; }; const paths = first(name).split("|").map((t) => t.split(" ")); g.strokeStyle = "#ffe3b3"; g.globalAlpha = .75; g.lineWidth = 2.2; for (const t of paths) { g.beginPath(); t.forEach((c) => g.lineTo(...(at(c) as [number, number]))); g.stroke(); } g.globalAlpha = 1; new Set(paths.flat()).forEach((c) => star(g, ...(at(c) as [number, number]), 6.5)); };
    one(this.p.a, x - R * .40, y + 8, R * .84, -.08); one(this.p.b, x + R * .40, y - 8, R * .84, .08); g.restore(); g.textBaseline = "alphabetic";
  }
  draw() {
    const g = this.canvas.getContext("2d")!, { signs: s, upto, p } = this; g.drawImage(this.base, 0, 0); for (const [w, x, name] of [["a", LEFT, p.a], ["b", RIGHT, p.b]] as ["a" | "b", number, string][]) { const q = s[w]; if (!q) continue; const y = LINE_Y + 12 - SIGN_W / PAD; if (q.typed) handName(g, name, x, y, SIGN_W, PEN[w], upto[w]); else drawInk(g, q.ink, x, y, SIGN_W, PEN[w], upto[w]); }
    g.textAlign = "center"; g.fillStyle = GOLD; g.font = `600 32px ${TEXT}`; const day = s.a || s.b ? new Date(dayOf(s)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : ""; g.fillText(day ? `${p.no}. Signed on ${day}` : p.no, W / 2, H - 70); if (this.seal > 0 && both(s)) seal(g, W / 2, LINE_Y + 2, 78, this.seal);
  }
  blob() { return new Promise<Blob | null>((r) => this.canvas.toBlob(r, "image/jpeg", .93)); }
}
