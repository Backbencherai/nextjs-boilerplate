import type { Texture } from "three";
import { LAST, letter as LETTER, reel, wall } from "../content";
import { file } from "../engine/assets";
import { make } from "../engine/make";
import type { Stage } from "../engine/stage";
import { gray, tex } from "../engine/tex";
import { paint } from "../scenes/cards";
import { Count } from "../scenes/count";
import { Dance } from "../scenes/dance";
import { four } from "../scenes/four";
import { Jewel } from "../scenes/jewel";
import { Night } from "../scenes/night";
import { Portrait } from "../scenes/portrait";
import { Heart } from "./heart";
import { Laugh } from "../scenes/laugh";
import { lay } from "../scenes/letter";
import { GLASS, Vessel } from "../scenes/vessel";
import { Write } from "../scenes/write";
import { VEINS } from "../shape/veins";
import type { Act } from "./act";
import { Gallery } from "../home/gallery";
import { Plate } from "../home/plate";
import { deep, photos } from "../photos";
import { LONG } from "../shape/frame";

/* Everything the film needs, one piece after the other. Each piece is only made once, however often it is asked for. */
const once = <T>(f: () => Promise<T>) => { let p: Promise<T> | null = null; return () => (p ??= f()); };
export const fonts = once(async () => { await Promise.all([["Rozha One", "rozha"], ["Kalam", "kalam"]].map(async ([n, u]) => { try { if ((await document.fonts.load(`400 40px "${n}"`)).length) return; const f = new FontFace(n, await (await file(`/fonts/${u}.woff2`)).arrayBuffer()); document.fonts.add(await f.load()); } catch { /* another font is used */ } })); });
export type Name = "vein" | "count" | "laugh" | "lung" | "dance" | "write" | "aorta";
export class Set {
  constructor(private stage: Stage) {}
  private words = once(() => gray("/art/words.webp")); private door = once(() => make("door"));
  private pano = (n: string) => tex(`/art/${n}.webp`, { color: false, sharp: 4 });
  private photo = (n: string): Promise<Texture | undefined> => tex(`/photos/${n}.webp`, { color: false, sharp: 4 }).catch(() => undefined);
  heart = once(async () => { const dark = file("/art/heart.shade").then(async (b) => new Uint8Array(await b.arrayBuffer())).catch(() => undefined), [heart, words, lid] = await Promise.all([dark.then((d) => make("heart", d)), this.words(), this.photo("lid")]); return new Jewel(this.stage, { heart, words, lid }); });
  all = once(async () => { const [j, frame, photo, wire, when] = await Promise.all([this.heart(), make("frame"), this.photo(LAST.photo), this.flat(LAST.wire), this.flat(LAST.when)]), parts = deep(LAST.photo), behind = parts ? await this.photo(`${LAST.photo}-d`) : undefined; return new Heart(j, new Portrait(j.light, { frame, photo, deep: behind, parts, wire, when, heart: LAST.heart })); });
  /** the evening behind the last picture: only our own heart has one */
  night = once(async () => { const h = await this.all(), P = h.portrait, photo = P.u.uPhoto.value, behind = P.u.uDeep.value, parts = deep(LAST.photo); if (!P.on || !photo || !behind || parts < 5) return null; const place = await tex(`/photos/${LAST.photo}-n.webp`, { color: false, mips: false }).catch(() => null); if (!place) return null; const n = new Night(h.j.light, { photo, deep: behind, parts, place, size: P.pic, eye: 6.2 }); h.j.scene.add(n.group); return n; });
  /** the frame at home, with everything that hangs in it */
  gallery = once(async () => { const [h, m] = await Promise.all([this.all(), make("long")]); return new Gallery(h, new Portrait(h.j.light, { frame: m, pic: LONG }), photos); });
  /** the gold plate for two names */
  plate = once(async () => { const [h, m] = await Promise.all([this.all(), make("leaf"), fonts()]); return new Plate(h, m); });
  private flat = (n: string): Promise<Texture | undefined> => tex(`/photos/${n}.webp`, { color: false, mips: true, sharp: 4 }).catch(() => undefined);
  private pipe = (name: "vein" | "lung" | "aorta") => once(async () => { const [model, words, j] = await Promise.all([make(name), this.words(), this.heart()]), v = VEINS[name]; return new Vessel(this.stage, { model, words, env: j.env.texture, len: v.len, bend: v.bend, from: name === "lung" ? GLASS.blue : name === "vein" ? GLASS.vein : GLASS.red, to: name === "vein" ? GLASS.vein : GLASS.red, change: [.34, .66], opens: name === "lung" ? .55 : .42 }); });
  readonly acts: Record<Name, () => Promise<Act>> = {
    vein: this.pipe("vein"), lung: this.pipe("lung"), aorta: this.pipe("aorta"),
    count: once(async () => { const [pano, door, drum, words] = await Promise.all([this.pano("ruby"), this.door(), make("drum"), this.words(), fonts()]); return new Count(this.stage, { pano, door, drum, words }); }),
    laugh: once(async () => { const [pano, door, m, sheet] = await Promise.all([this.pano("pearl"), this.door(), make("reel"), fonts().then(() => paint(reel))]); return new Laugh(this.stage, { pano, door, reel: m, sheet }); }),
    dance: once(async () => { const [pano, door, dancers, photos] = await Promise.all([this.pano("mirror"), this.door(), make("dancers"), four(wall)]); return new Dance(this.stage, { pano, door, dancers, photos }); }),
    write: once(async () => { const { lines, spot } = lay(LETTER), [pano, door, desk, photo] = await Promise.all([this.pano("rose"), this.door(), make("desk"), LETTER.photo ? this.photo(LETTER.photo) : undefined]); return new Write(this.stage, { pano, door, desk, photo: photo ?? null, lines, spot }); }),
  };
}
