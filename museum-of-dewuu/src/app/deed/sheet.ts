import { bitmap } from "../../engine/assets";
import { PAD, type Signs } from "../../lib/ink";
import { both, dayOf, type Paper } from "./keep";
import { drawInk, handName, PEN } from "./pen";

export const W = 1200, H = 1640;
type G = CanvasRenderingContext2D;
const GREEN = "#17473a", INK = "#2a1c12", LINE_Y = 1290, SIGN_W = 430, LEFT = 118, RIGHT = W - 118 - SIGN_W;

/** guilloche: the woven lines on bank notes and stamp paper */
function weave(g: G, x0: number, x1: number, y: number, h: number, n: number, color: string, alpha: number, turn = false) {
  g.save(); if (turn) { g.translate(W, 0); g.rotate(Math.PI / 2); }
  g.strokeStyle = color; g.globalAlpha = alpha; g.lineWidth = 1.1;
  for (let k = 0; k < n; k++) { g.beginPath(); for (let x = x0; x <= x1; x += 4) { const a = ((x - x0) / 64) * Math.PI * 2 + (k / n) * Math.PI * 2; g.lineTo(x, y + Math.sin(a) * h * 0.5 * (0.72 + 0.28 * Math.sin(a * 0.5 + k)) ); } g.stroke(); }
  g.restore();
}
function rosette(g: G, x: number, y: number, r: number, color: string, alpha: number) {
  g.save(); g.translate(x, y); g.strokeStyle = color; g.globalAlpha = alpha; g.lineWidth = 1;
  for (let k = 0; k < 16; k++) { g.beginPath(); for (let i = 0; i <= 360; i++) { const a = (i / 360) * Math.PI * 2, d = r * (0.63 + 0.29 * Math.cos(a * 8 + (k / 16) * Math.PI * 2) + 0.08 * Math.cos(a * 16)); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.stroke(); }
  g.restore();
}
function spaced(g: G, text: string, x: number, y: number, gap: number) {
  const each = [...text].map((c) => ({ c, w: g.measureText(c).width + gap })); let at = x - (each.reduce((a, b) => a + b.w, 0) - gap) / 2;
  const was = g.textAlign; g.textAlign = "left"; for (const { c, w } of each) { g.fillText(c, at, y); at += w; } g.textAlign = was;
}
function lines(g: G, text: string, w: number) {
  const out: string[] = []; let row = ""; for (const word of text.split(/\s+/)) { const n = row ? `${row} ${word}` : word; if (g.measureText(n).width > w && row) { out.push(row); row = word; } else row = n; } if (row) out.push(row); return out;
}

/** red wax with a palace door and a heart pressed into it */
export function wax(g: G, x: number, y: number, r: number, k = 1) {
  g.save(); g.translate(x, y); const z = 1 + (1 - k) * 1.3; g.scale(z, z); g.globalAlpha = Math.min(1, k * 2.4);
  const blob = (s: number) => { g.beginPath(); for (let i = 0; i <= 90; i++) { const a = (i / 90) * Math.PI * 2, d = r * s * (1 + 0.035 * Math.sin(a * 5 + 1) + 0.028 * Math.sin(a * 9 + 2.2) + 0.018 * Math.sin(a * 14)); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); };
  g.shadowColor = "#3a0a1299"; g.shadowBlur = r * 0.22; g.shadowOffsetY = r * 0.08; blob(1);
  let f = g.createRadialGradient(-r * 0.4, -r * 0.5, r * 0.1, 0, 0, r * 1.1); f.addColorStop(0, "#c93a4c"); f.addColorStop(0.45, "#951c30"); f.addColorStop(1, "#650e1e"); g.fillStyle = f; g.fill(); g.shadowColor = "transparent";
  g.beginPath(); g.arc(0, 0, r * 0.76, 0, 7); f = g.createLinearGradient(-r, -r, r, r); f.addColorStop(0, "#5c0c1b"); f.addColorStop(0.5, "#8a1a2c"); f.addColorStop(1, "#b83145"); g.fillStyle = f; g.fill();
  g.lineWidth = r * 0.035; g.strokeStyle = "#d9596a88"; g.beginPath(); g.arc(0, 0, r * 0.76, 0.3, 2.5); g.stroke(); g.strokeStyle = "#3d061188"; g.beginPath(); g.arc(0, 0, r * 0.76, 3.4, 5.7); g.stroke();
  const arch = (o: number, c: string) => { g.save(); g.translate(o, o); g.strokeStyle = c; g.lineWidth = r * 0.055; g.lineJoin = "round"; g.beginPath(); g.moveTo(-r * 0.40, r * 0.42); g.lineTo(-r * 0.40, -r * 0.05); g.quadraticCurveTo(-r * 0.40, -r * 0.24, -r * 0.24, -r * 0.27); g.quadraticCurveTo(-r * 0.20, -r * 0.46, 0, -r * 0.56); g.quadraticCurveTo(r * 0.20, -r * 0.46, r * 0.24, -r * 0.27); g.quadraticCurveTo(r * 0.40, -r * 0.24, r * 0.40, -r * 0.05); g.lineTo(r * 0.40, r * 0.42); g.closePath(); g.stroke(); g.fillStyle = c; g.beginPath(); g.moveTo(0, r * 0.32); g.bezierCurveTo(-r * 0.38, r * 0.04, -r * 0.22, -r * 0.24, 0, -r * 0.06); g.bezierCurveTo(r * 0.22, -r * 0.24, r * 0.38, r * 0.04, 0, r * 0.32); g.fill(); g.restore(); };
  arch(r * 0.022, "#e06b7a99"); arch(-r * 0.012, "#4a0815");
  g.restore();
}

/** the deed on stamp paper, as a picture that can also be saved and sent */
export class Sheet {
  signs: Signs = {};
  upto = { a: 1, b: 1 };
  seal = 0;
  private base = document.createElement("canvas");
  constructor(readonly canvas: HTMLCanvasElement, private p: Paper) { canvas.width = this.base.width = W; canvas.height = this.base.height = H; }

  async load() {
    await Promise.all(["400 60px Rozha", "400 30px Marcellus", "400 40px Halant", "600 40px Halant", "400 60px Kalam"].map((f) => document.fonts.load(f).catch(() => null)));
    const g = this.base.getContext("2d")!, { p } = this;
    let f = g.createLinearGradient(0, 0, W * 0.4, H); f.addColorStop(0, "#fbf4e2"); f.addColorStop(0.6, "#f5ead0"); f.addColorStop(1, "#ecdcb8"); g.fillStyle = f; g.fillRect(0, 0, W, H);
    // fibres in the paper
    let r = 7; const rnd = () => (r = (Math.imul(r, 48271) >>> 0) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) { g.strokeStyle = rnd() > 0.5 ? "#8a6a3a14" : "#ffffff44"; g.lineWidth = 0.8 + rnd(); const x = rnd() * W, y = rnd() * H, a = rnd() * 6.3, l = 6 + rnd() * 26; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + 0.5) * l * 1.7, y + Math.sin(a + 0.5) * l * 1.7); g.stroke(); }
    rosette(g, W / 2, 960, 420, GREEN, 0.06);
    // the border
    for (const [y, t] of [[62, false], [H - 62, false]] as [number, boolean][]) weave(g, 40, W - 40, y, 38, 9, GREEN, 0.5, t);
    g.save(); for (const x of [62, W - 62]) { g.save(); g.translate(x, 0); g.rotate(Math.PI / 2); weave(g, 40, H - 40, 0, 38, 9, GREEN, 0.5); g.restore(); } g.restore();
    g.strokeStyle = GREEN; g.lineWidth = 3; g.strokeRect(36, 36, W - 72, H - 72); g.lineWidth = 1.4; g.strokeRect(90, 90, W - 180, H - 180);
    // the stamp in the upper part
    const sy = 104, sh = 452; f = g.createLinearGradient(0, sy, 0, sy + sh); f.addColorStop(0, "#c9dccb"); f.addColorStop(1, "#dfe6c9"); g.fillStyle = f; g.fillRect(104, sy, W - 208, sh);
    g.save(); g.beginPath(); g.rect(104, sy, W - 208, sh); g.clip(); for (let i = 0; i < 12; i++) weave(g, 104, W - 104, sy + 20 + i * 38, 46, 5, GREEN, 0.14); rosette(g, 232, sy + 236, 118, GREEN, 0.34); rosette(g, W - 232, sy + 236, 118, GREEN, 0.34); g.restore();
    g.strokeStyle = GREEN; g.lineWidth = 2.5; g.strokeRect(104, sy, W - 208, sh);
    g.fillStyle = "#e3ead3"; g.beginPath(); g.ellipse(W / 2, sy + 262, 282, 176, 0, 0, 7); g.fill(); g.lineWidth = 2; g.stroke(); g.beginPath(); g.ellipse(W / 2, sy + 262, 272, 167, 0, 0, 7); g.lineWidth = 1; g.stroke();
    try {
      const e = await bitmap("/art/engraving.webp", false), c = document.createElement("canvas"); c.width = e.width; c.height = e.height; const q = c.getContext("2d")!; q.drawImage(e, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = GREEN; q.fillRect(0, 0, c.width, c.height); e.close();
      const w = 462; g.drawImage(c, W / 2 - w / 2, sy + 262 - 140, w, (w * c.height) / c.width);
    } catch { /* then without the palace */ }
    g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = GREEN; g.font = "400 31px Marcellus, serif"; spaced(g, p.top.toUpperCase(), W / 2, sy + 54, 7);
    g.font = "400 60px Rozha, serif"; for (const x of [232, W - 232]) { g.fillStyle = "#e3ead3"; g.beginPath(); g.arc(x, sy + 236, 62, 0, 7); g.fill(); g.strokeStyle = GREEN; g.lineWidth = 1.4; g.stroke(); g.fillStyle = GREEN; g.font = "400 47px Rozha, serif"; g.fillText("22", x, sy + 238); g.font = "400 19px Marcellus, serif"; g.fillText("thousand", x, sy + 262); }
    // the words
    g.fillStyle = INK; g.font = "400 168px Rozha, serif"; g.fillText(p.title, W / 2, 738);
    g.fillStyle = "#a81f38"; g.font = "600 32px Halant, serif"; g.fillText(p.no, W / 2, 796);
    g.fillStyle = INK; g.font = "400 41px Halant, serif"; lines(g, p.text, 880).forEach((t, i) => g.fillText(t, W / 2, 874 + i * 57));
    // where they sign
    for (const [x, name, role] of [[LEFT, p.a, p.under[0]], [RIGHT, p.b, p.under[1]]] as [number, string, string][]) {
      g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 14, LINE_Y); g.lineTo(x + SIGN_W - 14, LINE_Y); g.stroke();
      g.fillStyle = INK; g.font = "600 38px Halant, serif"; g.fillText(name, x + SIGN_W / 2, LINE_Y + 50); g.fillStyle = "#675039"; g.font = "400 28px Halant, serif"; g.fillText(role, x + SIGN_W / 2, LINE_Y + 88);
    }
    this.draw();
  }

  draw() {
    const g = this.canvas.getContext("2d")!, { signs: s, p } = this; g.drawImage(this.base, 0, 0);
    for (const [w, x, name] of [["a", LEFT, p.a], ["b", RIGHT, p.b]] as const) { const q = s[w]; if (!q || !this.upto[w]) continue; const y = LINE_Y - (SIGN_W / PAD) * 0.80; if (q.typed) handName(g, name, x, y, SIGN_W, PEN[w], this.upto[w]); else drawInk(g, q.ink, x, y, SIGN_W, PEN[w], this.upto[w]); }
    if (both(s)) { g.fillStyle = "#675039"; g.textAlign = "center"; g.font = "400 28px Halant, serif"; g.fillText(`Signed on ${new Date(dayOf(s)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`, W / 2, 1448 + 86); }
    if (this.seal > 0) wax(g, W / 2, 1418, 84, this.seal);
  }
  blob() { return new Promise<Blob | null>((r) => this.canvas.toBlob(r, "image/jpeg", 0.92)); }
}
