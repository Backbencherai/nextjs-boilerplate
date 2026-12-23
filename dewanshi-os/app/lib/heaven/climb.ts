import { mulberry } from "../flower/words";
import { CLOUDS } from "./marks";
import type { God, Seat } from "./index";

/* ──────────────────────────────────────────────────────────────
   The way up. Behind the gate we rise through the clouds, close
   past one god after the other: Ganesha first, as always. At the
   top everybody has taken a seat around Vishnu, and we stand
   before all of them. This file only says where things are.
   ────────────────────────────────────────────────────────────── */

const T15 = Math.tan((30 * Math.PI) / 360);
const D0 = 10 / (2 * T15);

/** something in the air: which picture, where, half how tall, how light, how visible, how much haze, how close it may come; whether it is only there at the top */
export type Thing = { name: string; x: number; y: number; z: number; h: number; light: number; seen: number; haze: number; near: number; flip: boolean; sway: number; late?: boolean };
export type Way = {
  /** how low it begins */
  start: number;
  /** how close the camera is there, compared to the top */
  close: number;
  /** how far it leans over to whoever it passes (0…1) */
  lean: number;
  steps: Map<God, Seat>;
  things: Thing[];
};

/** those we pass on the way; the others are already at the top */
const ORDER: God[] = ["ganesha", "saraswati", "brahma", "kartikeya", "durga", "shiva", "lakshmi"];

