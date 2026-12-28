import { random } from "../lib/random";
import { heart } from "./faces";

/* Before they fall, the tiles stand there like a woven cloth: one tile, one stitch. Patterns in the manner of a Gujarati
   patola, drawn stitch by stitch. */
export const DYE = { ivory: "#F7EEDC", red: "#C4122F", deep: "#8E0F28", yellow: "#F5A100", green: "#0C7C78", blue: "#1C2250", pink: "#E8336D", violet: "#6E3A93", rust: "#D8512A", leaf: "#157F56" };
export type Dye = keyof typeof DYE; export type Dyes = Record<Dye, string>;
/** the few things that stand alone: the field around the title, the tile of the one and of the other, what is written on them, and the tile the sun shines through */
export const WEAR = { field: "#B40F2B", a: "#0A6764", b: "#C8142F", gold: "#F2C468", sun: "#B9122E" };
export type Weave = { /** ground, second, third, and the small light parts */ c: [Dye, Dye, Dye, Dye]; kind: "diamond" | "heart" | "chevron" | "flower" | "check" | "bird"; edge?: number };
const HEART = ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"], FLOWER = ["0011100", "0110110", "1101011", "1011101", "1101011", "0110110", "0011100"], BIRD = ["0001100000", "0011110000", "0110100011", "0011100111", "0011111110", "0001111100", "0000110000", "0001001000"];
/** the colour of every stitch, as a picture with one dot each */
export function cloth(W: number, L: number, w: Weave, dyes: Dyes = DYE): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = W; c.height = L; const g = c.getContext("2d")!, [A, B, C, D] = w.c.map((x) => dyes[x]), dot = (x: number, y: number, col: string) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); }, luck = random(W * 7 + L); void luck;
  const e = w.edge ?? Math.max(6, Math.min(12, Math.round(W / 9))), cx = (W - 1) / 2, cy = (L - 1) / 2, stamp = (m: string[], x0: number, y0: number, col: string, flip = false) => m.forEach((r, j) => [...r].forEach((q, i) => { if (q === "1") dot(x0 + (flip ? r.length - 1 - i : i), y0 + j, col); }));
  for (let y = 0; y < L; y++) for (let x = 0; x < W; x++) {
    const b = Math.min(x, y, W - 1 - x, L - 1 - y); if (b < e) { const along = b === x || b === W - 1 - x ? Math.abs(y - cy) : Math.abs(x - cx), k = Math.round(along) % 8, z = b - 2, n = e - 4; dot(x, y, b === 0 ? D : b === 1 ? B : b >= e - 1 ? D : b === e - 2 ? C : Math.abs(k - 4) * (n / 4) > z ? A : B); continue; }
    const X = Math.round(Math.abs(x - cx)), Y = Math.round(Math.abs(y - cy)); let col = A;
    if (w.kind === "diamond") { const u = Math.abs((X % 24) - 12), v = Math.abs((Y % 24) - 12), r = u + v; col = r < 2 ? D : r < 4 ? C : r < 6 ? D : r < 10 ? A : r < 12 ? D : r < 15 ? B : r < 17 ? D : C; }
    if (w.kind === "chevron") { const v = (Y + Math.abs((X % 16) - 8)) % 16; col = v < 5 ? A : v < 6 ? D : v < 9 ? B : v < 10 ? D : v < 15 ? C : D; }
    if (w.kind === "check") { const u = X % 14, v = Y % 14; col = (u < 2 || v < 2) ? B : (u === 2 || v === 2 || u === 13 || v === 13) ? D : ((u - 7.5) ** 2 + (v - 7.5) ** 2 < 5 ? C : A); }
    dot(x, y, col);
  }
  if (w.kind === "heart" || w.kind === "flower" || w.kind === "bird") { const m = w.kind === "heart" ? HEART : w.kind === "flower" ? FLOWER : BIRD, mw = m[0].length, sx = mw + 5, sy = m.length + 5, nx = Math.floor((W - 2 * e - 3) / sx), ny = Math.floor((L - 2 * e - 3) / sy), ox = e + Math.round((W - 2 * e - nx * sx + 5) / 2), oy = e + Math.round((L - 2 * e - ny * sy + 5) / 2); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) stamp(m, ox + i * sx, oy + j * sy, [B, D, C][(i + j) % 3], w.kind === "bird" && i >= nx / 2); }
  return c;
}
/** the cloth with the title in it, large enough to read: what lies on the backs of the 22,000. big: dots per stitch */
export function title(W: number, L: number, base: HTMLCanvasElement, big: number, lines: string[], small = "", field = WEAR.field): HTMLCanvasElement {
  const c = document.createElement("canvas"), w = (c.width = Math.round(W * big)), h = (c.height = Math.round(L * big)), g = c.getContext("2d")!; g.imageSmoothingEnabled = false; g.drawImage(base, 0, 0, w, h); const e = Math.max(6, Math.min(12, Math.round(W / 9))) * big, m = e + big * 2;
  g.fillStyle = field; g.fillRect(e, e, w - 2 * e, h - 2 * e); const G = g.createLinearGradient(0, 0, w, h); G.addColorStop(0, "#F7D58A"); G.addColorStop(.5, "#D9A441"); G.addColorStop(1, "#F9E2A6"); g.strokeStyle = G; g.lineWidth = big * .7; g.strokeRect(m, m, w - 2 * m, h - 2 * m); g.lineWidth = big * .25; g.strokeRect(m + big * 1.4, m + big * 1.4, w - 2 * m - big * 2.8, h - 2 * m - big * 2.8);
  const W2 = w - 2 * m - big * 7, tall = h > w, room = (h - 2 * m) * (tall ? .68 : .74), cy = h * (tall ? .47 : .465); g.textAlign = "center"; g.textBaseline = "alphabetic"; let px = room / lines.length / .92; g.font = `${px}px Rozha, serif`; const wide = Math.max(...lines.map((l) => g.measureText(l).width)); if (wide > W2) px *= W2 / wide; g.font = `${px}px Rozha, serif`;
  const all = lines.map((l) => g.measureText(l)), H = px * 1.02, top = cy - (H * (lines.length - 1)) / 2; lines.forEach((l, i) => { const q = all[i], y = top + i * H + (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2; g.fillStyle = "rgba(60,0,16,.45)"; g.fillText(l, w / 2 + big * .35, y + big * .5); g.fillStyle = "#FFF6E2"; g.fillText(l, w / 2, y); });
  if (small) { const s = Math.min(W2 * .13, h * .06); g.font = `${s}px Rozha, serif`; g.fillStyle = "#F3C76A"; const y = tall ? cy + (H * lines.length) / 2 + s * 1.35 : h - m - big * 4; g.fillText(small, w / 2, y); if (tall) { g.fillStyle = "#F3C76A"; heart(g, w / 2, m + big * 9, big * 3.4); g.fill(); heart(g, w / 2, h - m - big * 9, big * 3.4); g.fill(); } }
  return c;
}
