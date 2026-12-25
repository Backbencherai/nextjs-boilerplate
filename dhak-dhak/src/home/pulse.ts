import { knock } from "../film/track";

/** a heart at rest */
export const RATE = 72;
/** how much a heart swells at this moment: two knocks, then a rest */
export const pulse = (t: number, bpm = RATE) => { const L = 60 / bpm, x = t % L; return knock(x) + .55 * knock(x - Math.min(.23, L * .38)); };
