import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, Vector3 } from "three";
import { sky } from "../../app/camera";
import { air, flat, home } from "../../app/director";
import { rgb } from "../../bunch/colours";
import type { Thread } from "../../bunch/loose";
import { near, Nears } from "../../bunch/near";
import { random } from "../../bunch/pack";
import { decode } from "../../engine/assets";
import { COLOURS, ink } from "../../home/saying";
import { still } from "../../story/air";
import { SHAPE } from "./site";

/* Pictures for a palace that somebody has made: words on real balloons, two names side by side, and small photos printed large again. */
const paper = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext("2d", { willReadFrequently: true })!] as const; };
/** the camera is there, or it is clear that there will never be one */
const camera = async () => { while (!flat.value && !home.value) await new Promise((r) => setTimeout(r, 80)); return !flat.value; };
type Word = { text: string; c: string; /** where, in metres */ x: number; y: number; tilt: number };
const R = .15, AZ = [-14, 24, -40, 42, 8, -26], RAD = Math.PI / 180;

/** a photo of real balloons with words on them. see: how much of the sky is in it, in metres from top to bottom */
function shoot(list: Word[], az: number, see: number, knot: number, w: number): HTMLCanvasElement {
  const A = air, h = Math.round(w / SHAPE), n = still(), a = az * RAD, e = new Vector3(Math.cos(a), 0, Math.sin(a)), f = new Vector3(Math.sin(a), 0, -Math.cos(a)), rnd = random(Math.round(az) + 90), L = A.loose.list, T = A.threads.list, was = [L.splice(0), T.splice(0)] as const;
  const at = (x: number, y: number, z = 0) => new Vector3(x * e.x + f.x * z, y, x * e.z + f.z * z), all = list.map((q) => { const c = document.createElement("canvas"); c.width = c.height = 512; ink(c, q.text); const t = new CanvasTexture(c); t.colorSpace = NoColorSpace; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 4; const m = new Nears(t, 1, 56, 60); m.u.uWhite.value = 3.4; m.u.uRich.value = .42; m.list.push(near({ c: q.c, r: R, ink: 1, turn: -a, at: at(q.x, q.y), up: new Vector3(q.tilt * e.x, 1, q.tilt * e.z).normalize() })); m.update(); A.scene.add(m.mesh); return { m, t }; });
  try {
    n.palace = n.bunch = false; n.view = { az, el: 3, x: 0, y: -.015, z: 0, w: .01, h: see * .90, fov: 36, room: 0, roll: 0 };
    for (let i = 0; i < 9; i++) { const z = 2.2 + rnd() * 7, p = at((rnd() * 2 - 1) * (.18 + z * .20), (rnd() * 2 - 1) * (.2 + z * .30), z); L.push({ x: p.x, y: p.y, z: p.z, r: .13 + .04 * rnd(), c: rgb(COLOURS[Math.floor(rnd() * COLOURS.length)]), ax: (rnd() - .5) * .3, ay: 1, az: 0 }); }
    for (const { m } of all) { const b = m.list[0], neck = new Vector3(0, -1.47, 0).applyMatrix4(Nears.matrix(b)), to = at(0, knot); T.push({ a: neck, b: to, sag: .004, w: .0014, c: [.95, .92, .86] } satisfies Thread); }
    return A.snap(n, [A.loose.mesh, A.threads.mesh, ...all.map((q) => q.m.mesh)], w, h);
  } finally { for (const { m, t } of all) { A.scene.remove(m.mesh); m.mesh.geometry.dispose(); t.dispose(); } L.splice(0, L.length, ...was[0]); T.splice(0, T.length, ...was[1]); }
}
/** the same without depth: a drawn balloon in front of the painted sky */
async function draw(list: Word[], az: number, see: number, w: number) {
  const h = Math.round(w / SHAPE), [c, g] = paper(w, h), k = h / see, s = await sky("day", [.30 + ((az + 60) / 100) * .3, .10, .16, .16 * (4096 / 1741) / SHAPE], w).catch(() => null); if (s) g.drawImage(s, 0, 0, w, h); else { g.fillStyle = "#8cc4ee"; g.fillRect(0, 0, w, h); }
  for (const q of list) { const x = w / 2 + q.x * k, y = h / 2 - q.y * k, r = R * k; g.save(); g.translate(x, y); g.rotate(q.tilt); g.strokeStyle = "#fff6e4"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, r * 1.45); g.lineTo(0, h); g.stroke(); g.fillStyle = q.c; g.beginPath(); g.moveTo(-r * .10, r * 1.48); g.lineTo(0, r * 1.2); g.lineTo(r * .10, r * 1.48); g.fill(); g.beginPath(); g.moveTo(0, -r * 1.22); g.bezierCurveTo(r * 1.32, -r * 1.22, r * 1.24, r * .55, 0, r * 1.34); g.bezierCurveTo(-r * 1.24, r * .55, -r * 1.32, -r * 1.22, 0, -r * 1.22); g.fill(); g.fillStyle = "#ffffff80"; g.beginPath(); g.ellipse(-r * .45, -r * .62, r * .16, r * .28, .5, 0, 7); g.fill(); const t = document.createElement("canvas"); t.width = t.height = 512; ink(t, q.text); const i = paper(512, 512), d = t.getContext("2d")!.getImageData(0, 0, 512, 512); for (let o = 0; o < d.data.length; o += 4) { d.data[o + 3] = d.data[o]; d.data[o] = d.data[o + 1] = d.data[o + 2] = 255; } i[1].putImageData(d, 0, 0); g.drawImage(i[0], -r, -r, 2 * r, 2 * r); g.restore(); } return c;
}
const picture = async (list: Word[], az: number, see: number, knot: number, w: number) => { await document.fonts.load("40px Kalam").catch(() => {}); if (await camera()) try { return shoot(list, az, see, knot, w); } catch { /* then it is drawn */ } return draw(list, az, see, w); };
/** one thing to say, on one balloon. i: which of the six */
export const worded = (text: string, i: number, w = 640) => picture([{ text: text || " ", c: COLOURS[[0, 3, 2, 7, 1, 4][i % 6]], x: 0, y: .012, tilt: [.04, -.05, .03, -.03, .05, -.04][i % 6] }], AZ[i % 6], .575, -.7, w);
/** two balloons on one knot, with a name on each */
export const pair = (a: string, b: string, w = 720) => picture([{ text: b, c: "#F7468A", x: -.142, y: .085, tilt: -.13 }, { text: a, c: "#2F86E4", x: .142, y: .025, tilt: .13 }], -14, .93, -.36, w);

