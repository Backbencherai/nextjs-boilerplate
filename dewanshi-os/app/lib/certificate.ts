import { cropFor, thumb } from "../content";
import { loadFont } from "./fonts";
import { loadImage } from "./asset";
import { COLS, LINES, heartCells } from "./heartgrid";
import { PAD, type Ink, type Sig, type Signs, type Who } from "./ink";
import { dayOf, ours, type Deed } from "./paper";
import { heartIn, wordHeart, wordPhoto } from "./wordart";

/* ──────────────────────────────────────────────────────────────
   The Certificate of Forever. Everything that never changes is painted
   once; the two signatures go on top while they are being written, and
   when both are there, the seal.
   ────────────────────────────────────────────────────────────── */

export const CW = 1200;
export const CH = 1600;
/** each of them has a pen of their own */
export const PEN: Record<Who, string> = { a: "#26306b", b: "#4a1742" };
/** where the two names go */
const LEFT = { x: 128, y: 1262, w: 360 };
const RIGHT = { x: 712, y: 1262, w: 360 };
/** the line to sign on sits this far down the pad, and the same on the paper */
export const ON = 0.82;
const LINE = LEFT.y + (LEFT.w / PAD) * ON;

type G = CanvasRenderingContext2D;
type Fonts = { ui: string; serif: string; hand: string };

async function fonts(): Promise<Fonts> {
  const cs = getComputedStyle(document.documentElement);
  const get = (n: string, or: string) => cs.getPropertyValue(n).trim() || or;
  const f = { ui: get("--f-ui", "sans-serif"), serif: get("--f-serif", "Georgia, serif"), hand: get("--f-hand", "cursive") };
  await Promise.all([`italic 500 190px ${f.serif}`, `600 80px ${f.serif}`, `italic 400 30px ${f.serif}`, `700 26px ${f.ui}`, `600 22px ${f.ui}`, `500 20px ${f.ui}`, `400 90px ${f.hand}`].map((x) => loadFont(x)));
  return f;
}

function heartPath(g: G, x: number, y: number, k: number) {
  g.beginPath();
  g.moveTo(x, y + k * 0.95);
  g.bezierCurveTo(x - k * 2, y - k * 0.2, x - k * 1.05, y - k * 1.35, x, y - k * 0.42);
  g.bezierCurveTo(x + k * 1.05, y - k * 1.35, x + k * 2, y - k * 0.2, x, y + k * 0.95);
  g.closePath();
}

/** the fine wavy lines that real certificates have, so nobody can copy them */
function lace(g: G, main: string) {
  const mid = 76;
  const r = 44;
  const w = CW - mid * 2;
  const h = CH - mid * 2;
  const arc = (Math.PI / 2) * r;
  const sides = [w - 2 * r, arc, h - 2 * r, arc, w - 2 * r, arc, h - 2 * r, arc];
  const all = sides.reduce((a, b) => a + b, 0);
  // a point on a rounded frame, and which way is out
  const at = (s: number): [number, number, number, number] => {
    let k = 0;
    let d = s;
    while (k < 7 && d > sides[k]) d -= sides[k++];
    const turn = Math.floor(k / 2) * (Math.PI / 2);
    const [cw, ch] = k < 2 || (k > 3 && k < 6) ? [w, h] : [h, w];
    let x: number, y: number, nx: number, ny: number;
    if (k % 2 === 0) [x, y, nx, ny] = [-cw / 2 + r + d, -ch / 2, 0, -1];
    else {
      const a = d / r - Math.PI / 2;
      [x, y, nx, ny] = [cw / 2 - r + Math.cos(a) * r, -ch / 2 + r + Math.sin(a) * r, Math.cos(a), Math.sin(a)];
    }
    const [c, q] = [Math.cos(turn), Math.sin(turn)];
    return [CW / 2 + x * c - y * q, CH / 2 + x * q + y * c, nx * c - ny * q, nx * q + ny * c];
  };
  g.save();
  g.lineWidth = 1.1;
  g.strokeStyle = main;
  g.globalAlpha = 0.4;
  const waves = Math.round(all / 58);
  const n = Math.round(all / 4);
  for (let k = 0; k < 8; k++) {
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const s = (i / n) * all;
      const [x, y, nx, ny] = at(Math.min(all - 0.01, s));
      const a = (s / all) * waves * Math.PI * 2;
      const d = Math.sin(a + (k / 8) * Math.PI * 2) * (15 + 5 * Math.cos(a * 2));
      if (i) g.lineTo(x + nx * d, y + ny * d);
      else g.moveTo(x + nx * d, y + ny * d);
    }
    g.stroke();
  }
  g.lineWidth = 2;
  g.globalAlpha = 0.55;
  for (const d of [-26, 26]) {
    g.beginPath();
    g.roundRect(mid + d, mid + d, w - d * 2, h - d * 2, r - d * 0.8);
    g.stroke();
  }
  g.restore();
}

