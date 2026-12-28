import { us } from "../../content";
import { decode, file } from "../../engine/assets";
import { crop, known, photo, ratio } from "../../photos";
import { desert, framed, HAND, head, lines, mosaic, pair, paper, ready, round, scene, SHOW, stampPath, stand, strip, TEXT, weave, type G } from "../draw";
import { shots, type Item } from "./keep";

/* Everything one can order is drawn here, big enough to be printed. */
export const LOOKS = { poster: ["22,000 dominoes", "Desert morning", "Big photo"], postcard: ["With a stamp", "Full picture"], polaroid: ["White", "Woven"] } as const;
/** a photo that was taken with the phone on its side */
export const lying = (id: string) => (known(id) ? ratio(id) > 1.1 : id[0] === "w");
/** cards and instant photos lie or stand like the photo on them, so that nobody is cut in half */
export const shapeOf = (it: Pick<Item, "what" | "photo">) => { const l = lying(it.photo); return it.what === "poster" ? .707 : it.what === "postcard" ? (l ? 1.41 : .709) : l ? 1.216 : .822; };
export const SIZES = { poster: [["A4", "21 x 29.7 cm"], ["A3", "30 x 42 cm"], ["A2", "42 x 59 cm"]], postcard: [["A6", "14.8 x 10.5 cm"]], polaroid: [["Classic", "8.8 x 10.7 cm"], ["Big", "12 x 14.6 cm"]] } as const;
const two = () => `${us.her} and ${us.from}`;
/** what it is called when nobody wrote anything */
export const titleOf = (it: Pick<Item, "photo" | "text">) => it.text.trim() || (known(it.photo) ? photo(it.photo).note : "") || two();

type Got = { im: ImageBitmap | HTMLImageElement; own: boolean };
/** one of our photos, or one that was taken in the mirror (id.0, id.1 and id.2 when there are three) */
async function picture(id: string): Promise<Got> {
  if (known(id)) return { im: await decode(await file(`/photos/${id}.webp`)), own: false }; const [sid, k] = id.split("."), b = (await shots()).find((q) => q.id === sid)?.pics[Number(k) || 0]; if (!b) throw new Error("this picture is not on this phone"); return { im: await decode(b), own: true };
}
const INK = "#2a1420", RED = "#b80f2e", TEAL = "#0c7c78", SOFT = "#75606a", CREAM = "#fff6e2", EK = "\u090f\u0915 \u0939\u0940", EACH = "22,000 dominoes. One for every I love you.", YARN = ["red", "yellow", "green", "ivory"] as const;
/** paper that has been lying in the sun a little */
const cream = (g: G, w: number, h: number) => { const f = g.createLinearGradient(0, 0, w, h); f.addColorStop(0, "#fffdf6"); f.addColorStop(1, "#f7efe0"); g.fillStyle = f; g.fillRect(0, 0, w, h); };
/** the stamp with the two of them on it, w wide */
function stamp(g: G, x: number, y: number, w: number) {
  const k = w / 66; g.save(); g.textAlign = "center"; g.translate(x, y); g.scale(k, k); g.shadowColor = "#3a240a66"; g.shadowBlur = 5 * k; g.shadowOffsetY = 1.2 * k; g.fillStyle = "#fffdf6"; g.fill(new Path2D(stampPath())); g.shadowColor = "transparent"; scene(g, 5, 5, 56, 58, { a: us.from, b: us.her }); g.fillStyle = "#c4122f"; g.fillRect(5, 63, 56, 14); g.fillStyle = CREAM; g.font = `400 9px ${SHOW}`; g.fillText(EK, 24, 73.2); g.font = `600 5.4px ${TEXT}`; g.fillText("1 hi", 50, 72); g.restore();
}
/** the round mark of the post office out there, and its waves */
function mark(g: G, x: number, y: number, r: number, wave: number) {
  g.save(); g.textAlign = "center"; g.translate(x, y); g.rotate(-.16); g.globalAlpha = .74; g.globalCompositeOperation = "multiply"; g.strokeStyle = g.fillStyle = "#23296b"; g.lineWidth = r * .050; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); g.lineWidth = r * .028; g.beginPath(); g.arc(0, 0, r * .60, 0, 7); g.stroke(); g.textBaseline = "middle"; g.font = `600 ${r * .25}px ${TEXT}`; round(g, "EK HI", 0, r * .80, false, r * .06); round(g, "THE WHITE DESERT", Math.PI, r * .80, true, r * .01); g.font = `400 ${r * .36}px ${SHOW}`; g.fillText("22000", 0, r * .03); g.lineWidth = r * .045; for (let i = 0; i < 5; i++) { g.beginPath(); for (let k = 0; k <= 40; k++) g[k ? "lineTo" : "moveTo"](r * 1.06 + (k / 40) * wave, (i - 2) * r * .32 + Math.sin((k / 40) * Math.PI * 6) * r * .07); g.stroke(); } g.restore();
}

