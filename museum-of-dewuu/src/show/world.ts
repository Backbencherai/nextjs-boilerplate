import { Vector3, type Mesh } from "three";
import { carved, mirrored, works as texts, museum, type Work as Text } from "../content";
import { Stage } from "../engine/stage";
import { Dust } from "../rooms/dust";
import { crop, lanterns } from "../photos";
import { Curtain } from "../rooms/curtain";
import { Empty } from "../rooms/empty";
import { CUP, Flames, STAND, turned } from "../rooms/flames";
import { Gallery } from "../rooms/gallery";
import { Title } from "../rooms/letters3d";
import { Lake } from "../rooms/lake";
import { tex } from "../engine/tex";
import { Magic } from "../rooms/magic";
import { Rotunda, TILES } from "../rooms/rotunda";
import { Work } from "../rooms/works";

/** left, top, right, bottom */
export type Free = [number, number, number, number];

/** everything that stands in the long gallery */
export class World {
  readonly stage: Stage;
  readonly gallery: Gallery;
  readonly title: Title;
  readonly dust: Dust;
  /** two, so that one can fade while the next begins */
  readonly magic: [Magic, Magic];
  /** the pictures, bay by bay */
  readonly hung: { text: Text; works: Work[] }[] = [];
  /** the domed room at the end, and the curtain in front of it */
  readonly dome: Rotunda;
  readonly curtain: Curtain;
  /** one big flame and eight small ones on the walls */
  readonly wick: Flames;
  readonly stand: Mesh;
  readonly cups: Mesh;
  /** the last room, and the lake behind it */
  readonly empty: Empty;
  readonly lake: Lake;
  /** the hall and its pictures are there */
  ready = false;
  /** the last room and the lake are there */
  late = false;
  /** the part of the screen that the label with this name leaves free, in pixels */
  free: (id: string) => Free | null = () => null;
  private letters: Promise<void>;

  /** short: a museum without the domed room */
  constructor(canvas: HTMLCanvasElement, readonly texts_ = texts, word = museum.word, sign = museum.sign, readonly short = false) {
    this.stage = new Stage(canvas);
    this.gallery = new Gallery(this.stage);
    this.gallery.build.value = -1;
    this.gallery.moon.value = 0;
    this.gallery.drop.fill(0);
    this.title = new Title(this.stage, this.gallery);
    this.dust = new Dust(this.stage);
    this.magic = [new Magic(this.stage), new Magic(this.stage)];
    this.dome = new Rotunda(this.stage);
    this.curtain = new Curtain(this.stage, this.gallery.moon, -this.gallery.length - 0.12);
    this.curtain.mesh.visible = false;
    const wall = Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * (Math.PI / 4); return [Math.sin(a) * 4.3, 2.36, -Math.cos(a) * 4.3] as [number, number, number]; });
    this.wick = new Flames(this.stage, [[0, 1.305, 0, 0.17], ...wall.map((p) => [...p, 0.10] as [number, number, number, number])]);
    this.stand = turned(this.stage, STAND, [[0, 0, 0]], this.dome);
    this.cups = turned(this.stage, CUP, wall, this.dome);
    this.stand.visible = this.cups.visible = false;
    this.dome.group.add(this.stand, this.cups, this.wick.mesh);
    this.empty = new Empty(this.stage);
    this.lake = new Lake(this.stage);
    this.letters = this.title.load(word, sign);
  }

  /** enough to play the first seconds in the dark */
  async first() { await this.letters; }

  /** the palace and its pictures */
  async rest() {
    const { gallery, stage } = this;
    await Promise.all([this.letters, gallery.load()]);
    this.texts_.forEach((text, bay) => {
      const works = text.hang.map((h) => new Work({ ...h, bay }, gallery, stage));
      for (const w of works) { w.fly = 0; gallery.group.add(w.group); }
      this.hung.push({ text, works });
    });
    gallery.reflect();
    await gallery.warm();
    this.ready = true;
    void tex("/art/feather.webp").then((t) => this.magic.forEach((m) => m.feather(t))).catch(() => {});
    // the first pictures are there when the frames fly in, the others follow while she walks
    for (const { works, text } of this.hung) {
      await Promise.all(works.map((w) => w.load().catch(() => {})));
      if (text.flip) await works[0].album(text.flip).catch(() => {});
    }
  }

  /** the room at the end of the hall; it comes while she walks through the hall */
  async domed() {
    const at = new Vector3(0, 0, -this.gallery.length - 5.12);
    await this.dome.load(carved.map((photo, i) => ({ side: i < 4 ? i : i + 1, photo, crop: crop(photo, 0.829) })), { photo: mirrored, crop: crop(mirrored, TILES[0] / TILES[1]) }, at);
    this.dome.group.visible = true;
    await this.stage.gl.compileAsync(this.stage.scene, this.stage.cam);
    this.dome.group.visible = false;
  }

  async night() {
    await Promise.all([this.empty.load(), this.lake.load(lanterns)]);
    const { stage, empty, lake } = this;
    empty.group.visible = lake.group.visible = true;
    await stage.gl.compileAsync(stage.scene, stage.cam);
    empty.group.visible = lake.group.visible = false;
    this.late = true;
  }

  resize() { this.stage.resize(innerWidth, innerHeight); }

  /** the same as parts of the screen, and how far its middle lies to the right of and above the middle of the screen */
  room(...ids: string[]) {
    const { cssW: W, cssH: H } = this.stage, or: Free = W / H < 0.85 ? [W * 0.05, H * 0.08, W * 0.95, H * 0.70] : [W * 0.05, H * 0.075, W * 0.62, H * 0.95];
    const all = ids.map((id) => this.free(id) ?? or), x0 = Math.max(...all.map((f) => f[0])), y0 = Math.max(...all.map((f) => f[1])), x1 = Math.min(...all.map((f) => f[2])), y1 = Math.min(...all.map((f) => f[3]));
    return { w: Math.max(0.24, (x1 - x0) / W), h: Math.max(0.24, (y1 - y0) / H), sx: (x0 + x1) / W - 1, sy: 1 - (y0 + y1) / H };
  }

  draw() {
    const { gallery, stage } = this;
    gallery.update();
    for (const { works } of this.hung) for (const w of works) w.update();
    this.dust.update();
    stage.draw();
  }
}

export const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