function rosette(g: G, x: number, y: number, r: number, main: string) {
  g.save();
  g.translate(x, y);
  g.lineWidth = 1;
  g.strokeStyle = main;
  g.globalAlpha = 0.075;
  for (let k = 0; k < 14; k++) {
    g.beginPath();
    for (let i = 0; i <= 720; i++) {
      const a = (i / 720) * Math.PI * 2;
      const d = r * (0.62 + 0.3 * Math.cos(a * 9 + (k / 14) * Math.PI * 2) + 0.08 * Math.cos(a * 18));
      g.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    g.stroke();
  }
  g.restore();
}

/** letters with air between them (Safari can't do that on a canvas by itself) */
function spaced(g: G, text: string, x: number, y: number, gap: number) {
  const each = Array.from(text).map((c) => ({ c, w: g.measureText(c).width + gap }));
  let at = x - (each.reduce((a, b) => a + b.w, 0) - gap) / 2;
  const was = g.textAlign;
  g.textAlign = "left";
  for (const { c, w } of each) {
    g.fillText(c, at, y);
    at += w;
  }
  g.textAlign = was;
}

/** `upto` is how much of it is written: 1 is all */
export function drawInk(g: G, ink: Ink, x: number, y: number, w: number, color: string, upto = 1) {
  let left = upto >= 1 ? Infinity : Math.round(ink.reduce((a, s) => a + s.length / 3, 0) * upto);
  g.save();
  g.translate(x, y);
  g.scale(w, w);
  g.lineCap = "round";
  g.lineJoin = "round";
  g.strokeStyle = g.fillStyle = color;
  for (const s of ink) {
    if (left <= 0) break;
    const all = s.length / 3;
    const n = Math.min(all, left);
    left -= all;
    if (n < 2) {
      g.beginPath();
      g.arc(s[0], s[1], s[2] * 0.7, 0, 7);
      g.fill();
      continue;
    }
    let [px, py] = s;
    for (let i = 1; i < n; i++) {
      const [ax, ay, bx, by] = [s[i * 3 - 3], s[i * 3 - 2], s[i * 3], s[i * 3 + 1]];
      const last = i === n - 1;
      const [mx, my] = last ? [bx, by] : [(ax + bx) / 2, (ay + by) / 2];
      g.beginPath();
      g.moveTo(px, py);
      g.quadraticCurveTo(ax, ay, mx, my);
      g.lineWidth = s[i * 3 + 2];
      g.stroke();
      [px, py] = [mx, my];
    }
  }
  g.restore();
}

/** a name written by hand, for someone who would rather type */
export function handName(g: G, name: string, x: number, y: number, w: number, hand: string, color: string, upto = 1) {
  g.save();
  if (upto < 1) {
    g.beginPath();
    g.rect(x, y - w * 0.1, w * upto, w * 0.7);
    g.clip();
  }
  g.translate(x + w / 2, y + (w / PAD) * (ON - 0.14));
  g.rotate(-0.09);
  g.fillStyle = g.strokeStyle = color;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  let px = w * 0.29;
  g.font = `400 ${px}px ${hand}`;
  const tw = g.measureText(name).width;
  if (tw > w * 0.86) g.font = `400 ${(px *= (w * 0.86) / tw)}px ${hand}`;
  const half = Math.min(tw, w * 0.86) / 2;
  g.fillText(name, 0, 0);
  // one quick line under it, like people do
  g.lineWidth = w * 0.009;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(-half * 0.8, px * 0.27);
  g.bezierCurveTo(-half * 0.2, px * 0.12, half * 0.5, px * 0.12, half * 1.04, px * 0.2);
  g.stroke();
  g.restore();
}

/** `k` is how far the stamp has come down: 0 is in the air, 1 is on the paper */
function stamp(g: G, x: number, y: number, r: number, k: number, serif: string, names: [string, string]) {
  g.save();
  g.translate(x, y);
  g.globalAlpha = Math.min(1, k * 2.2);
  const z = 1 + (1 - k) * 1.2;
  g.scale(z, z);
  g.rotate(-0.12 - (1 - k) * 0.5);
  if (k >= 1) {
    g.shadowColor = "rgba(90, 10, 34, .35)";
    g.shadowBlur = 16;
    g.shadowOffsetY = 6;
  }
  for (const [side, tone] of [
    [-1, "#9d1a3c"],
    [1, "#b8234a"],
  ] as const) {
    g.fillStyle = tone;
    g.beginPath();
    g.moveTo(side * r * 0.08, r * 0.55);
    g.lineTo(side * r * 0.62, r * 0.5);
    g.lineTo(side * r * 0.78, r * 1.42);
    g.lineTo(side * r * 0.48, r * 1.24);
    g.lineTo(side * r * 0.28, r * 1.5);
    g.closePath();
    g.fill();
  }
  const tone = g.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 1.08);
  tone.addColorStop(0, "#ff9fb4");
  tone.addColorStop(0.45, "#ea3a62");
  tone.addColorStop(1, "#a3163a");
  g.fillStyle = tone;
  g.beginPath();
  for (let i = 0; i <= 360; i++) {
    const a = (i / 360) * Math.PI * 2;
    const d = r * (1 + 0.042 * Math.cos(a * 30));
    g.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  g.closePath();
  g.fill();
  g.shadowColor = "transparent";
  g.strokeStyle = "rgba(255, 236, 241, .8)";
  g.lineWidth = r * 0.026;
  g.beginPath();
  g.arc(0, 0, r * 0.74, 0, 7);
  g.stroke();
  g.fillStyle = "rgba(255, 236, 241, .85)";
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    g.beginPath();
    g.arc(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, r * 0.022, 0, 7);
    g.fill();
  }
  g.fillStyle = "#fff6f8";
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.font = `600 ${r * 0.46}px ${serif}`;
  const [a, d] = names.map((n) => Array.from(n.trim())[0]?.toUpperCase() ?? "♥");
  g.fillText(a, -r * 0.36, r * 0.12);
  g.fillText(d, r * 0.36, r * 0.12);
  heartPath(g, 0, -r * 0.01, r * 0.135);
  g.fill();
  // the road that never ends, under the letters
  g.lineWidth = r * 0.045;
  g.strokeStyle = "#fff6f8";
  g.beginPath();
  for (let i = 0; i <= 80; i++) {
    const t = (i / 80) * Math.PI * 2;
    const q = 1 + Math.sin(t) ** 2;
    g.lineTo((r * 0.26 * Math.cos(t)) / q, r * 0.42 + (r * 0.3 * Math.sin(t) * Math.cos(t)) / q);
  }
  g.stroke();
  g.restore();
}

