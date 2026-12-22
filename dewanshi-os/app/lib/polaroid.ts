// Turns camera frames into real prints: a square photo in a polaroid frame
// with a handwritten caption, or a strip of four. Sized at 300 dpi so they
// print sharp (classic polaroid 3.5 × 4.2 in, strip 2 × 6 in).

export type FilterName = "natural" | "film" | "rosy" | "b&w" | "vintage";
type Look = { bri: number; con: number; sat: number; sepia: number; gray?: boolean; tint?: [number, number, number, number]; fade?: number; vig?: number; grain?: number; css: string };

export const LOOKS: Record<FilterName, Look> = {
  natural: { bri: 1.02, con: 1.04, sat: 1.06, sepia: 0, vig: 0.12, css: "saturate(1.06) contrast(1.04) brightness(1.02)" },
  film: { bri: 1.02, con: 1.12, sat: 1.18, sepia: 0.12, vig: 0.3, grain: 0.05, css: "contrast(1.12) saturate(1.18) sepia(0.12) brightness(1.02)" },
  rosy: { bri: 1.06, con: 1.02, sat: 1.12, sepia: 0.05, tint: [255, 170, 185, 0.12], vig: 0.15, css: "saturate(1.12) brightness(1.06) sepia(0.05) hue-rotate(-6deg)" },
  "b&w": { bri: 1.03, con: 1.2, sat: 0, sepia: 0, gray: true, vig: 0.28, grain: 0.06, css: "grayscale(1) contrast(1.2) brightness(1.03)" },
  vintage: { bri: 1.06, con: 0.94, sat: 0.85, sepia: 0.42, fade: 0.08, vig: 0.38, grain: 0.05, css: "sepia(0.42) saturate(0.85) contrast(0.94) brightness(1.06)" },
};
export const FILTERS = Object.keys(LOOKS) as FilterName[];

/** the middle of a video frame (or the faces in a photo), as a canvas, mirrored like a selfie when asked */
export function grab(src: HTMLVideoElement | HTMLImageElement, aspect: number, outW: number, mirror: boolean, at: readonly [number, number] = [0.5, 0.5]) {
  const sw = src instanceof HTMLVideoElement ? src.videoWidth : src.naturalWidth;
  const sh = src instanceof HTMLVideoElement ? src.videoHeight : src.naturalHeight;
  let cw = sw;
  let ch = sw / aspect;
  if (ch > sh) {
    ch = sh;
    cw = sh * aspect;
  }
  const c = document.createElement("canvas");
  c.width = outW;
  c.height = Math.round(outW / aspect);
  const g = c.getContext("2d")!;
  if (mirror) {
    g.translate(c.width, 0);
    g.scale(-1, 1);
  }
  const from = (f: number, all: number, part: number) => Math.min(all - part, Math.max(0, f * all - part / 2));
  g.drawImage(src, from(at[0], sw, cw), from(at[1], sh, ch), cw, ch, 0, 0, c.width, c.height);
  return c;
}

/** the look, done by hand on the pixels so it is the same in every browser */
export function develop(c: HTMLCanvasElement, name: FilterName) {
  const L = LOOKS[name];
  const g = c.getContext("2d", { willReadFrequently: true })!;
  const img = g.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  const W = c.width;
  const H = c.height;
  const diag = Math.hypot(W / 2, H / 2);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i] / 255;
    let gg = d[i + 1] / 255;
    let b = d[i + 2] / 255;
    r *= L.bri;
    gg *= L.bri;
    b *= L.bri;
    r = (r - 0.5) * L.con + 0.5;
    gg = (gg - 0.5) * L.con + 0.5;
    b = (b - 0.5) * L.con + 0.5;
    const l = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
    if (L.gray) {
      r = gg = b = l;
    } else {
      r = l + (r - l) * L.sat;
      gg = l + (gg - l) * L.sat;
      b = l + (b - l) * L.sat;
    }
    if (L.sepia) {
      const sr = 0.393 * r + 0.769 * gg + 0.189 * b;
      const sg = 0.349 * r + 0.686 * gg + 0.168 * b;
      const sb = 0.272 * r + 0.534 * gg + 0.131 * b;
      r += (sr - r) * L.sepia;
      gg += (sg - gg) * L.sepia;
      b += (sb - b) * L.sepia;
    }
    if (L.tint) {
      const [tr, tg, tb, ta] = L.tint;
      r += (tr / 255 - r) * ta;
      gg += (tg / 255 - gg) * ta;
      b += (tb / 255 - b) * ta;
    }
    if (L.fade) {
      r = L.fade + r * (1 - L.fade);
      gg = L.fade + gg * (1 - L.fade);
      b = L.fade + b * (1 - L.fade);
    }
    if (L.vig) {
      const p = i / 4;
      const x = (p % W) - W / 2;
      const y = Math.floor(p / W) - H / 2;
      const t = Math.min(1, Math.max(0, (Math.hypot(x, y) / diag - 0.45) / 0.55));
      const v = 1 - L.vig * t * t * (3 - 2 * t);
      r *= v;
      gg *= v;
      b *= v;
    }
    if (L.grain) {
      const n = (rnd() - 0.5) * L.grain;
      r += n;
      gg += n;
      b += n;
    }
    d[i] = Math.max(0, Math.min(255, r * 255));
    d[i + 1] = Math.max(0, Math.min(255, gg * 255));
    d[i + 2] = Math.max(0, Math.min(255, b * 255));
  }
  g.putImageData(img, 0, 0);
  return c;
}

