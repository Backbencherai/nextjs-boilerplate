import { eye, film, flat, frames, repaint, stage } from "../../app/director";
import { us } from "../../content";
import { decode, file } from "../../engine/assets";
import { crop, known, photo, ratio, round as circle } from "../../photos";
import { fit, Look } from "../../story/look";
import { sheet } from "../../world/frame";
import { arch, border, bright, canvas, flame, gold, HAND, head, INK, mirror, paper, put, ready, round, SHOW, sign, TEXT, WINE, type G } from "../draw";
import { seen } from "./card";
import { shots, type Item } from "./keep";

/* Everything one can order is drawn here, big enough to be printed. */
export const LOOKS = { poster: ["Mirror hall", "A thousand mirrors", "Kaleidoscope", "Big photo"], postcard: ["With a stamp", "Mirror writing"], polaroid: ["White", "Old silver", "A thousand mirrors"] } as const;
/** a photo that was taken with the phone on its side */
export const lying = (id: string) => (known(id) ? ratio(id) > 1.1 : id[0] === "w");
/** can this be made here, from this photo? */
export const can = (what: Item["what"], look: number, id: string) => { const words = known(id) && !!photo(id).said, films = !flat.value && !!frames && !words; if (what === "poster") return look === 3 || (films && (look !== 2 || !known(id) || !!photo(id).round)); return what === "postcard" || look === 0 || (look === 1 ? !words : films); };
/** everything lies or stands like the photo on it, so that nobody is cut in half */
export const shapeOf = (it: Pick<Item, "what" | "photo">) => { const l = lying(it.photo); return it.what === "poster" ? (l ? 1.414 : .7072) : it.what === "postcard" ? (l ? 1.41 : .709) : l ? 1.216 : .822; };
export const SIZES = { poster: [["A4", "21 x 29.7 cm"], ["A3", "30 x 42 cm"], ["A2", "42 x 59 cm"]], postcard: [["A6", "14.8 x 10.5 cm"]], polaroid: [["Classic", "8.8 x 10.7 cm"], ["Big", "12 x 14.6 cm"]] } as const;
const two = () => `${us.her} and ${us.from}`;
/** what it is called when nobody wrote anything */
export const titleOf = (it: Pick<Item, "photo" | "text">) => it.text.trim() || (known(it.photo) ? photo(it.photo).note : "") || two();

type Pic = ImageBitmap | HTMLImageElement; type Got = { im: Pic; own: boolean };
/** one of our photos, or one that was taken in the mirror (id.0, id.1 and id.2 when there are three). raw: before the mirror did anything to it */
async function picture(id: string, raw: boolean): Promise<Got> { if (known(id)) return { im: await decode(await file(`/photos/${id}.webp`)), own: false }; const [sid, k = "0"] = id.split("."), s = (await shots()).find((q) => q.id === sid), n = parseInt(k, 10) || 0, b = (raw ? s?.raw?.[n] : null) ?? s?.pics[n]; if (!b) throw new Error("this picture is not on this phone"); return { im: await decode(b), own: true }; }