/** draws one thing, w pixels wide */
export async function make(it: Pick<Item, "what" | "look" | "photo" | "text">, w: number): Promise<HTMLCanvasElement> {
  await ready(); const p = await picture(it.photo), h = Math.round(w / shapeOf(it)), [c, g] = paper(w, h), title = titleOf(it), wide = lying(it.photo), us2 = { a: us.from, b: us.her }; g.scale(w / 1000, w / 1000); const W = 1000, H = 1000 / shapeOf(it), x = W / 2;
  /** which part of the photo goes into this shape, with both faces in it */
  const part = (want: number): [number, number, number, number] => { if (!p.own) return crop(it.photo, want); const r = p.im.width / p.im.height; return [r > want ? (1 - want / r) / 2 : 0, r > want ? 0 : (1 - r / want) * .34, r > want ? want / r : 1, r > want ? 1 : r / want]; };
  const fill = (X: number, Y: number, A: number, B: number, k: G = g) => { const q = part(A / B); k.drawImage(p.im, q[0] * p.im.width, q[1] * p.im.height, q[2] * p.im.width, q[3] * p.im.height, X, Y, A, B); };
  const line = (t: string, X: number, Y: number, s: number, col: string, k = 500) => { g.fillStyle = col; g.font = `${k} ${s}px ${TEXT}`; g.fillText(t, X, Y, 940); };
  if (it.what === "poster" && it.look === 0) {
    // 125 x 176, or 200 x 110: exactly twenty-two thousand
    const cell = 8, m = cell * 5, a = W - 2 * m; if (wide) { const b = Math.round(a / 1.655), y = m + b, low = H - m - y; mosaic(g, p.im, part(a / b), m, m, a, b, 200, 110, .5); strip(g, m, y, a, low * .62, 13, "red", EK, { size: 330 }); strip(g, m, y + low * .62, a, low * .38, 13, "red", title, { size: 84, sub: EACH, small: 36 }); } else { const low = 150, b = H - 2 * m - low; mosaic(g, p.im, part(a / b), m, m, a, b, 125, 176, .5); strip(g, m, m + b, a, low, 10, "red", title, { size: 66, sub: EACH, small: 29 }); } weave(g, 0, 0, W, H, cell, [...YARN], 5);
  } else if (it.what === "poster" && it.look === 1) {
    const hor = H * (wide ? .60 : .765), sun = wide ? 148 : 104; desert(g, 0, 0, W, H, hor, [wide ? x : 850, wide ? hor - sun * .78 : 330, sun], ["#7f97cc", "#f4b39c", "#ffd58c"]); g.textAlign = "center"; const t = head(g, title, 900, wide ? 150 : 128, wide ? 84 : 72);
    if (wide) { const foot = 1112, tall = 470; stand(g, 60, foot - tall + 4, 880, 560, (k, X, Y) => framed(k, X, Y, 880, 560, "#f5a100", (q, r, s, v) => fill(q, r, s, v, k)), 0, .02); pair(g, x, foot, tall, us2, .45, .24); g.fillStyle = INK; lines(g, t, x, 1306); }
    else { const A = 652, B = 900, Y = 1142; g.save(); g.shadowColor = "rgba(120,40,30,.35)"; g.shadowBlur = 20; g.fillStyle = "#fffaf0"; g.restore(); stand(g, (W - A) / 2, Y, A, B, (k, X, Z) => framed(k, X, Z, A, B, "#c4122f", (q, r, s, v) => fill(q, r, s, v, k)), .42, .13); g.fillStyle = "#8e0f28"; g.font = `400 150px ${SHOW}`; g.fillText(EK, x, 172); g.fillStyle = INK; lines(g, t, x, 1318); }
  } else if (it.what === "poster") {
    cream(g, W, H); const m = 56, B = wide ? 556 : 1010, y = wide ? 190 : m; if (wide) { g.fillStyle = RED; g.font = `400 104px ${SHOW}`; g.fillText(EK, x, 138); } fill(m, y, W - 2 * m, B); const yy = y + B, t = head(g, title, wide ? 860 : 660, wide ? 300 : 190, wide ? 118 : 84, `400 #px ${SHOW}`, 1.12);
    if (wide) { g.fillStyle = INK; lines(g, t, x, yy + 200); pair(g, x, 1262, 178, us2); line(two(), x, 1322, 36, TEAL, 600); line(EACH, x, 1366, 26, SOFT); }
    else { g.textAlign = "left"; g.fillStyle = INK; lines(g, t, m, 1190); line(two(), m, 1318, 34, TEAL, 600); line(EACH, m, 1360, 25, SOFT); pair(g, 850, 1352, 214, us2); }
  } else if (it.what === "postcard" && it.look === 0) {
    cream(g, W, H); weave(g, 0, 0, W, H, 9.4, [...YARN], 3); const NAVY = "#1b2f66", hand = (t: string, X: number, Y: number, A: number, B: number, s: number) => { g.textAlign = "left"; const k = head(g, t, A, B, s, `400 #px ${HAND}`, 1.12); g.fillStyle = NAVY; lines(g, k, X, Y); }, to = (X: number, Y: number, A: number, step = 56) => { [us.pet || us.her, "Right next to me", "No. 22,000", "The white desert"].forEach((t, i) => { const yy = Y + i * step; g.strokeStyle = "#1b2f6655"; g.lineWidth = 2; g.beginPath(); g.moveTo(X, yy + 12); g.lineTo(X + A, yy + 12); g.stroke(); g.textAlign = "left"; g.fillStyle = i ? NAVY : RED; g.font = `400 ${i ? 34 : 42}px ${HAND}`; g.fillText(t, X + 6, yy, A - 8); }); }, two4 = (X: number, Y: number, s: number) => pair(g, X, Y, s, us2);
    if (wide) { fill(52, 52, 580, 372); hand(title, 56, 545, 570, 190, 60); g.strokeStyle = "#1b2f6644"; g.lineWidth = 2; g.beginPath(); g.moveTo(662, 60); g.lineTo(662, 650); g.stroke(); stamp(g, 814, 50, 132); mark(g, 784, 190, 66, 120); two4(746, 384, 92); to(692, 448, 252); }
    else { fill(52, 52, 896, 900); hand(title, 60, 1090, 510, 200, 62); two4(138, 1352, 118); stamp(g, 796, 968, 150); mark(g, 706, 1074, 78, 150); to(616, 1204, 332, 46); }
  } else if (it.what === "postcard") {
    // the words have a place of their own, so nothing lies on the photo
    const b = wide ? 138 : 180, y = H - b; fill(0, 0, W, y); strip(g, 0, y, W, b, 11, "red", title, { size: wide ? 56 : 74, sub: `${two()}. ${EACH}` }); g.fillStyle = "#f2c468"; g.fillRect(0, y - 6, W, 6);
  } else {
    const woven = it.look === 1, m = woven ? 76 : wide ? 50 : 66, A = W - 2 * m, B = woven ? (wide ? 592 : A * .985) : wide ? 640 : A; cream(g, W, H); fill(m, m, A, B);
    if (woven) { strip(g, m, m + B, A, H - 2 * m - B, 11, "red", title, { size: wide ? 64 : 88 }); weave(g, 0, 0, W, H, 11, [...YARN]); }
    else { g.strokeStyle = "#0000002a"; g.lineWidth = 2; g.strokeRect(m, m, A, B); const t = head(g, title, 860, wide ? 96 : 166, wide ? 68 : 84, `400 #px ${HAND}`, 1.06); g.fillStyle = "#1b2f66"; lines(g, t, x, (m + B + H) / 2 - 6); }
  }
  if ("close" in p.im) p.im.close(); return c;
}