/** everything that is on the paper before anyone signs */
async function paper(f: Fonts, at: number, P: Deed) {
  const T = P.tone;
  const c = document.createElement("canvas");
  c.width = CW;
  c.height = CH;
  const g = c.getContext("2d")!;
  const tone = g.createLinearGradient(0, 0, CW * 0.4, CH);
  tone.addColorStop(0, T.paper[0]);
  tone.addColorStop(1, T.paper[1]);
  g.fillStyle = tone;
  g.fillRect(0, 0, CW, CH);
  rosette(g, CW / 2, 838, 520, T.main);
  lace(g, T.main);
  // a heart in every corner
  for (const x of [76, CW - 76])
    for (const y of [76, CH - 76]) {
      g.fillStyle = "#fffaf5";
      g.beginPath();
      g.arc(x, y, 40, 0, 7);
      g.fill();
      g.lineWidth = 2;
      g.globalAlpha = 0.55;
      g.strokeStyle = T.main;
      g.stroke();
      g.globalAlpha = 1;
      g.fillStyle = T.main;
      heartPath(g, x, y - 1, 14);
      g.fill();
    }

  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.fillStyle = T.soft;
  g.font = `700 25px ${f.ui}`;
  spaced(g, P.top.toUpperCase(), CW / 2, 186, 11);
  const red = g.createLinearGradient(0, 200, 0, 350);
  red.addColorStop(0, T.light);
  red.addColorStop(1, T.deep);
  g.fillStyle = red;
  g.font = `italic 500 186px ${f.serif}`;
  g.fillText(P.title, CW / 2, 338);
  g.strokeStyle = T.main;
  g.globalAlpha = 0.5;
  g.lineWidth = 2;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(CW / 2 + s * 34, 394);
    g.lineTo(CW / 2 + s * 190, 394);
    g.stroke();
  }
  g.globalAlpha = 1;
  g.fillStyle = T.main;
  heartPath(g, CW / 2, 393, 11);
  g.fill();

  const small = `italic 400 31px ${f.serif}`;
  g.fillStyle = T.mid;
  g.font = small;
  g.fillText(P.says, CW / 2, 452);
  g.fillStyle = T.dark;
  g.font = `600 82px ${f.serif}`;
  const both = `${P.b} & ${P.a}`;
  const wide = g.measureText(both).width;
  if (wide > 940) g.font = `600 ${(82 * 940) / wide}px ${f.serif}`;
  g.fillText(both, CW / 2, 540);
  g.fillStyle = T.mid;
  g.font = small;
  g.fillText(P.text[0], CW / 2, 596);

  const u = 72;
  const gap = 3;
  const [x0, y0] = [CW / 2 - (COLS * u) / 2, 632];
  if (P.art === "photos") {
    // all thirty photos
    const pics = await Promise.all(heartCells.map((k) => loadImage(thumb(k.id)).catch(() => null)));
    heartCells.forEach((k, i) => {
      const im = pics[i];
      const [x, y, s] = [x0 + k.x * u + gap, y0 + k.y * u + gap, u - gap * 2];
      g.save();
      g.beginPath();
      g.roundRect(x, y, s, s, 11);
      g.clip();
      g.fillStyle = "#f3c9d2";
      g.fillRect(x, y, s, s);
      if (im) {
        const [cx, cy, cw, ch] = cropFor(k.id, 1);
        g.drawImage(im, cx * im.naturalWidth, cy * im.naturalHeight, cw * im.naturalWidth, ch * im.naturalHeight, x, y, s, s);
      }
      g.restore();
    });
  } else {
    const b = { x: CW / 2 - 262, y: 622, w: 524, h: 452 };
    if (P.art === "words") wordHeart(g, b, f.ui, [T.light, T.main, T.deep, T.main, T.light], 27);
    else wordPhoto(g, P.art, b, f.ui, { row: 8.5, clip: heartIn(b), under: 0.62 });
  }
  const low = y0 + LINES * u;

  g.fillStyle = T.mid;
  g.font = small;
  g.fillText(P.text[1], CW / 2, low + 52);
  g.fillText(P.text[2], CW / 2, low + 93);
  g.fillStyle = T.soft;
  g.font = `600 22px ${f.ui}`;
  const day = new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  g.fillText(`${day}  ·  ${P.no}`, CW / 2, low + 143);

  // the two lines they sign on
  for (const [box, name, what] of [
    [LEFT, P.a, P.am],
    [RIGHT, P.b, P.bm],
  ] as const) {
    g.strokeStyle = T.dark;
    g.globalAlpha = 0.5;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(box.x, LINE);
    g.lineTo(box.x + box.w, LINE);
    g.stroke();
    g.globalAlpha = 1;
    g.fillStyle = T.dark;
    g.font = `700 25px ${f.ui}`;
    if (g.measureText(name).width > box.w) g.font = `700 ${(25 * box.w) / g.measureText(name).width}px ${f.ui}`;
    g.fillText(name, box.x + box.w / 2, LINE + 38);
    g.fillStyle = T.soft;
    g.font = `500 20px ${f.ui}`;
    g.fillText(what, box.x + box.w / 2, LINE + 66);
  }
  return c;
}