/** one picture after the other: they all need the same camera */
let line: Promise<unknown> = Promise.resolve(); const next = <T,>(f: () => Promise<T>): Promise<T> => { const p = line.then(f, f); line = p.catch(() => {}); return p; };
/** so many dots at once are enough for any phone. The rest is made larger afterwards */
const MOST = 3.4e6;
type Where = { arch: [number, number, number, number]; spot: [number, number]; side: number } | { ratio: number; free: [number, number, number, number] };
/** either the photo hangs in the arch of the mirror hall, and behind it hangs the next one, and the next one. Or it hangs on its chain, in the carved frame. c: the photo; everything else in parts of the paper */
const filmed = (c: HTMLCanvasElement, w: number, h: number, how: Where) => next(async () => {
  const E = film.endless, F = frames, H = film.hall.hall, L = H.lamps.on, was = [...L], old = [E.gone, E.fit], hung = { ratio: F.ratio, photo: F.photo, back: F.back, box: F.box, last: F.last, a: F.a, goal: F.goal, v: F.v, held: F.held, close: F.close, lift: F.lift, clear: F.clear, passed: F.passed }, turn = H.mirror.u.uTurn.value.z, C = eye.carry, keep = [C.x, C.y, C.size, C.lean, C.bow, C.tall], k = Math.min(1, Math.sqrt(MOST / (w * h))), a = Math.round(w * k), b = Math.round(h * k), t = sheet(c), l = new Look().clean(); let n = 0;
  const p = await stage.still(() => {
    if (n++) { E.only(null); [E.gone, E.fit] = old; F.end(); Object.assign(F, hung); H.mirror.u.uTurn.value.z = turn; was.forEach((v, i) => { L[i] = v; }); [C.x, C.y, C.size, C.lean, C.bow, C.tall] = keep; repaint(); return; }
    if ("arch" in how) { E.only(t); H.come(99); H.mirror.u.uTurn.value.z = 9; L.fill(1); l.act = E; l.shot.fov = 60; const d = fit(l, a / b, .665, .905, how.arch, true); E.fit = d; E.gone = 1.5; const z = E.place(), y = 1.36; l.eye(how.side, y, z).on(how.side * .4, y, z - 3); l.focus = d; l.soft = .22; l.near(.05); l.deep = d * .46; l.light = .74; [l.restX, l.restY] = how.spot; l.ev = 1.22; l.con = 1.12; l.glow = .05; l.corners = .24; l.hall = 1; }
    else { const [top, low, left, right] = how.free; Object.assign(F, { ratio: () => how.ratio, photo: () => t, back: () => null, box: [top * b, low * b, left * a, right * a], last: 0, a: 0, goal: 0, v: 0, held: true, close: 0, lift: 0, clear: 1, passed: null }); F.look(l, 0, 0); l.ev = 1.62; l.corners = .24; }
    l.sway = 0; C.x = (l.restX * .5 + .5) * a; C.y = (.5 - l.restY * .5) * b; C.size = b * .092; C.lean = C.bow = 0; C.tall = 1; eye.draw(l, 0);
  }, a, b, "image/jpeg", .96); t.dispose(); if (!p) throw new Error("no picture"); return decode(p);
});

