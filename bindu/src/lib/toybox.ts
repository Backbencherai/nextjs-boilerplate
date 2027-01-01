import { bar, clock } from "../app/sound";

/* A little tune of our own, on wooden bars, for the moments when the real song cannot play. Eight bars, and then once more,
   a bit different every time. */
const BPM = 100, STEP = 60 / BPM / 2, CHORDS = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 59, 62], [45, 52, 57, 64]];
/** [eighth, key, how long it is the last one] in eight bars of eight */
const TUNE: [number, number][] = [[0, 78], [3, 76], [4, 74], [8, 74], [10, 71], [12, 74], [14, 78], [16, 79], [19, 78], [20, 74], [24, 76], [26, 78], [28, 76], [32, 78], [35, 81], [36, 78], [40, 76], [42, 74], [44, 71], [48, 71], [50, 74], [52, 76], [54, 78], [56, 76], [59, 74], [60, 74]];
let timer = 0, next = 0, step = 0;
export const toybox = {
  start() { if (timer) return; step = 0; next = 0; timer = window.setInterval(() => { const now = clock(); if (now === null) return; if (!next || next < now - .5) next = now + .08; while (next < now + .5) { const i = step % 64, b = Math.floor(i / 8) % 4, c = CHORDS[b], e = i % 8, soft = toybox.loud, sway = Math.sin(step * .37) * .004; if (e === 0) bar(next, c[0], .34 * soft, -.2, .5); if (e === 4) bar(next, c[1], .24 * soft, -.2, .5); if (e % 2 === 1) bar(next + sway, c[1 + ((e >> 1) % 3)] + 12, .12 * soft, .35, .6); for (const [n, m] of TUNE) if (n === i) bar(next + sway, m, .28 * soft, .1, .7); next += STEP; step++; } }, 120); },
  stop() { clearInterval(timer); timer = 0; },
  /** 0 to 1 */
  loud: 1,
};
