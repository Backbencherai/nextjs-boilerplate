import type { Dot } from "./dew";

/* A word as a string of drops, in any script: it is drawn large, worn down to a line as thin as a hair (Zhang and Suen), and the
   drops are threaded onto that line, all the same distance apart. */
export function thin(a: Uint8Array, w: number, h: number) {
  for (let more = true; more; ) { more = false; for (const pass of [0, 1]) { const off: number[] = []; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!a[i]) continue; const p = [a[i - w], a[i - w + 1], a[i + 1], a[i + w + 1], a[i + w], a[i + w - 1], a[i - 1], a[i - w - 1]], n = p.reduce((s, v) => s + v, 0); if (n < 2 || n > 6) continue; let turns = 0; for (let k = 0; k < 8; k++) if (!p[k] && p[(k + 1) % 8]) turns++; if (turns !== 1) continue; if (pass ? p[0] * p[2] * p[6] || p[0] * p[4] * p[6] : p[0] * p[2] * p[4] || p[2] * p[4] * p[6]) continue; off.push(i); } if (off.length) { more = true; for (const i of off) a[i] = 0; } } }
  return a;
}
/** wide, high: the space it may fill (parts of a leaf); at: its middle; gap: from drop to drop, in parts of the height of a letter */
export function threaded(text: string, font: [string, string], wide: number, high: number, at: [number, number], gap = .06): Dot[] {
  const S = 110, c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!; g.font = `${font[0]} ${S}px ${font[1]}`; const m = g.measureText(text), pad = 20, up = Math.ceil(m.actualBoundingBoxAscent) + pad, W = Math.min(2400, Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight) + pad * 2), H = up + Math.ceil(m.actualBoundingBoxDescent) + pad; c.width = W; c.height = H; g.font = `${font[0]} ${S}px ${font[1]}`; g.fillStyle = "#000"; g.fillText(text, pad + m.actualBoundingBoxLeft, up);
  const px = g.getImageData(0, 0, W, H).data, a = new Uint8Array(W * H); for (let i = 0; i < a.length; i++) a[i] = px[i * 4 + 3] > 110 ? 1 : 0; thin(a, W, H); const k = Math.min(wide / (W - pad * 2), high / (H - pad * 2)), step = gap * S, out: Dot[] = [], seen = new Uint8Array(W * H), put: [number, number][] = [];
  const near = (x: number, y: number, d: number) => put.some(([u, v]) => (u - x) ** 2 + (v - y) ** 2 < d * d);
  // along every line, starting at its ends; what is left over are rings
  const ends: number[] = [], all: number[] = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!a[i]) continue; all.push(i); let n = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (u || v) n += a[i + v * W + u]; if (n === 1) ends.push(i); }
  const by = (p: number, q: number) => (p % W) - (q % W); for (const s of [...ends.sort(by), ...all.sort(by)]) { if (seen[s]) continue; const stack: [number, number][] = [[s, step]]; while (stack.length) { const [i, since] = stack.pop()!; if (seen[i]) continue; seen[i] = 1; const x = i % W, y = (i / W) | 0; let d = since; if (d >= step && !near(x, y, step * .86)) { put.push([x, y]); d = 0; } for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const j = i + v * W + u; if ((u || v) && a[j] && !seen[j]) stack.push([j, d + Math.hypot(u, v)]); } } }
  const n = W - pad * 2; for (const [x, y] of put) { const q = (x - pad) / n; out.push({ x: at[0] + (q - .5) * n * k, y: at[1] + (y - H / 2) * k, r: step * k * (.43 + .05 * Math.sin(x * 12.9 + y * 7.1)), t: q }); } return out;
}