/** red lacquer, as on the frames of the hall */
function lacquer(g: G, W: number, H: number) { const f = g.createRadialGradient(W * .5, H * .4, 60, W * .5, H * .5, Math.hypot(W, H) * .62); f.addColorStop(0, "#7c1722"); f.addColorStop(.6, "#590f18"); f.addColorStop(1, "#33080e"); g.fillStyle = f; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = .05; g.strokeStyle = "#ffd9a0"; g.lineWidth = 1; for (let i = -H; i < W; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + H, H); g.stroke(); } g.restore(); }
/** a thin and a thick line of gold, and a small mirror in every corner */
function rim(g: G, x: number, y: number, w: number, h: number, s = 1) { g.save(); g.strokeStyle = gold(g, x, y, x + w, y + h); g.lineWidth = 6 * s; g.strokeRect(x, y, w, h); g.lineWidth = 1.6 * s; g.strokeRect(x - 9 * s, y - 9 * s, w + 18 * s, h + 18 * s); g.restore(); for (const [X, Y] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) mirror(g, X, Y, 13 * s); }
function stampOf(g: G, x: number, y: number, w: number) {
  const h = w * 1.26, n = 8, m = 10, r = (w / n) * .30, p = new Path2D(); p.moveTo(0, 0); for (let i = 0; i < n; i++) p.arc(((i + .5) * w) / n, 0, r, Math.PI, 0, true); p.lineTo(w, 0); for (let i = 0; i < m; i++) p.arc(w, ((i + .5) * h) / m, r, -Math.PI / 2, Math.PI / 2, true); p.lineTo(w, h); for (let i = n - 1; i >= 0; i--) p.arc(((i + .5) * w) / n, h, r, 0, Math.PI, true); p.lineTo(0, h); for (let i = m - 1; i >= 0; i--) p.arc(0, ((i + .5) * h) / m, r, Math.PI / 2, -Math.PI / 2, true); p.closePath();
  g.save(); g.translate(x, y); g.save(); g.shadowColor = "rgba(60,24,8,.45)"; g.shadowBlur = w * .05; g.shadowOffsetY = w * .015; g.fillStyle = "#fdf8ea"; g.fill(p); g.restore(); const e = w * .085, W = w - 2 * e, HH = h - 2 * e; g.save(); g.beginPath(); g.rect(e, e, W, HH); g.clip(); g.translate(e, e); lacquer(g, W, HH); const a = arch(W / 2, HH * .80, W * .72, HH * .68); g.save(); g.clip(a); const f = g.createLinearGradient(0, HH * .1, 0, HH * .8); f.addColorStop(0, "#fff0c9"); f.addColorStop(1, "#f0bd68"); g.fillStyle = f; g.fillRect(0, 0, W, HH); flame(g, W / 2, HH * .69, HH * .34, 1, .8); g.restore(); g.strokeStyle = gold(g, 0, 0, W, HH); g.lineWidth = W * .035; g.stroke(a); g.textAlign = "center"; g.fillStyle = "#fbe6b4"; g.font = `italic 400 ${W * .17}px ${SHOW}`; g.fillText("1 look", W / 2, HH * .945); g.restore(); g.restore();
}
/** the round mark of the post office in the hall, and its waves */
function mark(g: G, x: number, y: number, r: number, wave: number, day: Date) { g.save(); g.textAlign = "center"; g.translate(x, y); g.rotate(-.16); g.globalAlpha = .72; g.globalCompositeOperation = "multiply"; g.strokeStyle = g.fillStyle = "#2b1c3f"; g.lineWidth = r * .050; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.lineWidth = r * .028; g.beginPath(); g.arc(0, 0, r * .60, 0, 7); g.stroke(); g.textBaseline = "middle"; g.font = `650 ${r * .235}px ${TEXT}`; round(g, "MIRROR HALL", 0, r * .80, false, r * .035); round(g, "AFTER DARK", Math.PI, r * .80, true, r * .035); g.font = `400 ${r * .38}px ${SHOW}`; const p = (n: number) => `${n}`.padStart(2, "0"); g.fillText(`${p(day.getDate())}.${p(day.getMonth() + 1)}`, 0, r * .02); g.lineWidth = r * .045; for (let i = 0; i < 5; i++) { g.beginPath(); for (let k = 0; k <= 40; k++) g[k ? "lineTo" : "moveTo"](r * 1.06 + (k / 40) * wave, (i - 2) * r * .32 + Math.sin((k / 40) * Math.PI * 6) * r * .07); g.stroke(); } g.restore(); }

