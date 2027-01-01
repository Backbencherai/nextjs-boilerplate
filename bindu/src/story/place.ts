import { CatmullRomCurve3, Vector3, type Mesh } from "three";
import { crop, photo, ratio } from "../photos";
import { bitmap } from "../engine/assets";
import { Block, drawn } from "../world/things";
import type { Table } from "../world/world";
import type { Cue, Say } from "./opening";
import type { Puppet } from "./puppet";
import { MOOD, type Mood } from "./mood";
import type { Crew } from "./view";
import type { Script } from "./script";

/** what every place on the way can use */
export type Set_ = { t: Table; p: Puppet; crew: Crew; say: Say; cue: Cue; aspect: () => number; /** which names this film is about, and how hers is written in wood */ names: () => { me: string; you: string; sign: string }; /** how finely the carpenter works */ fine: number };
/** the floor of all places lies behind the first world; one goes from left to right, as one turns the pages of a book */
export const LANE = -190, FAR = 170;

/* A place where the dot tries to belong. It builds itself when the dot arrives. */
export abstract class Place {
  /** seconds since it began to build itself */ readonly clock = { value: -99 }; readonly o: Vector3; private seen_: (() => void)[] = []; private gone_: (() => void)[] = []; loaded = false; ready: Promise<void> | null = null; /** how long this picture lasts */ step = 1 / 60;
  constructor(readonly s: Set_, readonly i: number) { this.o = new Vector3(i * FAR, 0, LANE); }
  get tall() { return this.s.aspect() < .9; }
  get wide() { return this.s.aspect() > 1.25; }
  /** everything is carved and painted (once) */
  load() { return (this.ready ??= this.make().then(() => { this.loaded = true; this.show(false); })); }
  protected abstract make(): Promise<void>;
  /** the paper on the floor. From which sheet on it may use them */
  abstract papers(from: number): void;
  /** what happens here, until she wants to go on */
  abstract play(): Script;
  /** before the dot leaves */
  leave?(): void;
  tick(_dt: number) {}
  /** a finger has touched the picture (-1 to 1). "drag": it has taken hold of something here; "tap": it has set something off */
  down?(x: number, y: number): "drag" | "tap" | false; move?(x: number, y: number): void; up?(): void;
  /** somebody has pressed a key instead of touching anything. true: that did something here */
  key?(): boolean;
  show(on: boolean) { for (const f of on ? this.seen_ : this.gone_) f(); }
  /** every single piece of it */ readonly bits: Mesh[] = [];
  /** these belong to this place: they are seen only while it is */
  protected own(...l: { mesh: Mesh; cast?: Mesh; feet?: Mesh }[]) { for (const m of l) for (const k of [m.mesh, m.cast, m.feet]) if (k) { this.bits.push(k); this.seen_.push(() => (k.visible = true)); this.gone_.push(() => (k.visible = false)); } }
  /** local to world */
  at(x: number, y: number, z: number) { return new Vector3(this.o.x + x, y, this.o.z + z); }
  /** the light here */
  mood: Mood = MOOD.day;
}
/** a photo as a print: cream paper around it, and a few words below, written by hand. wide: how many dots */
export async function print(id: string, o: { w: number; h: number; px?: number; note?: string | null; margin?: number; foot?: number }) {
  const { w, h, px = 72, margin = .45, foot = 1.5 } = o, note = o.note === undefined ? photo(id).note : o.note, im = await bitmap(`/photos/${id}.webp`, false), pw = w - margin * 2, ph = h - margin - (note ? foot : margin);
  const t = drawn(w * px, h * px, (g) => { g.scale(px, px); g.fillStyle = "#f7f0e2"; g.fillRect(0, 0, w, h); const [x, y, cw, ch] = crop(id, pw / ph); g.imageSmoothingQuality = "high"; g.drawImage(im, x * im.width, y * im.height, cw * im.width, ch * im.height, margin, margin, pw, ph); if (note) { g.fillStyle = "#3a2a22"; g.textAlign = "center"; g.textBaseline = "middle"; let s = Math.min(.86, foot * .56); g.font = `${s}px Mansalva`; const m = g.measureText(note).width; if (m > pw) { s *= pw / m; g.font = `${s}px Mansalva`; } g.fillText(note, w / 2, h - foot * .5); } }); im.close(); return t;
}
/** the size of a print whose photo is not cut: so large that it has this area */
export function size(id: string, area: number, note = true, margin = .45, foot = 1.5) { const r = Math.min(1.62, ratio(id)), h = Math.sqrt(area / r), w = h * r; return { w: w + margin * 2, h: h + margin + (note ? foot : margin) }; }
export async function block(s: Set_, id: string, area: number, o: { note?: string | null; px?: number } = {}) { const z = size(id, area, o.note !== null), b = new Block(s.t.shared, z.w, z.h); b.pic.value = await print(id, { ...z, ...o }); s.t.add(b); return b; }
export const line = (...p: [number, number, number][]) => new CatmullRomCurve3(p.map((q) => new Vector3(...q)), false, "centripetal");
/** it has dropped in and gives way a little: 0 before it, 1 when it stands. For things that come from above */
export const dropped = (t: number, T = .5) => { if (t <= 0) return { y: 1, s: 0, on: t > -T }; const d = Math.exp(-t * 9) * Math.cos(t * 30) * .12; return { y: 0, s: d, on: true }; };
