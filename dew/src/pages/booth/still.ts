import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace } from "three";
import { air, film, flat, glass, stage } from "../../app/director";
import { decode } from "../../engine/assets";
import { random } from "../../lib/random";
import type { Box } from "../../story/look";
import { Pane } from "../../world/pane";
import { HAND, head, paper, type G } from "../draw";

/* Pictures to keep, taken by the same camera that filmed everything else: a photo inside the drop at the tip of the leaf, and
   a photo behind a misted window that somebody has just wiped. */
export type Pic = ImageBitmap | HTMLImageElement | HTMLCanvasElement;
/** is there anything that can film? */
export const films = () => !flat.value && !!stage && !!film && film.far >= 3;
/** so many dots at once are enough for any phone. The rest is made larger afterwards */
const MOST = 4.4e6, small = (w: number, h: number) => { const k = Math.min(1, Math.sqrt(MOST / (w * h))); return [Math.round(w * k), Math.round(h * k)] as const; };
export function texture(c: HTMLCanvasElement) { const t = new CanvasTexture(c); t.colorSpace = NoColorSpace; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.premultiplyAlpha = false; t.userData = { width: c.width, height: c.height }; return t; }
/** what stood on the page before stands there again */
const back = () => glass().paint(air.time);
/** one picture after the other: they all need the same camera */
let line: Promise<unknown> = Promise.resolve(); const next = <T,>(f: () => Promise<T>): Promise<T> => { const p = line.then(f, f); line = p.catch(() => {}); return p; };

/** round: the middle of both faces (parts of width and height) and how far they reach (parts of the width). box: where the drop may be */
export const inDrop = (im: Pic, round: [number, number, number], w: number, h: number, box: Box) => next(async () => {
  await air.garden.hour("leaf-rise"); const [a, b] = small(w, h), k = Math.min(1, 1300 / im.width), [c, g] = paper(im.width * k, im.height * k); g.drawImage(im, 0, 0, c.width, c.height); const t = texture(c), { uPhoto, uCrop } = film.big.u, was = uPhoto.value, crop = uCrop.value.clone(); let n = 0;
  const p = await stage.still(() => { if (n++) { uPhoto.value = was; uCrop.value.copy(crop); back(); return; } film.big.pic(t, round); air.draw(film.card(box)); }, a, b, "image/jpeg", .96); t.dispose(); if (!p) throw new Error("no picture"); return decode(p);
});

let own: Pane | null = null;
/** hole: what somebody has wiped clear, in thousandths of the width. words: what a finger has written, and where */
export const misted = (draw: (g: G, w: number, h: number) => void, w: number, h: number, hole: { x: number; y: number; w: number; h: number }, words: { text: string; x: number; y: number; w: number; h: number; top: number; sub?: string } | null, tone: [number, number, number] = [.66, .70, .655]) => next(async () => {
  const [a, b] = small(w, h), W = 500, H = (500 * h) / w, K = .5, [c, g] = paper(Math.min(1500, a), (Math.min(1500, a) * h) / w); draw(g, c.width, c.height);
  // behind the words it is dusk, so that they can be read
  if (words) { const y0 = ((words.y - words.h / 2) / 1000) * c.width, f = g.createLinearGradient(0, y0 - c.width * .05, 0, y0 + c.width * .02); f.addColorStop(0, "rgba(9,32,22,0)"); f.addColorStop(1, "rgba(9,32,22,.80)"); g.fillStyle = f; g.fillRect(0, 0, c.width, c.height); }
  const p = (own ??= new Pane(stage)), t = texture(c), r = random(11); p.size(W, H, Math.min(2.4, Math.max(1.4, a / 700))); p.plain("#8b938c"); p.print(t, { x: -8, y: -8, w: W + 16, h: H + 16 }, 0); p.u.uTone.value.set(...tone); p.u.uThrough.value = .25; p.part([-8 / W, -8 / H, (W + 16) / W, (H + 16) / H]);
  // a hand goes round once, and then from left to right and back
  const X = hole.x * K, Y = hole.y * K, R = Math.max(13, Math.min(30, hole.h * K * .11)), A = hole.w * K - R, B = hole.h * K - R, f1 = r() * 6, f2 = r() * 6, at = (a: number): [number, number] => { const q = 1 + .018 * Math.sin(a * 2 + f1) + .014 * Math.sin(a * 3 + f2), c1 = Math.cos(a), s1 = Math.sin(a), n = .74; return [X + Math.sign(c1) * Math.abs(c1) ** n * A * q, Y + Math.sign(s1) * Math.abs(s1) ** n * B * q]; };
  for (let i = 0; i < 90; i++) { const u = at((i / 90) * 6.2832 - 1.9), v = at(((i + 1) / 90) * 6.2832 - 1.9); p.rub(...u, ...v, R); } for (let y = -B; y <= B; y += R * .9) { const e = A * Math.max(0, 1 - Math.abs(y / B) ** 2.7) ** (1 / 2.7); if (e > 2) p.rub(X - e, Y + y, X + e, Y + y, R * 1.2); }
  if (words) { await document.fonts.load(`400 60px Line`, words.text).catch(() => {}); const q = head(g, words.text, words.w * K, words.h * K, words.top * K, `400 #px ${HAND}`, 1.02), y0 = words.y * K - ((q.l.length - 1) * q.lh) / 2 + q.s * .30; q.l.forEach((l, i) => { g.font = q.f; const lw = g.measureText(l).width; p.words(l, HAND, q.s, words.x * K - lw / 2, y0 + i * q.lh); }); for (const [x, y] of p.low((words.x - words.w / 2) * K, (words.x + words.w / 2) * K, y0 - q.s, y0 + (q.l.length - 1) * q.lh + q.s * .4, 5)) if (r() < .6) { const z = 6 + r() * 22; p.rub(x, y, x, y + z, 1.7, .62); p.run(x, y + z, 2.4, 9); } }
  for (const s of [-.55, .1, .62]) { const x = X + s * A, y = Y + B * (1 - Math.abs(s) ** 2.7) ** (1 / 2.7) + R * .7, room = words ? Math.max(0, (words.y - words.h * .40) * K - y - 12) : 60, z = Math.min(room, 12 + r() * 30); if (z < 6) continue; p.rub(x, y, x + 1, y + z, 2.2, .62); p.run(x + 1, y + z, 3 + r(), 9); }
  const o = await p.still({ x: 0, y: 0, w: W, h: H }, a, b, 0, "image/jpeg", back); t.dispose(); if (!o) throw new Error("no picture"); return decode(o);
});
