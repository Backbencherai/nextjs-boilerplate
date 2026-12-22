import { LANGUAGES } from "../data/languages";

/* ──────────────────────────────────────────────────────────────
   Pictures painted with "I love you" in many languages: a heart that is
   nothing but words, and a photo of two people written letter by letter.
   ────────────────────────────────────────────────────────────── */

type G = CanvasRenderingContext2D;
export type Box = { x: number; y: number; w: number; h: number };

/** letters that can be written one at a time (joined scripts can't) */
const LATIN = LANGUAGES.map((l) => l.text).filter((t) => /^[\u0020-\u024f\u1e00-\u1eff’]+$/.test(t));
const ALL = LANGUAGES.map((l) => l.text);

/** the same "random" every time, so a paper looks the same whenever it is opened */
export function dice(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function heartIn(b: Box) {
  const p = new Path2D();
  for (let i = 0; i <= 200; i++) {
    const t = (i / 200) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    p.lineTo(b.x + b.w / 2 + (x / 32) * b.w, b.y + ((11.92 - y) / 28.92) * b.h);
  }
  p.closePath();
  return p;
}

/** where a line across the shape is inside it */
function spans(g: G, p: Path2D, b: Box, y: number) {
  const out: [number, number][] = [];
  let from = -1;
  // the shape is asked in its own place, whatever the canvas is turned or scaled to
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (let x = b.x; x <= b.x + b.w + 2; x += 2) {
    const on = g.isPointInPath(p, x, y);
    if (on && from < 0) from = x;
    if (!on && from >= 0) {
      if (x - from > 10) out.push([from, x]);
      from = -1;
    }
  }
  g.restore();
  return out;
}

/** a heart made of words and nothing else */
export function wordHeart(g: G, b: Box, font: string, tones: string[], row = 25, seed = 7) {
  const r = dice(seed);
  const p = heartIn(b);
  g.save();
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  let y = b.y + 2;
  let k = Math.floor(r() * ALL.length);
  while (y < b.y + b.h) {
    const h = row * (0.72 + r() * 0.62);
    // a line has to fit at its top as well as at its bottom
    for (const [x0, x1] of spans(g, p, b, y + h * 0.55)) {
      const w = x1 - x0 - 4;
      g.font = `700 ${h * 0.86}px ${font}`;
      const gap = h * 0.3;
      const line: { t: string; w: number }[] = [];
      let len = 0;
      while (len < w && line.length < 60) {
        const t = ALL[(k += 1 + Math.floor(r() * 7)) % ALL.length];
        const tw = g.measureText(t).width;
        if (line.length && len + tw > w * 1.06) break;
        line.push({ t, w: tw });
        len += tw + gap;
      }
      len -= gap;
      const s = w / len;
      g.save();
      g.translate(x0 + 2, y + h * 0.84);
      g.scale(s, Math.min(1.12, Math.max(0.62, s)));
      let x = 0;
      for (const c of line) {
        g.fillStyle = tones[Math.floor(r() * tones.length)];
        g.fillText(c.t, x, 0);
        x += c.w + gap;
      }
      g.restore();
    }
    y += h;
  }
  g.restore();
}

/** a photo written in words: small letters, each in the colour of what is behind it */
export function wordPhoto(g: G, im: CanvasImageSource & { width: number; height: number }, b: Box, font: string, o: { row?: number; clip?: Path2D; under?: number; seed?: number; crop?: [number, number, number, number] } = {}) {
  const row = o.row ?? 11;
  const r = dice(o.seed ?? 3);
  const lines = Math.ceil(b.h / row);
  const cols = Math.ceil(b.w / (row * 0.5));
  const c = document.createElement("canvas");
  c.width = cols;
  c.height = lines;
  const q = c.getContext("2d", { willReadFrequently: true })!;
  // the part of the photo that has the shape of the box
  const [iw, ih] = [im.width, im.height];
  const [cx, cy, cw, ch] = o.crop ?? (() => {
    const k = Math.min(iw / b.w, ih / b.h);
    return [(iw - b.w * k) / 2, (ih - b.h * k) * 0.35, b.w * k, b.h * k] as const;
  })();
  q.imageSmoothingQuality = "high";
  q.drawImage(im, cx, cy, cw, ch, 0, 0, cols, lines);
  const px = q.getImageData(0, 0, cols, lines).data;
  g.save();
  if (o.clip) g.clip(o.clip);
  g.fillStyle = "#1a0a12";
  g.fillRect(b.x, b.y, b.w, b.h);
  g.globalAlpha = o.under ?? 0.5;
  g.imageSmoothingQuality = "high";
  g.drawImage(im, cx, cy, cw, ch, b.x, b.y, b.w, b.h);
  g.globalAlpha = 1;
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  g.font = `800 ${row * 1.06}px ${font}`;
  const wide = new Map<string, number>();
  let k = Math.floor(r() * LATIN.length);
  for (let i = 0; i < lines; i++) {
    let x = b.x - r() * 40;
    let text = "";
    let at = 0;
    while (x < b.x + b.w) {
      if (at >= text.length) {
        text = LATIN[(k += 1 + Math.floor(r() * 5)) % LATIN.length].toLowerCase() + " ";
        at = 0;
      }
      const l = text[at++];
      let w = wide.get(l);
      if (w === undefined) wide.set(l, (w = g.measureText(l).width));
      if (l !== " ") {
        const u = Math.max(0, Math.min(cols - 1, Math.round(((x + w / 2 - b.x) / b.w) * cols)));
        const j = (i * cols + u) * 4;
        // a little brighter than the photo, because there is dark between the letters
        const up = (v: number) => Math.min(255, Math.round(v * 1.16 + 14));
        g.fillStyle = `rgb(${up(px[j])},${up(px[j + 1])},${up(px[j + 2])})`;
        g.fillText(l, x, b.y + (i + 0.86) * row);
      }
      x += w;
    }
  }
  g.restore();
}
