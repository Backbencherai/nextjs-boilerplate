import { us } from "../../content";
import { decode, file } from "../../engine/assets";
import { crop, known, photo, ratio, round as circle } from "../../photos";
import { cream, GREEN, HAND, head, INK, leaf, lines, paper, ready, round, SHOW, stampPath, TEXT, type G } from "../draw";
import { water } from "../water";
import { shots, type Item } from "./keep";
import { films, inDrop, misted, type Pic } from "./still";

/* Everything one can order is drawn here, big enough to be printed. */
export const LOOKS = { poster: ["In a drop", "Misted window", "Big photo"], postcard: ["With a stamp", "Full picture"], polaroid: ["White", "Misted"] } as const;
/** a photo that was taken with the phone on its side */
export const lying = (id: string) => (known(id) ? ratio(id) > 1.1 : id[0] === "w");
/** the ones where a drop would cut somebody in half */
const FLAT = new Set(["038"]); const fitsDrop = (id: string) => !known(id) || (!!photo(id).round && !FLAT.has(id));
/** can this be made here, from this photo? */
export const can = (what: Item["what"], look: number, id: string) => (what === "poster" && look === 0 ? films() && fitsDrop(id) : (what === "poster" && look === 1) || (what === "polaroid" && look === 1) ? films() && !photo(id).said : true);
/** everything lies or stands like the photo on it, so that nobody is cut in half */
export const shapeOf = (it: Pick<Item, "what" | "photo">) => { const l = lying(it.photo); return it.what === "poster" ? (l ? 1.414 : .7072) : it.what === "postcard" ? (l ? 1.41 : .709) : l ? 1.216 : .822; };
export const SIZES = { poster: [["A4", "21 x 29.7 cm"], ["A3", "30 x 42 cm"], ["A2", "42 x 59 cm"]], postcard: [["A6", "14.8 x 10.5 cm"]], polaroid: [["Classic", "8.8 x 10.7 cm"], ["Big", "12 x 14.6 cm"]] } as const;
const two = () => `${us.her} and ${us.from}`;
/** what it is called when nobody wrote anything */
export const titleOf = (it: Pick<Item, "photo" | "text">) => it.text.trim() || (known(it.photo) ? photo(it.photo).note : "") || two();

type Got = { im: Pic; own: boolean };
/** one of our photos, or one that was taken in the mirror (id.0, id.1 and id.2 when there are three; an m behind it: with the mist) */
async function picture(id: string): Promise<Got> {
  if (known(id)) return { im: await decode(await file(`/photos/${id}.webp`)), own: false }; const [sid, k = "0"] = id.split("."), s = (await shots()).find((q) => q.id === sid), n = parseInt(k, 10) || 0, b = (k.endsWith("m") ? s?.fog?.[n] : null) ?? s?.pics[n]; if (!b) throw new Error("this picture is not on this phone"); return { im: await decode(b), own: true };
}
/** the stamp: our leaf, and one drop on it. w wide */
function stamp(g: G, x: number, y: number, w: number) {
  const k = w / 66; g.save(); g.textAlign = "center"; g.translate(x, y); g.scale(k, k); g.save(); g.shadowColor = "rgba(16,39,27,.42)"; g.shadowBlur = 5 * k; g.shadowOffsetY = 1.2 * k; g.fillStyle = "#fdfcf6"; g.fill(new Path2D(stampPath())); g.restore(); const f = g.createLinearGradient(0, 5, 0, 77); f.addColorStop(0, "#f3c79e"); f.addColorStop(.55, "#e6e3b8"); f.addColorStop(1, "#8fb886"); g.fillStyle = f; g.fillRect(5, 5, 56, 72); g.save(); g.beginPath(); g.rect(5, 5, 56, 72); g.clip(); leaf(g, 33, 14, 45, .06, "#1d5a30", 1, .82); g.restore();
  g.fillStyle = "#fdfcf6"; g.font = `italic 400 12.500px ${SHOW}`; g.fillText("1 drop", 33, 73.4); g.restore(); water(g, [[x + 33.6 * k, y + 60.4 * k, 4.4 * k], [x + 24 * k, y + 27 * k, 5.6 * k], [x + 43 * k, y + 34 * k, 3.4 * k], [x + 33 * k, y + 42 * k, 2.4 * k]]);
}
/** the round mark of the post office out there, and its waves */
function mark(g: G, x: number, y: number, r: number, wave: number, day: Date) {
  g.save(); g.textAlign = "center"; g.translate(x, y); g.rotate(-.16); g.globalAlpha = .70; g.globalCompositeOperation = "multiply"; g.strokeStyle = g.fillStyle = "#1d3f6b"; g.lineWidth = r * .050; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.lineWidth = r * .028; g.beginPath(); g.arc(0, 0, r * .60, 0, 7); g.stroke(); g.textBaseline = "middle"; g.font = `600 ${r * .235}px ${TEXT}`; round(g, "DEW POINT", 0, r * .80, false, r * .04); round(g, "BEFORE SUNRISE", Math.PI, r * .80, true, r * .01); g.font = `400 ${r * .40}px ${SHOW}`; const p = (n: number) => `${n}`.padStart(2, "0"); g.fillText(`${p(day.getDate())}.${p(day.getMonth() + 1)}`, 0, r * .02); g.lineWidth = r * .045; for (let i = 0; i < 5; i++) { g.beginPath(); for (let k = 0; k <= 40; k++) g[k ? "lineTo" : "moveTo"](r * 1.06 + (k / 40) * wave, (i - 2) * r * .32 + Math.sin((k / 40) * Math.PI * 6) * r * .07); g.stroke(); } g.restore();
}