const PAPER = "#fbf8f1";
const INK = "#2b2421";

function paper(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = PAPER;
  g.fillRect(0, 0, w, h);
  // a little tooth in the paper
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.fillStyle = "rgba(120, 100, 80, 0.05)";
  for (let k = 0; k < (w * h) / 900; k++) g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
}

function photoEdge(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  g.strokeStyle = "rgba(0, 0, 0, 0.10)";
  g.lineWidth = 2;
  g.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function fitText(g: CanvasRenderingContext2D, text: string, font: (px: number) => string, size: number, maxW: number) {
  let s = size;
  g.font = font(s);
  while (g.measureText(text).width > maxW && s > 18) {
    s -= 2;
    g.font = font(s);
  }
  return s;
}

const dateText = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }).toLowerCase();

/** classic polaroid: 3.5 × 4.2 in at 300 dpi. Without a date it is signed A♥D instead. */
export function polaroid(photo: HTMLCanvasElement, caption: string, hand: string, when: number | null) {
  const W = 1050;
  const H = 1260;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  paper(g, W, H);
  g.drawImage(photo, 60, 60, 930, 930);
  photoEdge(g, 60, 60, 930, 930);
  const font = (px: number) => `700 ${px}px ${hand}`;
  g.fillStyle = INK;
  g.textAlign = "center";
  g.textBaseline = "middle";
  fitText(g, caption, font, 66, 880);
  g.fillText(caption, W / 2, 1112);
  g.font = `400 28px ${hand}`;
  g.fillStyle = "#8f837a";
  g.textAlign = "right";
  g.fillText(when ? `${dateText(when)}  ♡` : "A ♡ D", W - 64, H - 46);
  return c;
}

/** photo strip: 2 × 6 in at 300 dpi, four frames */
export function strip(frames: HTMLCanvasElement[], caption: string, hand: string, when: number) {
  const W = 600;
  const H = 1800;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  paper(g, W, H);
  frames.slice(0, 4).forEach((f, k) => {
    const y = 40 + k * 414;
    g.drawImage(f, 40, y, 520, 390);
    photoEdge(g, 40, y, 520, 390);
  });
  const font = (px: number) => `700 ${px}px ${hand}`;
  g.fillStyle = INK;
  g.textAlign = "center";
  g.textBaseline = "middle";
  fitText(g, caption, font, 46, 520);
  g.fillText(caption, W / 2, 1722);
  g.font = `400 24px ${hand}`;
  g.fillStyle = "#8f837a";
  g.fillText(`${dateText(when)}  ♡`, W / 2, 1768);
  return c;
}

export const toBlob = (c: HTMLCanvasElement) => new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/jpeg", 0.9));

/** print sizes on offer */
export const SIZES = {
  polaroid: [
    { id: "mini", label: "mini", dims: "2.5 × 3 in", w: 2.5, h: 3 },
    { id: "classic", label: "classic", dims: "3.5 × 4.2 in", w: 3.5, h: 4.2 },
    { id: "big", label: "big", dims: "5 × 6 in", w: 5, h: 6 },
  ],
  strip: [
    { id: "strip", label: "strip", dims: "2 × 6 in", w: 2, h: 6 },
    { id: "double", label: "double strip", dims: "4 × 6 in", w: 4, h: 6 },
  ],
} as const;
export const findSize = (id: string) => [...SIZES.polaroid, ...SIZES.strip].find((s) => s.id === id) ?? SIZES.polaroid[1];