/** draws one thing, w pixels wide */
export async function make(it: Pick<Item, "what" | "look" | "photo" | "text">, w: number): Promise<HTMLCanvasElement> {
  await ready(); const wide = lying(it.photo), look = can(it.what, it.look, it.photo) ? it.look : LOOKS[it.what].findIndex((_, i) => can(it.what, i, it.photo)), own = !known(it.photo), p = await picture(it.photo, (it.what === "poster" && (look === 1 || look === 2)) || (it.what === "polaroid" && look > 0)), h = Math.round(w / shapeOf(it)), title = titleOf(it), W = 1000, H = 1000 / shapeOf(it), [c, g] = canvas(w, h), K = w / 1000; g.scale(K, K); const named = title !== two();
  /** which part of the photo goes into this shape, with both faces in it */
  const part = (want: number): [number, number, number, number] => { if (!own) return crop(it.photo, want); const r = p.im.width / p.im.height; return [r > want ? (1 - want / r) / 2 : 0, r > want ? 0 : (1 - r / want) * .34, r > want ? want / r : 1, r > want ? 1 : r / want]; };
  const fill = (X: number, Y: number, A: number, B: number, k: G = g) => { const q = part(A / B); k.drawImage(p.im, q[0] * p.im.width, q[1] * p.im.height, q[2] * p.im.width, q[3] * p.im.height, X, Y, A, B); };
  /** what a mirror makes of this field */
  const through = (X: number, Y: number, A: number, B: number, how: number) => { const k = Math.min(K, 1500 / Math.max(A, B)), [q, z] = canvas(A * k, B * k); if (how === 3) { const [cx, cy, r] = own ? [.5, Math.min(.5, .5), Math.min(.49, .49 * (p.im.height / p.im.width))] : circle(it.photo), iw = p.im.width, ih = p.im.height, s = Math.min(q.width, q.height) / (2 * r * iw), x0 = q.width / 2 - cx * iw * s, y0 = q.height / 2 - cy * ih * s; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { z.save(); z.translate(x0 + (i + (i ? .5 : .5)) * iw * s, y0 + (j + .5) * ih * s); z.scale(i ? -1 : 1, j ? -1 : 1); z.drawImage(p.im, (-iw * s) / 2, (-ih * s) / 2, iw * s, ih * s); z.restore(); } } else fill(0, 0, q.width, q.height, z); g.drawImage(seen(q, how, wide ? 62 : 52), X, Y, A, B); };
  const small = (t: string, X: number, Y: number, s: number, col: string, most = 940) => { g.fillStyle = col; g.font = `600 ${s}px ${TEXT}`; g.fillText(t, X, Y, most); }, GOLD = "#ecd3a0";
  if (it.what === "poster" && look === 0) {
    // it hangs in the hall, and the words stand below it, where the floor is dark
    const R = wide ? Math.min(1.662, p.im.width / p.im.height) : 900 / 1279, [m, z] = canvas(wide ? 1400 : 900, wide ? 1400 / R : 1279); fill(0, 0, m.width, m.height, z); const im = await filmed(m, w, h, wide ? { ratio: R, free: [.045, .195, .03, .03] } : { arch: [.17, .13, .83, .735], spot: [.74, -.34], side: 0 }); g.drawImage(im, 0, 0, W, H); if ("close" in im) im.close();
    const f = g.createLinearGradient(0, H, 0, H * (wide ? .74 : .70)); f.addColorStop(0, "rgba(14,4,3,.94)"); f.addColorStop(.62, "rgba(14,4,3,.72)"); f.addColorStop(1, "rgba(14,4,3,0)"); g.fillStyle = f; g.fillRect(0, 0, W, H); g.shadowColor = "rgba(10,2,0,.6)"; g.shadowBlur = 16 * K; const X = W / 2, t = head(g, title, wide ? 880 : 850, wide ? 62 : 170, wide ? 52 : 92, `italic 400 #px ${SHOW}`, 1.08), Y = wide ? (named ? 624 : 636) : 1226; g.fillStyle = bright(g, X - 400, Y - 50, X + 400, Y + 50); put(g, t, X, Y); if (named) small(two(), X, Y + t.h / 2 + (wide ? 28 : 46), wide ? 20 : 27, GOLD, 900); g.shadowColor = "transparent";
  } else if (it.what === "poster" && look < 3) {
    lacquer(g, W, H); const m = wide ? 40 : 58, B = H - m * 2 - (wide ? 104 : 196), A = wide ? Math.min(W - 2 * m, B * 1.655) : W - 2 * m; through((W - A) / 2, m, A, B, look === 1 ? 2 : 3); rim(g, (W - A) / 2, m, A, B, wide ? .8 : 1); const y = (m + B + H) / 2 + (wide ? 2 : -4), t = head(g, title, W - 2 * m - 40, wide ? (named ? 60 : 90) : named ? 118 : 170, wide ? 48 : 84, `italic 400 #px ${SHOW}`, 1.06), up = named ? (wide ? 20 : 28) : 0; g.fillStyle = bright(g, 120, y - 50, W - 120, y + 50); put(g, t, W / 2, y - up); if (named) small(two(), W / 2, y - up + t.h / 2 + (wide ? 34 : 50), wide ? 20 : 27, GOLD);
  } else if (it.what === "poster") {
    paper(g, -8, -8, W + 16, H + 16, 5); const m = wide ? 34 : 44; border(g, W, H, m, wide ? 20 : 26); const q = m + (wide ? 38 : 58), B = H - q * 2 - (wide ? 102 : 222), A = wide ? Math.min(W - 2 * q, B * 1.655) : W - 2 * q; fill((W - A) / 2, q, A, B); rim(g, (W - A) / 2, q, A, B, wide ? .7 : .9);
    if (wide) { const y = q + B + (named ? 41 : 52), t = head(g, title, W - 2 * q - 120, 52, 44, `italic 400 #px ${SHOW}`, 1.05); g.fillStyle = INK; put(g, t, W / 2, y); if (named) small(two(), W / 2, y + t.h / 2 + 32, 19, WINE); } else { sign(g, W / 2, q + B + 52, 30); const t = head(g, title, W - 2 * q - 20, 104, 72, `italic 400 #px ${SHOW}`, 1.05), y = q + B + 140; g.fillStyle = INK; put(g, t, W / 2, y); if (named) small(two(), W / 2, y + t.h / 2 + 40, 25, WINE); }
  } else if (it.what === "postcard" && look === 0) {
    paper(g, -8, -8, W + 16, H + 16, 8); g.strokeStyle = WINE; g.globalAlpha = .55; g.lineWidth = 2; g.strokeRect(24, 24, W - 48, H - 48); g.globalAlpha = 1; const PEN = "#263f7c", now = new Date(), hand = (t: string, X: number, Y: number, A: number, B: number, s: number) => { g.textAlign = "left"; const k = head(g, t, A, B, s, `400 #px ${HAND}`, 1.10); g.fillStyle = PEN; put(g, k, X, Y); }, to = (X: number, Y: number, A: number, step = 56) => { [us.pet || us.her, "The one with the light", "Mirror hall, third arch", "My heart"].forEach((t, i) => { const yy = Y + i * step; g.strokeStyle = "rgba(38,63,124,.32)"; g.lineWidth = 2; g.beginPath(); g.moveTo(X, yy + 13); g.lineTo(X + A, yy + 13); g.stroke(); g.textAlign = "left"; g.fillStyle = PEN; g.font = `400 ${i ? 29 : 42}px ${HAND}`; g.fillText(t, X + 6, yy, A - 8); }); g.textAlign = "center"; };
    if (wide) { fill(52, 52, 580, 372); hand(title, 58, 548, 560, 180, 56); g.strokeStyle = "rgba(92,34,18,.30)"; g.lineWidth = 2; g.beginPath(); g.moveTo(662, 62); g.lineTo(662, 648); g.stroke(); stampOf(g, 812, 52, 128); mark(g, 776, 194, 62, 120, now); to(692, 420, 250, 62); }
    else { fill(52, 52, 896, 900); hand(title, 62, 1084, 500, 200, 60); sign(g, 226, 1290, 42); stampOf(g, 794, 972, 146); mark(g, 700, 1082, 72, 140, now); to(600, 1212, 344, 50); }
  } else if (it.what === "postcard") {
    // the words are written the wrong way round: they only make sense in a mirror
    const b = wide ? 150 : 262, y = H - b; paper(g, -8, -8, W + 16, H + 16, 9); fill(0, 0, W, y); g.fillStyle = gold(g, 0, y, W, y + 8); g.fillRect(0, y - 3, W, 6); g.save(); g.translate(W, 0); g.scale(-1, 1); const t = head(g, title, W - 110, b * .60, wide ? 66 : 86, `400 #px ${HAND}`, 1.08); g.fillStyle = "#7a1a20"; put(g, t, W / 2, y + b * .42); g.restore(); small("Hold me up to a mirror", W / 2, H - (wide ? 18 : 28), wide ? 17 : 23, "#8a6a48");
  } else {
    const m = wide ? 50 : 66, A = W - 2 * m, B = wide ? 640 : A, f = g.createLinearGradient(0, 0, W, H); f.addColorStop(0, "#fffdf7"); f.addColorStop(.6, "#fbf5e8"); f.addColorStop(1, "#f1e6d0"); g.fillStyle = f; g.fillRect(0, 0, W, H); if (look) through(m, m, A, B, look); else fill(m, m, A, B); g.strokeStyle = gold(g, m, m, m + A, m + B); g.lineWidth = 4; g.strokeRect(m - 1, m - 1, A + 2, B + 2); const t = head(g, title, 860, wide ? 96 : 166, wide ? 66 : 82, `400 #px ${HAND}`, 1.06); g.fillStyle = "#6d1218"; put(g, t, W / 2, (m + B + H) / 2 - 6);
  }
  if ("close" in p.im) p.im.close(); return c;
}
