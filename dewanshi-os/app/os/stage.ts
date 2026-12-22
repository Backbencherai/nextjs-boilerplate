import type { Flower } from "../lib/flower";
import { lettering, page } from "../lib/flower/shapes";
import type { Mode } from "./store";

/* Where the flower sits on the glass, and the things its words build around it */

type Cam = Flower["cam"];
type S = Flower["s"];
export type Pose = { cam: Partial<Cam>; s: Partial<S> };

const mix = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, Math.max(0, k));

const T15 = Math.tan((30 * Math.PI) / 360);
// how big the open flower is, in its own units, and where its middle is
const HEAD = { w: 3.05, h: 2.45, y: -0.05 };

/** on a phone or a tablet held sideways the bloom stands beside the clock, not under it (Lock.tsx asks the same) */
const beside = (w: number, h: number) => w / h >= 1.2;

/** where the open flower rests on the lock screen: how big it is, how far down its middle and how far across.
    Upright it fills the free space between the clock and the messages, and the stem ends before the heart
    she holds; sideways and on a computer it fills the right side. Nothing ever sits on top of it. */
function rest(mode: Mode, w: number, h: number) {
  if (mode === "phone" && !beside(w, h)) {
    const top = 246;
    const bottom = h - (h > 780 ? 352 : 280);
    const band = Math.max(150, bottom - top);
    return { p: Math.min((Math.min(w, 620) * 0.94) / HEAD.w, (band * 1.02) / HEAD.h), mid: top + band / 2, x: w / 2, yaw: 0.12, pitch: 0.16, foot: 392 / h - 1 };
  }
  if (mode === "phone" && h < 540) return { p: Math.min((h * 0.74) / HEAD.h, (w * 0.4) / HEAD.w), mid: h * 0.52, x: w * 0.735, yaw: 0.14, pitch: 0.17, foot: -3 };
  return { p: Math.min((h * 0.66) / HEAD.h, (w * 0.46) / HEAD.w), mid: h * 0.43, x: w * 0.715, yaw: 0.16, pitch: 0.17, foot: -3 };
}

export function restPose(mode: Mode, w: number, h: number): Pose {
  const { p, mid, x, yaw, pitch, foot } = rest(mode, w, h);
  return { cam: { yaw, pitch, dist: h / p / (2 * T15), x: 0, y: (mid - h / 2) / p + HEAD.y, z: 0, fov: 30 }, s: { shiftX: (2 * x) / w - 1, shiftY: 0, foot } };
}

/** on the desktop of a computer it stands between the files and the widgets */
export function deskPose(w: number, h: number): Pose {
  const lo = 124;
  const hi = w >= 1100 && h >= 620 ? w - 380 : w - 16;
  const p = Math.min((h * 0.6) / HEAD.h, ((hi - lo) * 0.9) / HEAD.w);
  const mid = 30 + (h - 122) * 0.43;
  return { cam: { yaw: 0.16, pitch: 0.17, dist: h / p / (2 * T15), x: 0, y: (mid - h / 2) / p + HEAD.y, z: 0, fov: 30 }, s: { shiftX: (lo + hi) / w - 1, shiftY: 0, foot: -3 } };
}

/** the still picture was taken on a 412 × 892 phone: this puts its flower where the live one would rest */
export function stillBox(w: number, h: number) {
  const [W, H] = [412, 892];
  const [own, here] = [rest("phone", W, H), rest("phone", w, h)];
  const k = here.p / own.p;
  return { width: W * k, height: H * k, left: here.x - (W * k) / 2, top: here.mid - own.mid * k };
}

/** how the film sees it: a little further back, always in the middle */
export function filmPose(w: number, h: number): Pose {
  const a = w / h;
  const k = (a - 0.46) / 1.1;
  return { cam: { yaw: 0, pitch: 0.1, dist: mix(15.2, 10.6, k), x: 0, y: mix(-0.85, -1.35, k), z: 0, fov: 30 }, s: { shiftX: 0, shiftY: 0 } };
}

/** the bud on its stem has to fit between two texts (0 is the top of the screen, 1 the bottom):
    on a short screen the camera takes a step back until it does */
export function between(p: Pose, top: number, low: number): Pose {
  const [tip, foot] = [1.12, -3.94];
  const see = (tip - foot) / Math.max(0.3, low - top);
  const dist = see / (2 * T15);
  if (dist <= (p.cam.dist ?? 0)) return p;
  return { cam: { ...p.cam, dist, y: (tip + foot) / 2 + ((top + low) / 2 - 0.5) * see }, s: p.s };
}

