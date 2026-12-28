import { near } from "../bunch/near";
import { decode, file } from "../engine/assets";
import type { Name } from "../sky/mood";
import { still } from "../story/air";
import { air, flat, home } from "./director";

/* Pictures of our own things: the palace under its balloons, one balloon, a strip of sky. The palace and the balloons are
   photographed right here by the camera of the flight, so they always have the colours of this house. */
const blob = (c: HTMLCanvasElement, type = "image/webp", q = .9) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), type, q));
const kept = new Map<string, Promise<HTMLCanvasElement | null>>(), urls = new Map<string, Promise<string>>();
const once = (key: string, make: () => HTMLCanvasElement | null) => { let p = kept.get(key); if (!p) kept.set(key, (p = (async () => { for (let i = 0; i < 90 && !flat.value && !home.value; i++) await new Promise((r) => setTimeout(r, 100)); if (flat.value || !home.value) return null; await new Promise((r) => setTimeout(r, 0)); try { return make(); } catch { return null; } })())); return p; };
/** the same picture, taken before, for devices that cannot take it */
const painted = async (h: number) => { try { const b = await decode(await file("/art/house.webp")), c = document.createElement("canvas"), g = c.getContext("2d")!; c.height = h; c.width = Math.round(h * .52); g.imageSmoothingQuality = "high"; g.drawImage(b, 0, 0, c.width, h); if ("close" in b) b.close(); return c; } catch { return null; } };
/** the whole house with its heart of balloons, on nothing. h: how tall */
export const house = async (h = 1100, mood: Name = "day") => (await taken(h, mood)) ?? painted(h);
const taken = (h: number, mood: Name) => once(`house${h}${mood}`, () => { const n = still(), A = air; n.a = n.b = A.sky.has(mood) ? mood : "day"; n.moon = n.lit = n.a === "night" ? 1 : 0; n.heart = 1; n.view = { az: -13, el: 3, x: .35, y: 11.1, z: 0, w: 14.2, h: 29.6, fov: 26, room: 0, roll: 0 }; return A.cut(n, [A.palace.group, A.ropes.mesh, A.island.mesh, A.bunch.group], Math.round(h * .52), h); });
/** one balloon, full, on nothing */
export const balloon = (c = "#E4173A", h = 420) => once(`one${c}${h}`, () => { const A = air, n = still(), L = A.nears.list, was = L.splice(0); try { n.palace = n.bunch = false; n.view = { az: 0, el: 2, x: 0, y: -.026, z: 0, w: .30, h: .385, fov: 24, room: 0, roll: 0 }; L.push(near({ c, r: .15, turn: .3 })); return A.cut(n, [A.nears.mesh], Math.round(h * .80), h); } finally { L.splice(0, L.length, ...was); } });
/** an address for <img>, or "" when this device cannot take the picture */
export function address(key: string, p: Promise<HTMLCanvasElement | null>): Promise<string> { let u = urls.get(key); if (!u) urls.set(key, (u = p.then(async (c) => (c ? URL.createObjectURL(await blob(c)) : "")).catch(() => ""))); return u; }
export const houseUrl = (h = 700) => address(`house${h}`, house(h)), balloonUrl = (c: string, h = 300) => address(`one${c}${h}`, balloon(c, h));
/** when the house has got other colours, its pictures are not right any more */
export function again() { kept.clear(); for (const [k, p] of urls) if (!k.startsWith("sky")) { void p.then((u) => u && URL.revokeObjectURL(u)); urls.delete(k); } }

/** a piece of the painted sky: x, y, w, h in parts of the whole panorama */
export async function sky(mood: Name, [x, y, w, h]: [number, number, number, number], wide: number): Promise<HTMLCanvasElement> {
  const b = await decode(await file(`/sky/${mood}.webp`)), c = document.createElement("canvas"); c.width = wide; c.height = Math.round((wide * h * b.height) / (w * b.width)); const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(b, x * b.width, y * b.height, w * b.width, h * b.height, 0, 0, c.width, c.height); if ("close" in b) b.close(); return c;
}
/** what one sees through the arches */
export function strip(mood: Name): Promise<string> { const k = `sky${mood}`; let u = urls.get(k); if (!u) { urls.set(k, (u = sky(mood, [.30, .27, .40, .40], 1280).then(async (c) => URL.createObjectURL(await blob(c, "image/webp", .84))))); u.catch(() => urls.delete(k)); } return u; }
