import { Vector3 } from "three";
import { air, film } from "../../app/director";
import { halves } from "../../content";
import { Look } from "../../story/look";
import { clamp, ease, mix, smooth } from "../../story/track";
import { ball, smin } from "../../world/drop";

/* One picture for two phones. The eye looks straight at the edge where they touch, and each phone draws its own half of what
   it sees. What happens depends on nothing but the time of day, so both do the same without ever talking to each other. */
export type Place = "l" | "r" | "o";
/** k: how large, x and y: where. Whoever holds the phones moves it until both halves fit */
export type Fit = { k: number; x: number; y: number };
/** one round, in seconds: they notice each other, they roll, they touch, they stay */
export const LOOP = 24, TOUCH = 7.4, SAID = [10.6, 21.2];
/** how far the eye is from the glass, in dots of the page: these are the same size on every phone. Two phones are never quite edge to edge */
const EYE = 1325, EDGE = 13, R = .15, PALE = [.86, .845, .80] as const, look = new Look(), /** its light sits high on the rim, above the faces */ SPARK = new Vector3(-.44, .80, -.62).normalize();
export const now = () => (Date.now() / 1000) % LOOP;
/** where the middle of the picture is on this screen, and how large everything is there */
export function middle(place: Place, f: Fit, W: number, H: number) {
  if (place === "o") { const k = f.k * Math.min(W / 800, H / 560); return { x: W / 2 + f.x, y: H * .47 + f.y, k }; }
  return { x: (place === "l" ? W + EDGE : -EDGE) + f.x, y: H * .47 + f.y, k: f.k };
}
export function scene(q: number, place: Place, f: Fit): Look {
  const l = look.clean(), { cssW: W, cssH: H } = air.stage, pad = film.pad!, [a, c] = film.one!, both = film.both!, at = middle(place, f, W, H), near = ease.both(clamp((q - 2.6) / (TOUCH - 2.6))), melt = clamp((q - TOUCH) / 2.2), m = melt <= 0 ? 0 : 1 - Math.exp(-melt * 3.4) * Math.cos(melt * 7) * (1 - melt), k = clamp(m, 0, 1.04), one = melt > 0;
  film.show("pad", "small", one ? "both" : "one"); air.garden.u.uBelow.value.w = 1; l.a = l.b = "pond-rise"; l.ev = .86; l.con = 1.2; l.birds = .6; l.pond = .6; l.wind = .15; l.sway = 0; l.corners = 0; l.clock = 1000 + q;
  // each one waits in the middle of its phone. They have already noticed each other
  const shy = smooth(.6, 1.4, q) * (1 - smooth(2.4, 3.4, q)), roll = (s: number) => { const w = 1 - near, x = s * mix(.985 * R, .222, w) - s * .010 * Math.sin(q * 5.2) * shy, z = s * .05 * w * Math.cos(near * 3.6); return [x, pad.height(x, z) + R * .80, z] as const; };
  if (!one) [a, c].forEach((d, j) => { const [x, y, z] = roll(j ? 1 : -1); d.u.uAt.value.set(x, y, z); d.u.uPic.value.set(1, 1, 0, 1); d.u.uShake.value.set(.012 + .030 * shy + .16 * near * (1 - near), q * (4 + 9 * shy) + j, 0, 0); pad.under(j, x, 0, z, R); });
  else {
    const e = 1 - Math.min(1, k), half = e * .98, s = 1 + .26 * Math.min(1, k); both.shape(((g, h) => (r: number, y: number) => smin(g(r, y), h(r, y), (.25 + Math.min(1, k) * 1.1) * (1 - smooth(.72, 1, k)) + .02))(ball(-half, s), ball(half, s)), 3.2); both.u.uBall.value.set(half, s, -half, s); const [x, y, r0, r1] = halves.both, lift = .085, r = r0 + r1 * Math.min(1, k), o = (half / s) * 1.06 * r, img = both.u.uPhoto.value!; both.pic(img, [x + o, y + lift * Math.min(1, k) - .045 * (1 - Math.min(1, k)), r]); both.pic(img, [x - o, y + lift * Math.min(1, k), r], true);
    both.u.uSpark.value.copy(SPARK); both.u.uAt.value.set(0, pad.height(0, 0) + R * .80, 0); both.u.uPic.value.set(1, 1, 0, 1); both.u.uShake.value.set(.10 * Math.exp(-melt * 3.2) + .006, q * 6, 0, 0); pad.under(0, half * R, 0, 0, R); pad.under(1, -half * R, 0, 0, R);
  }
  // the eye. Half of what it sees is on the other phone
  const d = mix(1.28, .985, smooth(3.2, 10, q)) + .02 * Math.sin((q / LOOP) * Math.PI * 2), el = mix(.30, .24, near), t = H / 2 / (EYE * at.k), s = l.shot; s.fov = (Math.atan(t) * 360) / Math.PI; s.near = .1; s.shiftX = (2 * at.x) / W - 1; s.shiftY = 1 - (2 * at.y) / H; s.to.set(0, .13, 0); s.at.set(0, .13 + Math.sin(el) * d, Math.cos(el) * d); l.sharp(-.08); l.soft = .8;
  // the garden behind is one picture, too
  l.turnX = (-s.shiftX * t * W * l.open) / H; l.turnY = -s.shiftY * t * l.open;
  const out = smooth(LOOP - 1.3, LOOP - .1, q), inn = 1 - smooth(.1, 1.2, q); if (out > 0 || inn > 0) l.veil(...PALE, Math.max(out, inn)); return l;
}
