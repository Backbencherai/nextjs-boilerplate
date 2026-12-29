/* The hour of the day, the light that belongs to it, and tonight's real moon. */
export type When = "night" | "dawn" | "rise" | "day" | "gold" | "lights";
export const WHENS: [When, string][] = [["dawn", "First light"], ["rise", "Morning"], ["day", "Noon"], ["gold", "Golden hour"], ["lights", "Evening"], ["night", "Night"]];
export const clock = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
export const whenIs = (h = clock()): When => (h < 4.7 || h >= 21.7 ? "night" : h < 6.4 ? "dawn" : h < 10.2 ? "rise" : h < 16.2 ? "day" : h < 18.8 ? "gold" : "lights");
/** how far the moon is on its way: 0 new, .5 full. Counted from a new moon that is written down (6 January 2000, 18:14 UTC) */
export const moonAge = (d = new Date()) => { const q = ((d.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588853) % 1; return q < 0 ? q + 1 : q; };
/** how much of it is lit, 0 to 1 */
export const moonLit = (a = moonAge()) => (1 - Math.cos(a * Math.PI * 2)) / 2;
export function moonSays(a = moonAge()) { const l = moonLit(a), more = a < .5; return l < .025 ? "No moon tonight. She's getting dressed." : l > .975 ? "Full moon tonight. Go to the window." : l < .30 ? (more ? "A thin new moon tonight." : "The last thin moon before the dark.") : l < .70 ? (more ? "Half a moon tonight, and growing." : "Half a moon tonight, and getting sleepy.") : more ? "Tonight's moon is almost full." : "The moon was just full, and still shows off."; }
/** the lit part of it as a path in a circle of the radius 1 (north is up) */
export function moonPath(a = moonAge()) { const k = Math.cos(a * Math.PI * 2), right = a < .5, x = Math.abs(k).toFixed(3); return `M0 -1A1 1 0 0 ${right ? 1 : 0} 0 1A${x} 1 0 0 ${(right ? k > 0 : k < 0) ? 0 : 1} 0 -1Z`; }
/** the light in the hall: from the sky, from the sun or the moon, how low that stands, how white, how much of it is the moon, how blue
    the sky, how brightly the small lamps burn, how much her flame gives, how bright the picture is taken, how strong the photo is, the
    air in the beams, what the mirrors see, what the room keeps, what a lamp gives to the wall, how strong the colours are, and the sky above the courtyard, which all the mirrors look at */
export type Light = { sky: number; sun: number; low: number; white: number; moonlit: number; blue: number; lamps: number; flame: number; ev: number; pic: number; air: number; seen: number; room: number; glow: number; sat: number; r: number; g: number; b: number };
export function lightOf(w: When, h = clock()): Light {
  const base = { white: 0, moonlit: 0, blue: 0, air: 1, seen: 5, room: .19, glow: .060, sat: 1.10, r: .012, g: .020, b: .050 };
  if (w === "night") return { ...base, sky: .020, sun: .05 + .13 * moonLit(), low: .46, moonlit: 1, blue: 1, lamps: 1, flame: .84, ev: 1.52, pic: .84, air: .7 };
  if (w === "dawn") return { ...base, sky: .110, sun: .05, low: .10, blue: .62, lamps: .9, flame: .66, ev: 1.46, pic: .90, seen: 4, r: .16, g: .13, b: .19 };
  if (w === "rise") return { ...base, sky: .120, sun: .62, low: .12 + .10 * Math.max(0, Math.min(3.8, h - 6.4)), white: .04, lamps: .5, flame: .30, ev: 1.42, pic: 1, seen: 2, glow: .04, sat: 1.16, r: .62, g: .47, b: .33 };
  if (w === "day") return { ...base, sky: .190, sun: .52, low: .62, white: .55, lamps: .4, flame: .22, ev: 1.34, pic: 1, seen: 1.6, glow: .034, sat: 1.14, r: .72, g: .78, b: .84 };
  if (w === "gold") return { ...base, sky: .085, sun: .62, low: .20, white: -.32, lamps: .6, flame: .36, ev: 1.42, pic: 1, seen: 2.5, glow: .045, sat: 1.20, r: .70, g: .38, b: .16 };
  return { ...base, sky: .030, sun: 0, low: .3, blue: .85, lamps: 1, flame: .88, ev: 1.52, pic: .88, r: .040, g: .048, b: .105 };
}