export function wayUp(aspect: number, seats: Record<God, Seat>): Way {
  const steps = new Map<God, Seat>();
  const put = (g: God, x: number, y: number, z: number, h: number) => steps.set(g, { x, y, z, h });
  const wide = aspect >= 1.12;
  const tall = aspect <= 0.62;
  let start: number, close: number, lean: number;
  if (wide) {
    // two by two, left and right of us
    const k = Math.min(1.12, Math.max(0.62, (aspect * 10) / 16.9));
    const s = Math.min(1, k * 1.05);
    const h = 5.9 * s;
    const gap = 5.6;
    let y = -5 - h / 2 - 1.3;
    for (let i = ORDER.length - 2; i > 0; i -= 2) {
      put(ORDER[i], -4.0 * k, y, 0.4 - i * 0.14, h);
      put(ORDER[i + 1], 4.0 * k, y + 0.8, 0.3 - i * 0.14, h);
      y -= gap;
    }
    y -= 0.9;
    put("ganesha", 0, y, 0.6, 6.6 * s);
    [start, close, lean] = [y, 0.84, 0];
  } else {
    // one after the other, a little to the left, a little to the right
    const k = Math.min(1.25, (aspect * 10) / (tall ? 4.62 : 6.95));
    const s = Math.min(1, k * 1.02);
    const h = (tall ? 3.75 : 4.5) * s;
    const gap = (tall ? 2.75 : 2.9) * s;
    const side = (tall ? 0.72 : 1.45) * k;
    let y = -5 - h / 2 - 1.05;
    for (let i = ORDER.length - 1; i > 0; i--) {
      // whoever is higher sits a little farther back, so their clouds are behind the crown below
      put(ORDER[i], i % 2 ? -side : side, y, 0.5 - i * 0.16, h);
      y -= gap;
    }
    // he has the first moment to himself
    y -= 1.25 * s;
    put("ganesha", 0, y, 0.62, (tall ? 4.1 : 5.0) * s);
    [start, close, lean] = [y, tall ? 0.64 : 0.74, tall ? 0.42 : 0.2];
  }

  /* clouds under everybody's feet, clouds and palaces far away, and a few that pass right in front of us */
  const r = mulberry(22);
  const things: Thing[] = [];
  let c = 0;
  const add = (name: "cloud" | "mist" | "palace", x: number, y: number, z: number, h: number, o: Partial<Thing> = {}) =>
    things.push({ name: name === "cloud" ? CLOUDS[c++ % CLOUDS.length] : name, x, y, z, h, light: 1, seen: 1, haze: Math.min(0.62, Math.max(0, -z * 0.034)), near: 3, flip: r() > 0.5, sway: r() * 6.28, ...o });
  // half the width of what can be seen that far away
  const half = (z: number, k = close) => (D0 * k - z) * T15 * aspect;

  const feet = (q: Seat, i: number, k: number) => {
    const s = q.x > 0.01 ? 1 : q.x < -0.01 ? -1 : i % 2 ? 1 : -1;
    add("cloud", q.x + s * q.h * 0.24, q.y - q.h * 0.36, q.z - 0.5, q.h * 0.17 * k, { light: 0.9 });
    add("mist", q.x + s * q.h * 0.04, q.y - q.h * 0.485, q.z + 0.03, q.h * 0.088 * k, { light: 1.05 });
    add("cloud", q.x + s * q.h * 0.30, q.y - q.h * 0.55, q.z + 0.05, q.h * 0.105 * k, { light: 1.0 });
  };
  [...steps.values()].forEach((q, i) => feet(q, i, 1));

  const climb = -start;
  // far away: golden palaces on their own clouds
  for (let i = 0; i < 5; i++) {
    const z = [-15, -20, -13, -22, -16][i];
    const side = i % 2 ? 1 : -1;
    const y = start + climb * (0.02 + i * 0.235) + (wide ? 0.5 : 0);
    const h = [3.4, 3.0, 3.1, 3.2, 2.9][i];
    const x = side * half(z, i === 4 ? 1 : close) * (wide ? 0.62 : 0.66);
    add("palace", x, y, z, h, { light: 1.0, haze: 0.16 + 0.006 * -z });
    add("cloud", x + side * 1.4, y - h * 0.86, z + 0.4, h * 0.42, { light: 0.72 });
    add("mist", x - side * 1.1, y - h * 0.98, z + 0.8, h * 0.3, { light: 0.8 });
  }
  // the sea of clouds between them and us
  const n = wide ? 13 : 10;
  for (let i = 0; i < n; i++) {
    const z = -4 - 7 * r();
    const side = i % 2 ? 1 : -1;
    add("cloud", side * half(z) * (0.45 + 0.75 * r()), start - 2 + (climb + 3) * ((i + r() * 0.6) / n), z, 1.1 + 0.9 * r(), { light: 0.9 + 0.2 * r(), seen: 0.95 });
  }
  // and some we fly through
  const m = wide ? 8 : 6;
  for (let i = 0; i < m; i++) {
    const z = 4.4 + 2.4 * r();
    const side = i % 2 ? -1 : 1;
    const h = 0.52 + 0.16 * r();
    // only their edge comes into the picture: nothing may cover a face
    add("cloud", side * (half(z) * (0.74 + 0.1 * r()) + h * 1.9), start + 1.6 + climb * 0.86 * ((i + 0.3 + r() * 0.4) / m), z, h, { light: 1.1, seen: 0.85, near: 5 });
  }

  /* at the top */
  (Object.keys(seats) as God[]).forEach((g, i) => {
    const q = seats[g];
    if (g === "vishnu") {
      add("cloud", q.x - q.h * 0.34, q.y - q.h * 0.44, q.z - 0.3, q.h * 0.15, { light: 0.86, flip: false });
      add("cloud", q.x + q.h * 0.34, q.y - q.h * 0.44, q.z - 0.3, q.h * 0.15, { light: 0.86, flip: true });
      add("mist", q.x, q.y - q.h * 0.487, q.z + 0.03, q.h * 0.082, { light: 1.0 });
      return;
    }
    const s = i % 2 ? 1 : -1;
    add("cloud", q.x - s * q.h * 0.16, q.y - q.h * 0.42, q.z - 0.2, q.h * 0.145, { light: 0.8 });
    add("mist", q.x + s * q.h * 0.04, q.y - q.h * 0.485, q.z + 0.03, q.h * 0.092, { light: 0.98 });
  });
  for (const s of [-1, 1]) {
    // low in the corners, in front of everybody, and wide behind them
    add("cloud", s * half(3, 1) * 0.86, -4.7, 3, 0.58, { light: 0.78, seen: 0.95, flip: s > 0, late: true });
    add("cloud", s * half(-6, 1) * 0.72, -2.4, -6, 1.9, { light: 0.92, flip: s < 0 });
    add("cloud", s * half(-8, 1) * 0.95, 1.0, -8, 1.7, { light: 0.95, flip: s > 0 });
  }
  return { start, close, lean, steps, things: things.sort((a, b) => a.z - b.z) };
}