/** draws one thing, w pixels wide */
export async function make(it: Pick<Item, "what" | "look" | "photo" | "text">, w: number): Promise<HTMLCanvasElement> {
  await ready(); const p = await picture(it.photo), wide = lying(it.photo), h = Math.round(w / shapeOf(it)), title = titleOf(it), W = 1000, H = 1000 / shapeOf(it), x = W / 2, [c, g] = paper(w, h), look = can(it.what, it.look, it.photo) ? it.look : LOOKS[it.what].length - (it.what === "poster" ? 1 : 2); g.scale(w / 1000, w / 1000);
  /** which part of the photo goes into this shape, with both faces in it */
  const part = (want: number): [number, number, number, number] => { if (!p.own) return crop(it.photo, want); const r = p.im.width / p.im.height; return [r > want ? (1 - want / r) / 2 : 0, r > want ? 0 : (1 - r / want) * .34, r > want ? want / r : 1, r > want ? 1 : r / want]; };
  const fill = (X: number, Y: number, A: number, B: number, k: G = g) => { const q = part(A / B); k.drawImage(p.im, q[0] * p.im.width, q[1] * p.im.height, q[2] * p.im.width, q[3] * p.im.height, X, Y, A, B); };
  /** both faces: where they are in the photo, and in a piece of it that is so wide and so high */
  const R = p.im.width / p.im.height, ring = (): [number, number, number] => { if (!p.own) return circle(it.photo); const s = Math.min(1, 1 / R); return [.5, s < 1 ? .5 : .46, s * .47]; }, faces = (A: number, B: number) => { const q = part(A / B), [cx, cy, r] = ring(), k = A / q[2]; return { x: (cx - q[0]) * k, y: ((cy - q[1]) / q[3]) * B, r: r * k }; };
  const line = (t: string, X: number, Y: number, s: number, col: string, k = 500) => { g.fillStyle = col; g.font = `${k} ${s}px ${TEXT}`; g.fillText(t, X, Y, 940); }, named = title !== two();
  /** a window, wiped clear in front of both faces, with the words below or beside them */
  const pane = (A: number, B: number, words: boolean) => { const f = faces(A, B), a = Math.min(f.r * 1.10, A * .475), b = Math.min(f.r * (wide ? .98 : 1.04), B * .47), q = { x: Math.min(A - a - A * .015, Math.max(a + A * .015, f.x)), y: Math.min(f.y, B - b - (words ? B * (wide ? .18 : .215) : 0) - 8), w: a, h: b }; const low = q.y + q.h, k = 1000 / A, lift = wide ? 0 : Math.max(0, f.y - q.y) / B;
    // on a tall one the photo moves up until both faces are in the clear part. Below it goes on as its own reflection, and there is mist in front of that
    return misted((k2, w2, h2) => { const y = -lift * h2; if (lift) { k2.save(); k2.translate(0, 2 * (h2 + y)); k2.scale(1, -1); fill(0, y, w2, h2, k2); k2.restore(); } fill(0, y, w2, h2, k2); }, (A * w) / 1000, (B * w) / 1000, { x: q.x * k, y: q.y * k, w: q.w * k, h: q.h * k }, words ? { text: title, x: 500, y: ((low + B) / 2 + B * .002) * k, w: 900, h: (B - low - B * .075) * k, top: wide ? 74 : 90 } : null); };
  if (it.what === "poster" && look === 0) {
    // the drop hangs above and the words stand below it; when the paper lies, they stand beside it
    const im = await inDrop(p.im, ring(), w, h, wide ? [.40, .08, .97, .94] : [.05, .05, .95, .74]); g.drawImage(im, 0, 0, W, H); const f = wide ? g.createLinearGradient(0, 0, W * .6, 0) : g.createLinearGradient(0, H, 0, H * .66); f.addColorStop(0, "rgba(6,22,14,.62)"); f.addColorStop(1, "rgba(6,22,14,0)"); g.fillStyle = f; g.fillRect(0, 0, W, H); g.fillStyle = "#f7faf4"; g.shadowColor = "rgba(0,18,10,.45)"; g.shadowBlur = 18 * (w / 1000);
    if (wide) { g.textAlign = "left"; const t = head(g, title, 350, 360, 74, `italic 400 #px ${SHOW}`, 1.08); lines(g, t, 62, H / 2 - (named ? 20 : 0)); if (named) { g.font = `600 22px ${TEXT}`; g.fillText(two(), 64, H / 2 - 20 + t.h / 2 + 52, 350); } g.textAlign = "center"; }
    else { const t = head(g, title, 860, 200, 106, `italic 400 #px ${SHOW}`, 1.05); lines(g, t, x, 1188); if (named) { g.font = `600 27px ${TEXT}`; g.fillText(two(), x, 1188 + t.h / 2 + 54); } } g.shadowColor = "transparent"; if ("close" in im) im.close();
  } else if (it.what === "poster" && look === 1) { const im = await pane(W, H, true); g.drawImage(im, 0, 0, W, H); if ("close" in im) im.close(); }
  else if (it.what === "poster") {
    cream(g, W, H, 21, .7); const m = wide ? 44 : 56, B = wide ? H - m - 142 : 1010; fill(m, m, W - 2 * m, B); const y = m + B;
    if (wide) { g.textAlign = "left"; g.fillStyle = INK; g.font = `600 24px ${TEXT}`; const nw = Math.min(330, g.measureText(two()).width), t = head(g, title, W - 2 * m - 74 - nw - 42, 100, 56, `italic 400 #px ${SHOW}`, 1.04); lines(g, t, m, y + 71); g.textAlign = "right"; g.fillStyle = GREEN; g.font = `600 24px ${TEXT}`; g.fillText(two(), W - m - 74, y + 80, 330); g.textAlign = "center"; leaf(g, W - m - 26, y + 40, 64, .10, GREEN, .95, .30); water(g, [[W - m - 25, y + 105, 7]]); }
    else { g.textAlign = "left"; g.fillStyle = INK; const t = head(g, title, 660, 178, 88, `italic 400 #px ${SHOW}`, 1.04); lines(g, t, m, 1184); line(two(), m, 1336, 32, GREEN, 600); g.textAlign = "center"; leaf(g, 850, 1104, 196, .08, GREEN, .95, .30); water(g, [[848, 1312, 17], [808, 1168, 9], [886, 1190, 12], [862, 1230, 6], [566, 1350, 8], [588, 1330, 5]]); }
  } else if (it.what === "postcard" && look === 0) {
    cream(g, W, H, 8, .55); g.strokeStyle = GREEN; g.globalAlpha = .5; g.lineWidth = 2; g.beginPath(); g.roundRect(24, 24, W - 48, H - 48, 14); g.stroke(); g.globalAlpha = 1; const PEN = "#1c3f8f", now = new Date(), hand = (t: string, X: number, Y: number, A: number, B: number, s: number) => { g.textAlign = "left"; const k = head(g, t, A, B, s, `400 #px ${HAND}`, 1.10); g.fillStyle = PEN; lines(g, k, X, Y); }, to = (X: number, Y: number, A: number, step = 56) => { [us.pet || us.her, "The big drop at the tip", "Heart leaf, sunny side", "My garden"].forEach((t, i) => { const yy = Y + i * step; g.strokeStyle = "rgba(28,63,143,.32)"; g.lineWidth = 2; g.beginPath(); g.moveTo(X, yy + 13); g.lineTo(X + A, yy + 13); g.stroke(); g.textAlign = "left"; g.fillStyle = PEN; g.font = `400 ${i ? 29 : 42}px ${HAND}`; g.fillText(t, X + 6, yy, A - 8); }); g.textAlign = "center"; };
    if (wide) { fill(52, 52, 580, 372); hand(title, 58, 548, 560, 180, 56); g.strokeStyle = "rgba(16,39,27,.26)"; g.lineWidth = 2; g.beginPath(); g.moveTo(662, 62); g.lineTo(662, 648); g.stroke(); stamp(g, 812, 52, 128); mark(g, 776, 184, 64, 120, now); to(692, 420, 250, 62); water(g, [[618, 640, 9], [598, 656, 5]]); }
    else { fill(52, 52, 896, 900); hand(title, 62, 1090, 500, 190, 60); g.save(); leaf(g, 128, 1236, 112, -.10, GREEN, .9, .28); g.restore(); water(g, [[120, 1356, 9], [140, 1290, 6]]); stamp(g, 794, 972, 146); mark(g, 700, 1072, 74, 140, now); to(600, 1196, 344, 50); }
  } else if (it.what === "postcard") {
    // the words have a place of their own, so nothing lies on the photo
    const b = wide ? 116 : 168, y = H - b; cream(g, W, H, 9, .4); fill(0, 0, W, y); g.textAlign = "left"; g.fillStyle = INK; const ns = wide ? 23 : 27; g.font = `600 ${ns}px ${TEXT}`; const nw = Math.min(340, g.measureText(two()).width), t = head(g, title, W - 88 - nw - 44, b * .80, wide ? 50 : 66, `italic 400 #px ${SHOW}`, 1.04); lines(g, t, 44, y + b / 2); g.textAlign = "right"; g.fillStyle = GREEN; g.font = `600 ${ns}px ${TEXT}`; g.fillText(two(), W - 44, y + b / 2 + 9, 340); g.textAlign = "center"; water(g, wide ? [[W - 30, y + 22, 7], [W - 48, y + 14, 4]] : [[W - 40, y + 32, 10], [W - 66, y + 22, 5], [W - 34, y + 136, 6]]);
  } else {
    const m = wide ? 50 : 66, A = W - 2 * m, B = wide ? 640 : A; cream(g, W, H, 5, 0); if (look === 1) { const im = await pane(A, B, false); g.drawImage(im, m, m, A, B); if ("close" in im) im.close(); } else fill(m, m, A, B); g.strokeStyle = "rgba(16,39,27,.20)"; g.lineWidth = 2; g.strokeRect(m, m, A, B); const t = head(g, title, 860, wide ? 96 : 166, wide ? 66 : 82, `400 #px ${HAND}`, 1.06); g.fillStyle = "#1f5a34"; lines(g, t, x, (m + B + H) / 2 - 6);
  }
  if ("close" in p.im) p.im.close(); return c;
}
