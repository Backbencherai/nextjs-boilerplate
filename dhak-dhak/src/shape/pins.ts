import { TAU } from "./kit";
import { COMB, DRUM } from "./drum-size";
/** where the pins of the music box sit: which tooth they lift, and at which angle of the drum */
export const PINS: { k: number; a: number }[] = (() => { let s = 7; const next = () => ((s = (s * 16807) % 2147483647) / 2147483647); return Array.from({ length: 330 }, () => ({ k: Math.floor(next() * COMB), a: ((Math.floor(next() * DRUM.rows) + .02) / DRUM.rows) * TAU })); })();
/** the angle at which the comb touches the drum */
export const TOUCH = Math.atan2(-.30, .905 * DRUM.r);
const by: number[][] = Array.from({ length: COMB }, () => []); PINS.forEach((p) => by[p.k].push(p.a)); by.forEach((l) => l.sort((a, b) => a - b));
/** how far tooth k is bent when the drum has turned by `turn`; and how long ago (in angles) it was let go */
export function bent(k: number, turn: number) { let near = 9; for (const a of by[k]) { const d = (((turn + a - TOUCH + .05) % TAU) + TAU) % TAU; if (d < near) near = d; } return near < .05 ? { up: near / .05, free: -1 } : { up: 0, free: near - .05 }; }