export const PALETTE: Partial<S> = { open: 1, grow: 1, tilt: 0.62, back: 1, dim: 0.76, air: 0.5, glow: 1, warm: 1, sun: 1, halo: 0.42, vignette: 0.42, split: 0, flash: 0, page: 0, focus: 0, morph: 0, swirl: 1, foot: -3 };

/** the page their photo is printed on, sized so it always has air around it */
export function photoPage(f: Flower, id: string, ratio: number, w: number, h: number) {
  const dist = 9;
  const seeH = 2 * dist * T15;
  const seeW = (seeH * w) / h;
  const ph = Math.min(seeH * 0.68, (seeW * 0.88) / ratio);
  const pw = ph * ratio;
  const name = `page-${id}-${Math.round(pw * 100)}`;
  f.shape(name, () => page(pw, ph, f.words.a, f.aspects));
  // a little above the middle, so the line under it has its own space
  return { name, w: pw, h: ph, y: seeH * 0.055, dist, bottom: 0.5 - (seeH * 0.055 - ph / 2) / seeH };
}

/** both names with a heart between them, for the 22,000 app (and, under its own name, for made sites) */
export function namesShape(f: Flower, a: string, b: string, serif: string, name = "names") {
  f.shape(name, () =>
    lettering(
      (g, w, h) => {
        g.fillStyle = "#fff";
        g.textAlign = "center";
        g.textBaseline = "alphabetic";
        // each name as wide as the page allows, so both read well on a phone
        const line = (t: string, y: number, most: number) => {
          g.font = `700 200px ${serif}`;
          const size = Math.min(most, (200 * w * 0.98) / g.measureText(t).width);
          g.font = `700 ${size}px ${serif}`;
          g.fillText(t, w / 2, y);
        };
        line(a, h * 0.3, h * 0.36);
        line(b, h * 0.95, h * 0.36);
        const k = h * 0.115;
        const [x, y] = [w / 2, h * 0.5];
        g.beginPath();
        g.moveTo(x, y + k * 0.95);
        g.bezierCurveTo(x - k * 2, y - k * 0.2, x - k * 1.05, y - k * 1.35, x, y - k * 0.42);
        g.bezierCurveTo(x + k * 1.05, y - k * 1.35, x + k * 2, y - k * 0.2, x, y + k * 0.95);
        g.fill();
      },
      1200,
      1150,
      3,
      f.words.a,
      f.aspects,
      undefined,
      0.05
    )
  );
}

/** some of the words leave the flower to write the clock, exactly where the real one is */
export function clockShape(f: Flower, el: HTMLElement) {
  const r = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  const W = Math.round(f.w);
  const H = Math.round(f.h);
  const text = el.textContent ?? "";
  f.forget("clock");
  f.shape("clock", () =>
    lettering(
      (g) => {
        g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        g.textAlign = cs.textAlign === "left" || cs.textAlign === "start" ? "left" : "center";
        g.textBaseline = "middle";
        if ("letterSpacing" in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
        g.fillText(text, g.textAlign === "left" ? r.left : r.left + r.width / 2, r.top + r.height * 0.52);
      },
      W,
      H,
      W,
      f.words.a,
      f.aspects,
      2600,
      0
    )
  );
}

/** every word flies off to become the home screen: icons, widgets, dock */
export function homeShape(f: Flower, rects: { x: number; y: number; w: number; h: number; r: number }[]) {
  const W = Math.round(f.w);
  const H = Math.round(f.h);
  f.forget("home");
  f.shape("home", () =>
    lettering(
      (g) => {
        g.fillStyle = "#fff";
        for (const q of rects) {
          g.beginPath();
          g.roundRect(q.x, q.y, q.w, q.h, q.r);
          g.fill();
        }
      },
      W,
      H,
      W,
      f.words.a,
      f.aspects,
      undefined,
      0
    )
  );
}

/** when each word (and each language) is written, so the counters tell the truth */
export function tally(f: Flower) {
  const b = f.words.b;
  const a = f.words.a;
  const n = b.length / 4;
  const births = new Float32Array(n);
  const first = new Float32Array(200).fill(9);
  for (let i = 0; i < n; i++) {
    births[i] = b[i * 4 + 1];
    const p = a[i * 4];
    if (births[i] < first[p]) first[p] = births[i];
  }
  births.sort();
  const langs = Array.from(first)
    .map((t, p) => ({ t, p }))
    .filter((l) => l.t < 9)
    .sort((x, y) => x.t - y.t);
  // a word counts once it has landed
  const LAND = 0.055;
  return {
    langs,
    words(build: number) {
      let lo = 0;
      let hi = n;
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        if (births[m] <= build - LAND) lo = m + 1;
        else hi = m;
      }
      return lo;
    },
    languages(build: number) {
      let k = 0;
      while (k < langs.length && langs[k].t <= build - LAND) k++;
      return k;
    },
  };
}