/** a small photo, printed large. In fine dots of three colours, the way stamps are printed: that hides how small it was */
export async function printed(b: Blob, w = 640): Promise<HTMLCanvasElement> {
  const im = await decode(b), W = Math.round(w), H = Math.round((w * im.height) / im.width); let src: CanvasImageSource = im, sw = im.width;
  // in small steps it stays smooth
  while (sw * 1.6 < W) { const k = sw * 1.5, [c, g] = paper(k, (k * im.height) / im.width); g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, c.width, c.height); src = c; sw = c.width; }
  const [c, g] = paper(W, H); g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, W, H); if ("close" in im) im.close(); const d = g.getImageData(0, 0, W, H), p = d.data, q = (2 * Math.PI) / (W / 176), T = [15, 75, 45].map((v) => [Math.cos(v * RAD) * q, Math.sin(v * RAD) * q]), rnd = random(9), hiss = Float32Array.from({ length: 4096 }, () => (rnd() - .5) * 9);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const z = hiss[(x * 7 + y * 131 + ((x * y) >> 3)) & 4095]; for (let k = 0; k < 3; k++) { const v = p[i + k], [s, t] = T[k], dot = Math.cos(x * s + y * t) + Math.cos(x * t - y * s); p[i + k] = 6 + v * .985 + dot * 7.5 * (1 - (v / 255) ** 3) * (.35 + .65 * Math.min(1, v / 90)) + z; } }
  g.putImageData(d, 0, 0); return c;
}
export const blobOf = (c: HTMLCanvasElement, q = .92) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/webp", q));