/** the certificate on a canvas of the page: `load`, change what is on it, `draw` */
export class Certificate {
  signs: Signs = {};
  /** how much of each signature is written: 1 is all of it */
  upto: Record<Who, number> = { a: 1, b: 1 };
  /** 0: no seal yet, up to 1: it has landed */
  seal = 0;
  private base: HTMLCanvasElement | null = null;
  private f: Fonts | null = null;

  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly deed: Deed = ours
  ) {
    canvas.width = CW;
    canvas.height = CH;
  }
  /** paints the paper with the day of the last signature on it */
  async load() {
    this.f = await fonts();
    this.base = await paper(this.f, dayOf(this.signs), this.deed);
    this.draw();
  }
  private put(g: G, w: Who, s: Sig, hand: string) {
    const b = w === "a" ? LEFT : RIGHT;
    if (s.typed) handName(g, this.deed[w], b.x, b.y, b.w, hand, PEN[w], this.upto[w]);
    else drawInk(g, s.ink, b.x, b.y, b.w, PEN[w], this.upto[w]);
  }
  draw() {
    const g = this.canvas.getContext("2d");
    if (!g || !this.base || !this.f) return;
    g.drawImage(this.base, 0, 0);
    const { a, b } = this.signs;
    if (a) this.put(g, "a", a, this.f.hand);
    if (b) this.put(g, "b", b, this.f.hand);
    if (this.seal > 0) stamp(g, CW / 2, 1346, 88, this.seal, this.f.serif, [this.deed.a, this.deed.b]);
  }
  blob() {
    return new Promise<Blob | null>((r) => this.canvas.toBlob(r, "image/jpeg", 0.92));
  }
}
