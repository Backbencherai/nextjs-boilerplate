import { knock } from "../film/track";

/** a heart at rest */
export const RATE = 72;
/** x seconds after the first knock of a heart that needs L seconds for one round: two knocks, then a rest */
export const swell = (x: number, L: number) => knock(x) + .55 * knock(x - Math.min(.23, L * .38));
/** how much a heart swells at this moment */
export const pulse = (t: number, bpm = RATE) => { const L = 60 / bpm; return swell(t % L, L); };
const bump = (x: number, at: number, w: number) => Math.exp(-(((x - at) / w) ** 2));
/** the line that a doctor's machine draws, x from 0 to 1 is one round */
export const trace = (x: number) => .12 * bump(x, .10, .030) - .12 * bump(x, .195, .011) + bump(x, .225, .013) - .26 * bump(x, .255, .013) + .22 * bump(x, .46, .050);
