import type { Flower, Scene } from "../flower/engine";
import { TOTAL } from "../flower/words";
import { loadImage } from "../asset";
import { STEP, readSheet, sorted, writeGod, writeHalo } from "./lay";
import { EACH, Flock } from "./flock";
import { AURA_FS, CARD_FS, CARD_VS, CLOUD_FS, DROP_FS, EARTH_FS, FULL2_VS, GLASS_FS, IRIS_FS, PASS_FS, PLANE_VS, SPACE_FS, TEXT_FS, TEXT_VS, TRAIL_FS } from "./glsl";
import { DUST_FS, DUST_VS, FLAT_VS, GATE_FS, GATE_VS, LEAF_FS, LEAF_VS, PETAL_FS, PETAL_VS, PUFF_FS, RAYS_FS, SEA_FS } from "./gate.glsl";
import { CLOUDS, EYE, EYES, FACE, SEED, SUN } from "./marks";
import { Air, Gate } from "./gate";
import { wayUp, type Way } from "./climb";
import type { Ground } from "./ground";

/* ──────────────────────────────────────────────────────────────
   Before the flower: a golden gate opens, 22,000 words come out of
   it, and on the way up through the clouds they become the gods,
   until all of them sit together. The camera falls into Vishnu's
   eyes, the two of them are in them; a tear runs down his cheek,
   everybody's tears become one, and it falls through the universe
   down to a garden. A timeline moves `s`; every frame just draws it.
   ────────────────────────────────────────────────────────────── */

/** in the order they take their seats: Ganesha always first, Vishnu last. The relief sheet is in the same order. */
export const GODS = ["ganesha", "brahma", "saraswati", "shiva", "durga", "kartikeya", "ramsita", "radhakrishna", "lakshmi", "hanuman", "vishnu"] as const;
export type God = (typeof GODS)[number];
export type Seat = { x: number; y: number; z: number; h: number };
type V4 = [number, number, number, number];

const T15 = Math.tan((30 * Math.PI) / 360);
/** at the start the picture is ten units high */
const D0 = 10 / (2 * T15);
const ASP = 2 / 3;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => k * k * (3 - 2 * k);
/** how tall one of his tears is, in card heights */
const TEAR = 0.0112;
/** how long the tunnel of words behind the gate is */
const TUNNEL = 46;

/** Where everybody sits. Upright they are around him, sideways they are his court on both sides.
    x, y, how near, how tall; nobody covers anybody's face, and the lowest part stays free for one line of text. */
const seat = (x: number, y: number, z: number, h: number): Seat => ({ x, y, z, h });
const TALL: Record<God, Seat> = {
  vishnu: seat(0, 0.62, 0.6, 3.9),
  brahma: seat(-1.48, 3.62, -1.2, 1.98),
  durga: seat(0, 3.86, -1.6, 1.86),
  shiva: seat(1.48, 3.62, -1.2, 1.98),
  saraswati: seat(-1.62, 1.86, -0.6, 1.62),
  lakshmi: seat(1.62, 1.86, -0.6, 1.62),
  radhakrishna: seat(-1.5, -1.82, 0.8, 1.86),
  ramsita: seat(1.5, -1.82, 0.8, 1.86),
  hanuman: seat(0, -2.52, 1.4, 2.0),
  ganesha: seat(-1.4, -3.36, 1.5, 1.72),
  kartikeya: seat(1.4, -3.36, 1.5, 1.72),
};
const WIDE: Record<God, Seat> = {
  vishnu: seat(0, 0.72, 0.6, 6.5),
  brahma: seat(-3.2, 2.35, -1.6, 3.3),
  shiva: seat(3.2, 2.35, -1.6, 3.3),
  saraswati: seat(-5.5, 2.1, -1.6, 3.2),
  durga: seat(5.5, 2.1, -1.6, 3.3),
  lakshmi: seat(2.95, -1.1, 0.6, 3.5),
  hanuman: seat(-2.95, -1.1, 0.9, 3.6),
  radhakrishna: seat(5.15, -1.5, 0.7, 3.5),
  ramsita: seat(-5.15, -1.5, 0.7, 3.5),
  ganesha: seat(-7.25, -0.7, 0, 3.2),
  kartikeya: seat(7.25, -0.7, 0, 3.2),
};
/** a tablet held upright, or a nearly square window */
const MIDDLE: Record<God, Seat> = {
  vishnu: seat(0, 0.6, 0.6, 4.7),
  brahma: seat(-2.35, 3.25, -1.4, 2.5),
  durga: seat(0, 4.1, -2.4, 1.56),
  shiva: seat(2.35, 3.25, -1.4, 2.5),
  saraswati: seat(-2.6, 0.95, -0.4, 2.4),
  lakshmi: seat(2.6, 0.95, -0.4, 2.4),
  radhakrishna: seat(-2.4, -1.19, 0.6, 2.32),
  ramsita: seat(2.4, -1.19, 0.6, 2.32),
  hanuman: seat(0, -2.75, 1.4, 2.5),
  ganesha: seat(-2.05, -3.07, 1.7, 1.82),
  kartikeya: seat(2.05, -3.07, 1.7, 1.82),
};

/** things it falls past: when, for how long, how far to the side, how big, how it leans, how round its edge is, how solid it is */
const PASSES = [
  { name: "galaxy", at: 1.3, span: 1.25, x: 0.4, size: 0.98, turn: 0.35, edge: 0, solid: 0.04, light: 1.15 },
  { name: "saturn", at: 2.4, span: 0.95, x: -0.5, size: 0.74, turn: -0.12, edge: 0, solid: 0.25, light: 1.4 },
  { name: "moon", at: 3.2, span: 0.8, x: 0.58, size: 0.5, turn: 0, edge: 0.93, solid: 0.04, light: 1.4 },
] as const;

/** what part of the world the close picture shows */
const RAD = Math.PI / 180;
export const HERE = { w: 48, e: 100, s: 2, n: 41 };
/** Gujarat */
const HOME = { lon: 72.2, lat: 22.3 };

/** the pictures the first minute can't do without, and those that make it richer */
const FIRST = ["gate", "gatedepth", "dusk", "sea", ...CLOUDS, "mist", "palace", "diya", "halo", ...GODS, "depth", "nebula", "face", "eye"] as const;
const CUT: string[] = ["face", "eye", "seed", "gate", ...CLOUDS, "mist", "palace", "diya", "halo"];
const LATER = ["day", "night", "india", "galaxy", "saturn", "moon", "land", "seed", "soil"] as const;

type Prog = ReturnType<Flower["kit"]["prog"]>;
type Bank = Record<string, HTMLImageElement | null>;
export type Pic = { img: HTMLImageElement; crop: V4 };

export class Heaven implements Scene {
  alone = true;
  s = {
    sky: 0,
    // the gate: there (0…1), the night around it, whether it moves with her hand, how far its doors are open, the light behind them, how far we have flown in
    gate: 0,
    world: 0,
    live: 0,
    open: 0,
    shine: 1,
    go: 0,
    // the tunnel of words behind it: how visible, how far we are in it
    swarm: 0,
    tun: 0,
    // the sky up there; Ganesha, who is written first; the way up (0…1); petals
    heaven: 0,
    first: 0,
    rise: 1,
    bless: 0,
    build: 0, // everybody around Vishnu
    aura: 0,
    zoom: 0, // from all of them (0) to his eye (1)
    alive: 0, // words → the living face
    photo: 0, // the two of them in his eyes
    all: 0, // and in everybody's
    wet: 0,
    beat: 0,
    court: 1,
    down: 0, // how far the camera has sunk, in units
    fall: 0,
    speed: 0,
    earth: 0,
    land: 0,
    landZ: 0,
    air: 0,
    airY: 0,
    airL: 1,
    dark: 0,
    // his own two tears: how big they have grown (0…1), how far down his cheek (0…1), the wet line behind them
    tear: 0,
    run: 0,
    trail: 0,
    // everybody's tears: there (0…1), and on their way together (0…1)
    cry: 0,
    flow: 0,
    // the one drop: how visible, where (−1…1 across and up), how big (part of the shorter side), and what it is made of
    drop: 0,
    dropX: 0,
    dropY: 0,
    dropS: 0.1,
    point: 0,
    shake: 0,
    pic: 0,
    heart: 0,
    seed: 0, // water (0) → a seed (1)
    home: 0, // wherever it is (0) → above the hollow in the garden (1)
    drip: 0, // above the hollow (0) → on the ground (1)
  };
  /** everything needed for the first picture is there */
  ready = false;
  time = 0;
  /** the seats for this screen */
  seats: Record<God, Seat> = TALL;
  /** where all of it ends */
  ground: Ground | null = null;
  /** where it begins */
  gate = new Gate(this);
  air = new Air(this);
  /** where her finger is, or how she holds her phone (−1…1) */
  look = { x: 0, y: 0 };
  readonly f: Flower;
  private way: Way | null = null;
  private wayFor = 0;
  private bank: Bank = {};
  private pic: Pic | null = null;
  private words = new Float32Array(TOTAL * STEP);
  private groups: { name: string; first: number; n: number; kind: 0 | 1 }[] = [];
  /** the words that are on their way (flock.ts) */
  private crowds = new Map<string, { q: Flock; vao: WebGLVertexArrayObject | null; buf: WebGLBuffer | null }>();
  private p: Record<string, Prog> = {};
  private tex = new Map<string, WebGLTexture>();
  private vaos: WebGLVertexArrayObject[] = [];
  private grid: { vao: WebGLVertexArrayObject; n: number } | null = null;
  private bufs: WebGLBuffer[] = [];
  private gone = false;
  private vp = new Float32Array(16);
  private dist = D0;
  /** where the camera stands when it looks at everybody */
  private cam = { x: 0, y: 0 };

  constructor(f: Flower) {
    this.f = f;
  }

  /* ── getting everybody here ── */

  private async fetch(names: readonly string[]) {
    await Promise.all(
      names.map(async (n) => {
        const img = await loadImage(`/art/heaven/${n}.webp`).catch(() => null);
        if (!this.gone) this.bank[n] = img;
      })
    );
  }
  /** the gods and the sky. Says whether there is anything to show. */
  async load() {
    await this.fetch(FIRST);
    if (this.gone || !this.bank.vishnu || !this.bank.depth) return false;
    const fit = sorted(this.f.aspects);
    let k = 0;
    const put = (name: string, a: number[], kind: 0 | 1) => {
      const n = Math.min(a.length / STEP, TOTAL - k);
      this.words.set(n * STEP === a.length ? a : a.slice(0, n * STEP), k * STEP);
      this.groups.push({ name, first: k, n, kind });
      k += n;
    };
    for (const [i, g] of GODS.entries()) {
      const img = this.bank[g];
      if (!img) continue;
      const main = g === "vishnu";
      put(g, writeGod(readSheet(img), main ? 6000 : 1520, fit, 31 + i * 7, main ? (_x, y) => (y < 0.42 ? 1.5 : 0.9) : (_x, y) => (y < 0.42 ? 1.5 : 0.85)), 0);
      // one at a time, so the light on the first page keeps beating
      await pause();
      if (this.gone) return false;
    }
    put("halo", writeHalo([{ r: 0.232, h: 0.0098 }, { r: 0.262, h: 0.0145 }, { r: 0.298, h: 0.0108 }], fit, 5), 1);
    this.ready = true;
    return true;
  }
  /** everything the tear falls past */
  async more(pic: Pic | null) {
    this.pic = pic;
    await this.fetch(LATER);
    if (this.ground && !this.gone) this.ground.picture = this.bank.soil ?? null;
  }

  /** Put everything on the graphics card and draw every part of the film once, out of sight,
      so that nothing has to be made ready while it plays. Then choose how sharp this phone can draw it. */
  async prime() {
    const f = this.f;
    while (!this.gone && f.ok && (this.warm() || this.ground?.warm())) await pause();
    if (this.gone || !f.ok) return;
    const [own, soil] = [{ ...this.s }, this.ground && { ...this.ground.s }];
    const all = { sky: 1, build: 1, aura: 1, heaven: 1, bless: 1 };
    const scenes: Partial<Heaven["s"]>[] = [
      { ...all, all: 1, cry: 1, flow: 0.5, drop: 1, dropS: 0.4, pic: 0.5, heart: 0.5 },
      { gate: 1, world: 1, open: 0.7, go: 0.45, swarm: 0.6, tun: 20 },
      { ...all, rise: 0.45, build: 0 },
      { ...all, zoom: 1, alive: 1, photo: 1, wet: 1, tear: 1, run: 0.4, trail: 1 },
      { sky: 1, court: 0, fall: 2, speed: 1, earth: 0.6, air: 0.5, drop: 1, heart: 1, seed: 0.5 },
      { sky: 1, court: 0, fall: 1, land: 0.5, home: 1, drop: 1, seed: 1 },
    ];
    let ms = 0;
    // twice: the first time everything is new and the graphics chip is still half asleep, the second time counts
    for (const again of [false, true]) {
      ms = 0;
      for (const [i, x] of scenes.entries()) {
        Object.assign(this.s, own, x);
        const last = i === scenes.length - 1;
        if (this.ground) Object.assign(this.ground.s, { seen: last ? 1 : 0, up: 1, lit: 1, seed: 1, r1: 0.5, r2: 0.3 });
        const t = f.cost();
        if (!last) ms = Math.max(ms, again ? Math.min(t, f.cost()) : t);
        Object.assign(this.s, own);
        if (this.ground) Object.assign(this.ground.s, soil);
        await pause();
        if (this.gone || !f.ok) return;
      }
      // no graphics chip at all: it won't get any faster
      if (ms > 90) break;
    }
    // room to breathe: the whole picture has to be ready well before the next one is due
    if (ms > 13) f.quality(f.pixels * Math.sqrt(13 / ms));
    f.steady = true;
    return ms;
  }

  lost() {
    this.p = {};
    this.tex.clear();
    this.vaos = [];
    this.bufs = [];
    this.grid = null;
    for (const c of this.crowds.values()) c.vao = c.buf = null;
    this.air.lost();
  }
  /** give the memory back: the flower needs it next */
  end() {
    this.gone = true;
    const gl = this.f.kit.gl;
    for (const t of this.tex.values()) gl.deleteTexture(t);
    for (const v of this.vaos) gl.deleteVertexArray(v);
    for (const b of this.bufs) gl.deleteBuffer(b);
    if (this.grid) gl.deleteVertexArray(this.grid.vao);
    for (const c of this.crowds.values()) {
      gl.deleteVertexArray(c.vao);
      gl.deleteBuffer(c.buf);
    }
    this.air.end();
    for (const q of Object.values(this.p)) gl.deleteProgram(q.p);
    this.lost();
    this.bank = {};
    this.f.steady = false;
    this.f.film = 0;
    this.f.scenes = this.f.scenes.filter((x) => x !== this);
  }

  /** a program, made the first time it is needed */
  private get(name: keyof typeof PROGS): Prog {
    return (this.p[name] ??= this.f.kit.prog(...PROGS[name]));
  }
  /** a sheet that can bend */
  sheet() {
    if (this.grid) return this.grid;
    const { gl, buf } = this.f.kit;
    const [NX, NY] = [28, 42];
    const g: number[] = [];
    const ix: number[] = [];
    for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) g.push(x / NX, y / NY);
    for (let y = 0; y < NY; y++)
      for (let x = 0; x < NX; x++) {
        const a = y * (NX + 1) + x;
        ix.push(a, a + NX + 1, a + 1, a + 1, a + NX + 1, a + NX + 2);
      }
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    this.bufs.push(buf(new Float32Array(g)));
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.bufs.push(buf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER));
    gl.bindVertexArray(null);
    return (this.grid = { vao, n: ix.length });
  }
  /** the words, once they are written */
  private fill() {
    const { gl, buf } = this.f.kit;
    const corner = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    const all = buf(this.words);
    this.bufs.push(corner, all);
    this.corner = corner;
    this.vaos = this.groups.map((q) => {
      const v = gl.createVertexArray()!;
      gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, corner);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, all);
      for (const [loc, off] of [
        [1, 0],
        [2, 16],
      ]) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, STEP * 4, q.first * STEP * 4 + off);
        gl.vertexAttribDivisor(loc, 1);
      }
      return v;
    });
    gl.bindVertexArray(null);
  }

  private corner: WebGLBuffer | null = null;

  private crowd(name: string, max: number) {
    let c = this.crowds.get(name);
    if (!c) this.crowds.set(name, (c = { q: new Flock(max, this.f.aspects, 40 + this.crowds.size * 7), vao: null, buf: null }));
    return c.q;
  }
  /** show words that are on their way: all of them, or only those behind somebody, and then those in front */
  private fly(name: string, vp: Float32Array, ink: number, side?: "behind" | "before") {
    const c = this.crowds.get(name);
    if (!c?.q.n || ink < 0.004) return;
    const { gl, bind, atlas, rects } = this.f.kit;
    const q = c.q;
    const [first, n] = side === "behind" ? [0, q.back] : side ? [q.back, q.n - q.back] : [0, q.n];
    const fresh = !c.vao;
    if (!c.vao) {
      c.vao = gl.createVertexArray()!;
      c.buf = gl.createBuffer()!;
      gl.bindVertexArray(c.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.corner);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      for (const loc of [1, 2]) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribDivisor(loc, 1);
      }
    }
    gl.bindVertexArray(c.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, c.buf);
    if (fresh || side !== "before") gl.bufferData(gl.ARRAY_BUFFER, q.data.subarray(0, q.n * EACH), gl.DYNAMIC_DRAW);
    if (!n) return;
    for (const loc of [1, 2]) gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, EACH * 4, (first * EACH + (loc - 1) * 4) * 4);
    const u = this.use("text");
    gl.uniformMatrix4fv(u.uVP, false, vp);
    bind(0, atlas, u.uAtlas);
    bind(1, rects, u.uRects);
    gl.uniform4f(u.uMove, this.time, 0, ink, 2);
    gl.uniform1f(u.uShade, 0.4);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }

  /** a picture, if it came */
  picture(name: string) {
    return this.bank[name] ?? null;
  }
  /** a picture on the graphics card, put there the first time it is needed */
  t(name: string): WebGLTexture | undefined {
    const had = this.tex.get(name);
    if (had) return had;
    const img = name === "us" ? this.pic?.img : this.bank[name];
    if (!img) return undefined;
    const gl = this.f.kit.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    // the gods are cut out with the alpha, and so is everything that hangs in the air
    const cut = (GODS as readonly string[]).includes(name) || CUT.includes(name);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, cut ? 1 : 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const wrap = name === "nebula" || name === "dusk" || name === "sea" ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, name === "day" || name === "night" ? gl.REPEAT : wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    this.tex.set(name, t);
    return t;
  }
  /** make one more thing ready: a program, the words, a picture. False when all are there. */
  private warm() {
    for (const n of Object.keys(PROGS) as (keyof typeof PROGS)[]) if (!this.p[n]) return !!this.get(n);
    if (!this.grid) return !!this.sheet();
    if (this.ready && !this.vaos.length) {
      this.fill();
      return true;
    }
    for (const n of [...Object.keys(this.bank), "us"]) {
      if (n === "soil" || this.tex.has(n) || (n === "us" ? !this.pic : !this.bank[n])) continue;
      this.t(n);
      return true;
    }
    return false;
  }

  /* ── where things are ── */

  /** choose the seats, and make them fit */
  private seat() {
    const a = this.f.aspect;
    if (a >= 1.12) {
      // a wide court, pulled together (or a little apart) to the width there is
      const k = clamp((a * 10) / 16.9, 0.62, 1.12);
      const s = Math.min(1, k * 1.04);
      this.seats = Object.fromEntries(GODS.map((g) => [g, { ...WIDE[g], x: WIDE[g].x * k, h: WIDE[g].h * (g === "vishnu" ? Math.min(1, s * 1.02) : s) }])) as Record<God, Seat>;
      return;
    }
    const [M, w0] = a > 0.62 ? [MIDDLE, 6.95] : [TALL, 4.62];
    const k = (a * 10) / w0;
    const s = Math.min(1, k * 1.02);
    this.seats = Object.fromEntries(GODS.map((g) => [g, { ...M[g], x: M[g].x * Math.min(k, 1.18), h: M[g].h * s }])) as Record<God, Seat>;
  }
  private deep(_h: number) {
    // close to him everything lies flat, so his eyes stay exactly where they are
    return 0.2 * (1 - ease(clamp(this.s.zoom * 1.3)));
  }
  /** a place on his card, in the world */
  private place(u: number, v: number): [number, number, number] {
    const q = this.seats.vishnu;
    return [q.x + (u - 0.5) * ASP * q.h, q.y + (0.5 - v) * q.h, q.z];
  }
  /** a camera that looks at `at` from D away, turned a little; no depth: things are drawn from far to near */
  view(at: number[], D: number, yaw: number, pitch: number, m: Float32Array) {
    const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
    const back = [sy * cp, sp, cy * cp];
    const right = [cy, 0, -sy];
    const up = [-sp * sy, cp, -sp * cy];
    const eye = [at[0] + back[0] * D, at[1] + back[1] * D, at[2] + back[2] * D];
    const d3 = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const fy = 1 / T15;
    const fx = fy / this.f.aspect;
    const w = [-back[0], -back[1], -back[2]];
    for (let c = 0; c < 3; c++) m.set([right[c] * fx, up[c] * fy, 0, w[c]], c * 4);
    m.set([-d3(right, eye) * fx, -d3(up, eye) * fy, 0, -d3(w, eye)], 12);
    return m;
  }
  private aim() {
    const s = this.s;
    const f = this.f;
    this.seat();
    if (!this.way || this.wayFor !== f.aspect) {
      this.wayFor = f.aspect;
      this.way = wayUp(f.aspect, this.seats);
    }
    const q = this.seats.vishnu;
    // a wide screen has room for both of his eyes, a phone for one
    const both = f.aspect > 1.2;
    const [lx, ly, rx, ry] = EYES.vishnu.at[0].concat(EYES.vishnu.at[1]);
    const r = EYES.vishnu.r;
    // it follows the tear a little on its way down
    const [ex, ey, ez] = this.place(both ? (lx + rx) / 2 : rx, (both ? (ly + ry) / 2 : ry) + r * (0.5 + 1.1 * s.tear) + s.run * 0.05);
    // how much of the shorter side one iris fills when the camera is all the way in
    const wide = (r * 2 * q.h) / (both ? 0.25 : 0.36);
    const near = (f.aspect < 1 ? wide / f.aspect : wide) / (2 * T15);
    // on the way up it is closer, and leans towards whoever it passes; at the top it sees everybody
    const up = clamp(s.rise);
    const way = this.way;
    const far = D0 * mix(way.close, 1, ease(clamp((up - 0.55) / 0.45)));
    const cy0 = mix(way.start, 0, up);
    let [sum, side] = [0.0001, 0];
    if (up < 1 && way.lean)
      for (const p of way.steps.values()) {
        const g = Math.exp(-Math.pow((p.y - cy0) / (p.h * 0.62), 2));
        sum += g;
        side += g * p.x;
      }
    const cx = (side / Math.max(sum, 0.35)) * way.lean;
    this.cam = { x: cx, y: cy0 };
    const D = far * Math.pow(near / far, s.zoom);
    const k = clamp((D - near) / (far - near));
    this.dist = D;
    const calm = Math.pow(1 - clamp(s.zoom), 1.5);
    const yaw = (Math.sin(this.time * 0.23) * 0.05 + this.look.x * 0.07 + cx * 0.05) * calm;
    const pitch = (Math.sin(this.time * 0.19 + 1) * 0.018 - this.look.y * 0.035) * calm;
    this.view([mix(ex, cx, k), mix(ey, cy0, k) - s.down, mix(ez, 0, k)], D, yaw, pitch, this.vp);
  }
  /** a place on somebody's card, on the screen (−1…1), and how tall the card is there (part of the height) */
  onScreen(u: number, v: number, q = this.seats.vishnu): [number, number, number] {
    const p = [q.x + (u - 0.5) * ASP * q.h, q.y + (0.5 - v) * q.h, q.z];
    const m = this.vp;
    const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, q.h / T15 / w / 2];
  }

  /* ── drawing ── */

  step(dt: number, x: number, y: number) {
    this.time += dt;
    const k = 1 - Math.exp(-dt * 3);
    this.look.x += (x - this.look.x) * k;
    this.look.y += (y - this.look.y) * k;
  }

  /** when each god is written around Vishnu, within the whole: start, how long, how long one word flies. We come from below, so whoever sits lowest is first. */
  when(i: number): V4 {
    const now = this.s.build * 1.0001;
    if (i === GODS.length - 1) return [0.24, 0.36, 0.17, now];
    const y = this.seats[GODS[i]].y;
    const before = GODS.reduce((n, g, j) => n + (j < GODS.length - 1 && (this.seats[g].y < y - 0.01 || (Math.abs(this.seats[g].y - y) < 0.01 && j < i)) ? 1 : 0), 0);
    return [0.062 * before, 0.17, 0.15, now];
  }
  /** how much of the way up is behind us when that god is there, from the seat to the crown; nothing for those who wait at the top */
  written(g: God): number | null {
    if (!this.way) this.aim();
    const [way, q] = [this.way!, this.way!.steps.get(g)];
    if (!q) return null;
    return clamp((q.y - way.start) / -way.start - 0.02);
  }
  /** where somebody is right now, and how far written: close to us on the way up, and later at the top */
  private here(i: number): { q: Seat; w: V4; up: boolean } {
    const s = this.s;
    const q = s.rise < 1 ? this.way?.steps.get(GODS[i]) : undefined;
    if (q) {
      const V = this.dist * T15;
      const cam = this.cam.y;
      if (q.y + q.h * 0.52 > cam - V * 1.05) {
        if (GODS[i] === "ganesha") return { q, w: [0, 0.55, 0.45, s.first], up: true };
        // the words arrive while he comes into view, but not before we have set off
        const from = Math.max(q.y - q.h * 0.5 - V * 0.98, this.way!.start + 0.12);
        const span = q.h * 0.5 + V * 0.66;
        return { q, w: [from, span * 0.55, span * 0.45, cam], up: true };
      }
    }
    return { q: this.seats[GODS[i]], w: this.when(i), up: false };
  }

  use(name: keyof typeof PROGS) {
    const p = this.get(name);
    this.f.kit.gl.useProgram(p.p);
    return p.u;
  }
  private flat(u: Prog["u"], x: number, y: number, w: number, h: number) {
    const { gl, quad } = this.f.kit;
    gl.uniform4f(u.uAt, x, y, w, h);
    gl.uniform2f(u.uFlat, 1, 1);
    gl.bindVertexArray(quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /** the sky of heaven; or only as much of it as a doorway shows */
  heavenAt(at: [number, number], door?: { vp: Float32Array; at: V4; wide: number }) {
    const s = this.s;
    const up = clamp(s.rise);
    this.air.sky("sea", {
      sun: SUN.sea,
      at,
      show: 0.9 - 0.22 * s.zoom - 0.05 * up,
      light: mix(1.0, 0.92, up),
      glow: (door ? 0.16 : mix(0.34, 0.12, up)) * (1 - 0.5 * s.zoom),
      rays: mix(0.26, 0.34, up),
      stars: 0.75,
      flow: 1,
      seen: door ? 1 : s.heaven,
      door,
    });
  }
  /** where the light stands on the screen: straight ahead behind the gate, behind his head at the top */
  private sun(): [number, number] {
    const q = this.seats.vishnu;
    const up = ease(clamp(this.s.rise));
    return [mix(-this.cam.x * 0.05, 0, up) - this.look.x * 0.05 * (1 - this.s.zoom), mix(0.02, (q.y + q.h * 0.3) / 5, up) + this.s.down / 5];
  }
  /** the words that pour out of the doors */
  sparks(vp: Float32Array, gap: V4, seen: number, D: number) {
    const q = this.crowd("doors", 100);
    const open = ease(clamp(this.s.open * 1.6 - 0.15)) * seen;
    if (open < 0.004) return void (q.n = 0);
    q.doors(vp, this.f.aspect, this.time, { x: gap[0], y: gap[1], tall: gap[2], wide: gap[3], open, run: this.s.tun, D });
    this.fly("doors", vp, 1);
  }
  /** the tunnel of words behind the gate, and the clouds in it */
  tunnel(f: Flower) {
    const s = this.s;
    if (s.swarm < 0.004) return;
    const m = this.ahead;
    m.fill(0);
    [m[0], m[5], m[11]] = [1 / T15 / f.aspect, 1 / T15, -1];
    const wide = Math.max(1.3, Math.min(4.6, 2.7 * f.aspect + 0.2));
    for (let i = 0; i < 7; i++) {
      const z = ((((i / 7) * TUNNEL + s.tun) % TUNNEL) + TUNNEL) % TUNNEL - TUNNEL;
      const w = i * 2.4 + 0.6;
      this.air.puff(i % 3 ? CLOUDS[i % CLOUDS.length] : "mist", m, Math.cos(w) * wide * 2.1, Math.sin(w) * 5.2, z, { h: 1.6, light: 1.15, seen: 0.8 * s.swarm * clamp((z + TUNNEL) / 12), near: 7, flip: i % 2 > 0, shape: 1 + i, haze: clamp(-z / 60, 0, 0.6), air: [1, 0.72, 0.6] });
    }
    const q = this.crowd("tunnel", 168);
    // whoever comes out of the doors, or sits there already, is nearer
    if (s.gate > 0.002) this.crowds.get("doors")?.q.give(q.keep);
    else this.bodies(q.keep);
    q.tunnel(m, f.aspect, this.time, { run: s.tun, wide, tall: 2.9, long: TUNNEL });
    this.fly("tunnel", m, s.swarm);
  }
  private ahead = new Float32Array(16);

  draw(f: Flower) {
    const { gl, bind, tri } = f.kit;
    if (this.ready && !this.vaos.length) this.fill();
    const s = this.s;
    this.aim();
    f.film = Math.max(s.gate > 0.002 ? s.world : 0, s.heaven) * (1 - clamp(s.zoom * 2.5));
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.disable(gl.BLEND);
    const small = Math.min(f.w, f.h);

    // outside the gate there is only the night
    if (s.gate > 0.002 && s.go < 0.985 && this.bank.gate) {
      gl.clearColor(0.016, 0.008, 0.012, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      this.gate.draw(f);
      gl.disable(gl.BLEND);
      return;
    }

    // space
    let u = this.use("space");
    if (s.heaven < 0.999 || !this.bank.sea) {
      bind(0, this.t("nebula"), u.uNeb);
      gl.uniform4f(u.uGo, s.fall, s.speed, this.time, s.sky * (1 - s.dark));
      const gas = this.bank.nebula ? mix(0.5, 0.14, s.court * s.build) : 0;
      gl.uniform4f(u.uSee, f.aspect, 1 + s.zoom * 0.35, this.look.x, gas);
      gl.bindVertexArray(tri);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (s.heaven > 0.002) this.heavenAt(this.sun());

    // what it falls past
    for (const q of PASSES) {
      const k = (s.fall - q.at) / q.span;
      if (k < -1 || k > 1 || !this.bank[q.name]) continue;
      u = this.use("pass");
      const size = q.size * (1 + 0.28 * k) * small;
      bind(0, this.t(q.name), u.uImg);
      gl.uniform4f(u.uTone, q.light * (1 - 0.3 * s.speed) * (1 - s.dark), q.edge, q.solid, q.turn + this.time * 0.012);
      this.flat(u, q.x * (f.aspect > 1 ? 0.8 : 1) * (1 + 0.25 * k), k * (1 + size / f.h) * 1.02, size / f.w, size / f.h);
    }

    if (s.court > 0.002) this.court(f);
    this.tunnel(f);

    if (s.earth > 0.001 && s.earth < 1 && this.bank.day && this.bank.night) {
      // it comes up from below and grows until there is nothing else
      const k = s.earth;
      const r = 0.05 * Math.pow(96, k);
      const y = mix(-0.98, -0.02, ease(clamp(k * 1.35)));
      u = this.use("earth");
      bind(0, this.t("day"), u.uDay);
      bind(1, this.t("night"), u.uNight);
      bind(2, this.t("india") ?? this.t("night"), u.uHere);
      gl.uniform4f(u.uTurnE, (HOME.lon - 26 * (1 - k)) * RAD, HOME.lat * RAD, clamp(k * 9), this.time);
      gl.uniform4f(u.uBox, HERE.w * RAD, HERE.e * RAD, HERE.s * RAD, HERE.n * RAD);
      gl.uniform3f(u.uSun, -0.62, 0.62, -0.28);
      this.flat(u, 0, y, (r * 1.3) / f.aspect, r * 1.3);
    }
    if (s.land > 0.002 && this.bank.land) {
      // straight down on her own coast, asleep
      const img = this.bank.land;
      const z = Math.pow(3.2, s.landZ) * 1.04;
      const ia = img.width / img.height;
      const [kw, kh] = f.aspect > ia ? [1, f.aspect / ia] : [ia / f.aspect, 1];
      u = this.use("pass");
      bind(0, this.t("land"), u.uImg);
      gl.uniform4f(u.uTone, s.land, 3, 0.04, 0);
      this.flat(u, 0, 0, kw * z, kh * z);
    }
    if (s.air > 0.002) {
      u = this.use("cloud");
      gl.uniform4f(u.uAir, s.air, s.airY, f.aspect, s.airL);
      gl.bindVertexArray(tri);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    this.ground?.draw(f);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    this.tears(f);
    this.drop(f, small);
    gl.disable(gl.BLEND);
  }

  /** a tear of water: place, height (pixels), how visible, how pointed, how much it trembles, the photo in it, a heart in it */
  private bead(x: number, y: number, tall: number, seen: number, point: number, shake: number, pic: number, heart: number, seed: number, slim = 0.86) {
    if (seen < 0.003 || tall < 0.5) return;
    const { gl, bind } = this.f.kit;
    const f = this.f;
    const u = this.use("drop");
    bind(0, this.t("nebula"), u.uBack);
    bind(1, this.t("us"), u.uPic);
    const c = this.pic?.crop ?? [0, 0, 1, 1];
    gl.uniform4f(u.uCropP, c[0], c[1], c[2], c[3]);
    gl.uniform4f(u.uBk, 0.5, 0.5 + this.s.fall * 0.045, 0.42, 0.42);
    gl.uniform3f(u.uTintB, 1, 1, 1);
    gl.uniform4f(u.uD, point, seen, this.time + seed, shake);
    gl.uniform4f(u.uIn2, this.pic ? pic : 0, heart, this.s.beat, 1.4);
    gl.uniform1f(u.uSlim, slim);
    this.flat(u, x, y, (tall * 1.5) / f.w, (tall * 1.5) / f.h);
  }

  /** how far down his cheek his own tears are */
  private cheek(n: number): [number, number] {
    const [u, v] = EYES.vishnu.at[n];
    const s = this.s;
    const r = EYES.vishnu.r;
    // it hangs from the lid; then out over the cheekbone, and down
    return [u + (n ? 1 : -1) * (0.002 + 0.012 * Math.sin(clamp(s.run) * 1.9)), v + r * 1.02 + TEAR * 0.46 * s.tear + s.run * 0.074];
  }
  /** his tears are drawn slimmer: they hang from something */
  private tears(f: Flower) {
    const s = this.s;
    const { gl } = f.kit;
    const big = Math.min(f.w, f.h);
    if (s.tear > 0.002 && s.flow < 1) {
      for (const n of [0, 1]) {
        const at = this.cheek(n);
        const [x, y, card] = this.onScreen(...at);
        const px = card * f.h * TEAR * mix(0.25, 1, s.tear);
        if (s.trail > 0.003) {
          const lid = this.onScreen(EYES.vishnu.at[n][0] + (n ? 0.002 : -0.002), EYES.vishnu.at[n][1] + EYES.vishnu.r * 1.05);
          const h = (lid[1] - y) / 2;
          if (h > 0.002) {
            const u = this.use("trail");
            gl.uniform4f(u.uGlow, s.trail * (1 - clamp(s.flow * 4)), (h * f.h) / (px * 0.34), 0, 0);
            this.flat(u, (lid[0] + x) / 2, (lid[1] + y) / 2, (px * 0.34) / f.w, h);
          }
        }
        if (s.flow <= 0) this.bead(x, y, px, clamp(s.tear * 5), mix(0.35, 0.95, clamp(s.run * 3)), 0.25, 1, 0, n * 2);
      }
    }
    // one from every eye; they find each other in the middle
    if ((s.cry > 0.002 || s.flow > 0) && s.flow < 1) {
      let i = 0;
      const n = GODS.reduce((a, g) => a + (this.bank[g] ? EYES[g].at.length : 0), 0);
      for (const g of GODS) {
        if (!this.bank[g]) continue;
        const main = g === "vishnu";
        EYES[g].at.forEach((e, side) => {
          const late = ((i * 7) % n) / n;
          i++;
          const k = clamp((s.flow - late * 0.42) / 0.58);
          if (k >= 1 || (main && s.flow <= 0)) return;
          const m = ease(k);
          // down the cheek, then off into the air
          const [u, v] = main ? this.cheek(side) : [e[0], e[1] + EYES[g].r + 0.024 * ease(s.cry)];
          const [fx, fy, card] = this.onScreen(u, v, this.seats[g]);
          const [dx, dy] = [s.dropX - fx, s.dropY - fy];
          // all of them turn the same way round, like water that runs together
          const turn = Math.sin(Math.PI * m) * 0.34 * (1 - 0.4 * late);
          const x = fx + dx * m - (dy * turn) / f.aspect;
          const y = fy + dy * m + dx * turn * f.aspect * 0.6 - Math.sin(Math.PI * Math.min(1, k * 1.6)) * 0.03;
          const start = card * f.h * (main ? TEAR : 0.0125);
          const px = mix(start, big * 0.088, ease(clamp(k * 2.4)));
          const seen = (main ? 1 : clamp(s.cry * 1.6 - late * 0.6)) * (1 - ease(clamp((k - 0.92) / 0.08)));
          this.bead(x, y, px * mix(0.3, 1, main ? 1 : s.cry), seen, mix(0.7, 1.05, m), 0.5, 1, 0, i * 0.7);
        });
      }
    }
  }

  /** the one drop, wherever it is on its way: water first, a seed in the end */
  private drop(f: Flower, small: number) {
    const s = this.s;
    if (s.drop < 0.003) return;
    let [x, y, tall] = [s.dropX, s.dropY, s.dropS * small];
    if (s.home > 0 && this.ground) {
      const at = this.ground.spot();
      // so it never gets bigger than the screen has room for
      const size = Math.min(0.62 * at.unit * f.h * 0.5, small * 0.4);
      const half = size / f.h;
      const low = at.y + half * 0.72;
      const high = Math.max(at.y + 1.16 * at.unit, low + half * 1.1) + Math.sin(this.time * 1.5) * 0.008;
      const k = ease(clamp(s.home));
      x = mix(x, at.x, k);
      y = mix(y, mix(high, low, s.drip), k);
      tall = mix(tall, size, k) * (1 - 0.24 * s.drip);
    }
    const seed = this.bank.seed ? s.seed : 0;
    this.bead(x, y, tall, s.drop * (1 - ease(clamp(seed * 1.25 - 0.25))), s.point, s.shake, s.pic, s.heart, 0, mix(0.86, 1, clamp(s.dropS * 3)));
    if (seed > 0.003) {
      const { gl, bind } = f.kit;
      const u = this.use("glass");
      bind(0, this.t("seed"), u.uImg);
      gl.uniform4f(u.uTone, 1 + 0.3 * s.beat, s.drop * ease(clamp(seed * 1.4)), this.time, s.shake);
      const img = this.bank.seed!;
      const h = (tall / SEED.tall) * (1 + 0.035 * s.beat);
      this.flat(u, x, y - ((0.5 - SEED.mid) * 2 * h) / f.h, (h * (img.width / img.height)) / f.w, h / f.h);
    }
  }

  /** one group of words, wherever it is on its way */
  private write(g: number, q: Seat, kind: 0 | 1, i: number, tex: string, o: { ink: number; w?: V4; gain?: number; warm?: number; rim?: number; haze?: number; float?: number }) {
    const grp = this.groups[g];
    if (!grp?.n || o.ink < 0.004) return;
    const { gl, bind, atlas, rects } = this.f.kit;
    const s = this.s;
    const u = this.use("text");
    gl.uniformMatrix4fv(u.uVP, false, this.vp);
    bind(0, atlas, u.uAtlas);
    bind(1, rects, u.uRects);
    bind(2, this.t("depth"), u.uDepth);
    bind(3, kind ? undefined : this.t(tex), u.uImg);
    gl.uniform4f(u.uAt, q.x, q.y, q.z, q.h);
    gl.uniform4f(u.uDep, i / GODS.length, 0, 1 / GODS.length, 1);
    gl.uniform2f(u.uDeep, this.deep(q.h), 0);
    const w = o.w ?? [0, 1, 1, 0];
    gl.uniform4f(u.uWhen, w[0], w[1], w[2], w[3]);
    gl.uniform4f(u.uMove, this.time, o.float ?? 0.006, o.ink, kind);
    gl.uniform1f(u.uShade, 0);
    gl.uniform1f(u.uNear, this.dist);
    gl.uniform1f(u.uSheen, this.time * 0.13 + i * 0.09);
    gl.uniform2f(u.uGain, o.gain ?? 1, o.warm ?? 0);
    gl.uniform4f(u.uRim, 1, 0.70, 0.40, (o.rim ?? 0) * s.heaven);
    gl.uniform4f(u.uHaze, 0.72, 0.50, 0.60, (o.haze ?? 0) * s.heaven);
    gl.bindVertexArray(this.vaos[g]);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, grp.n);
  }

  /** the places on the screen where somebody sits, or is about to: no word flies there */
  private bodies(out: number[]) {
    if (this.s.court < 0.05) return;
    GODS.forEach((g, i) => {
      const { q, w } = this.here(i);
      const p = (w[3] - w[0] - w[2] * 0.85) / w[1];
      if (p < -0.3) return;
      const [x, y, tall] = this.onScreen(0.5, 0.5, q);
      out.push(x * this.f.aspect, y, tall * (p < 1.1 ? 0.96 : 0.68), tall * 1.04);
    });
  }
  /** the faces that are written already: no word may fly over them */
  private faces() {
    const out: number[] = [];
    GODS.forEach((g, i) => {
      const { q, w } = this.here(i);
      const p = (w[3] - w[0] - w[2] * 0.85) / w[1];
      const at = EYES[g].at;
      // two eyes are a face, and how far apart they are says how large it is
      for (let k = 0; k + 1 < at.length; k += 2) {
        const [[ax, ay], [bx, by]] = [at[k], at[k + 1]];
        const [d, y] = [Math.hypot(((bx - ax) * 2) / 3, by - ay), (ay + by) / 2];
        const chin = 1 - y - 2 * d;
        const [u, v, tall] = this.onScreen((ax + bx) / 2, y + 0.4 * d, q);
        if (p > chin - 0.1) out.push(u * this.f.aspect, v, tall * 2.7 * d, tall * 3.4 * d, ease(clamp((p - chin) / 0.1 + 1)));
      }
    });
    return out;
  }
  private court(f: Flower) {
    const { gl, bind, quad } = f.kit;
    const s = this.s;
    const faces = this.faces();
    const depth = this.t("depth");
    const seen = GODS.map((name, i) => ({ name, i, ...this.here(i), g: this.groups.findIndex((x) => x.name === name) }))
      .filter((x) => x.g >= 0)
      .sort((a, b) => a.q.z - b.q.z);
    const close = clamp((s.zoom - 0.25) / 0.5);
    // the others step back into the dark while the camera is on its way to him
    const rest = s.court * (1 - 0.75 * close);
    const face = this.seats.vishnu;
    const hub: [number, number, number] = [face.x, face.y + face.h * 0.3, face.z - 0.35];
    const V = this.dist * T15;
    const [camX, camY] = [this.cam.x, this.cam.y - s.down];

    const glow = (x: number, y: number, z: number, size: number, k: number, rays: number, seed: number) => {
      if (k < 0.004) return;
      const u = this.use("aura");
      gl.uniformMatrix4fv(u.uVP, false, this.vp);
      gl.uniform4f(u.uAt, x, y, z, size);
      gl.uniform2f(u.uFlat, 0, 1);
      gl.uniform4f(u.uGlow, k, this.time, rays, seed);
      gl.bindVertexArray(quad);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    // clouds and palaces, from far to near, with everybody in between
    const sky = s.heaven * s.court * (1 - close);
    const things = sky > 0.004 ? this.way!.things : [];
    const late = ease(clamp((s.rise - 0.86) / 0.14));
    let at = 0;
    const until = (z: number) => {
      for (; at < things.length && things[at].z <= z; at++) {
        const t = things[at];
        if (Math.abs(t.y - camY) > V * (1 - t.z / this.dist) * 1.1 + t.h) continue;
        const slow = this.time * (0.05 + 0.02 * Math.sin(t.sway * 9)) + t.sway;
        this.air.puff(t.name, this.vp, t.x + Math.sin(slow) * t.h * 0.16, t.y + Math.sin(slow * 1.6) * t.h * 0.05, t.z, { h: t.h, light: t.light, seen: t.seen * sky * (t.late ? late : 1), haze: t.haze, near: t.near, flip: t.flip, shape: t.name === "palace" ? 0 : 1 + t.sway });
      }
    };
    until(-3);
    // a few words always rise through the clouds with us; at the top it is quiet
    const calm = s.sky * s.court * (1 - close) * (1 - s.aura) * s.heaven;
    if (calm > 0.004) {
      const q = this.crowd("rise", 44);
      this.bodies(q.keep);
      if (s.swarm > 0.05) this.crowds.get("tunnel")?.q.give(q.keep);
      q.rise(this.vp, f.aspect, this.time, { y: camY, wide: clamp(D0 * T15 * f.aspect * 0.8, 1.7, 5.4), z: -2.7, high: 17 * clamp(V / 5, 0.6, 1) });
      this.fly("rise", this.vp, calm);
    }
    // his light is behind everybody
    glow(hub[0], hub[1], -2.4, face.h * 1.35, s.aura * s.court * (0.85 + 0.15 * Math.sin(this.time * 0.8)) * (1 - 0.86 * s.heaven * (1 - close)), 1, 0);
    if (this.bank.halo && s.aura * s.court > 0.004) {
      const k = s.aura * s.court * (1 - 0.8 * close);
      this.air.puff("halo", this.vp, hub[0], hub[1], -1.7, { h: face.h * (f.aspect < 1.12 ? 0.43 : 0.395) * (0.8 + 0.2 * s.aura), light: 1.12, seen: k, turn: this.time * 0.035, glow: 0.12 });
    }

    // petals fall behind everybody, so none of them ever crosses a face
    if (sky > 0.004) this.air.petals(this.vp, [camX, camY, -2.2], [Math.max(6, 12 * f.aspect), 12, 3.4], f.aspect > 1 ? 60 : 36, sky * s.bless, 0.085, 0.8);
    for (const x of seen) {
      const { q, i, name, w, up } = x;
      until(q.z);
      if (Math.abs(q.y - camY) - q.h * 0.6 > V * 1.15) continue;
      const main = name === "vishnu";
      const k = main ? s.court : rest;
      const done = (w[3] - w[0] - w[2] * 0.85) / w[1];
      const wipe = clamp(done);
      const haze = clamp(-q.z * 0.07, 0, 0.2);
      if (main) {
        const h = this.groups.findIndex((g) => g.kind === 1);
        this.write(h, { ...q, y: hub[1], z: hub[2] }, 1, i, "", { ink: s.court * (1 - close * 0.6), w });
      } else glow(q.x, q.y + q.h * 0.24, q.z - 0.2, q.h * 0.62, wipe * k * mix(0.55 * (0.4 + 0.6 * s.aura), up ? 0.30 : 0.16, s.heaven), 0.25 + (up ? 0.35 : 0), i * 1.7);
      const live = main ? s.alive : 0;
      // two ribbons of words wind around whoever is being written
      const ring = this.crowd(name, 40);
      ring.wind(q, done, this.time);
      ring.leave(faces, this.vp, f.aspect);
      this.fly(name, this.vp, k * (1 - close), "behind");
      if (done > 0) {
        // the living picture under the words
        const sheet = (img: string, rect: V4, bright: number, on: number, soft: number) => {
          if (on < 0.003 || !this.bank[img]) return;
          const u = this.use("card");
          const { vao, n } = this.sheet();
          gl.uniformMatrix4fv(u.uVP, false, this.vp);
          gl.uniform4f(u.uAt, q.x, q.y, q.z, q.h);
          gl.uniform4f(u.uRect, ...rect);
          gl.uniform4f(u.uDep, i / GODS.length, 0, 1 / GODS.length, 1);
          gl.uniform2f(u.uDeep, this.deep(q.h), 0);
          bind(0, this.t(img), u.uImg);
          bind(1, depth, u.uDepth);
          gl.uniform4f(u.uTone, bright, on, soft, 0);
          gl.uniform1f(u.uWipe, img === name ? done : 9);
          gl.uniform4f(u.uRim, 1, 0.66, 0.36, img === name ? s.heaven * (1 - close) * 0.8 : 0);
          gl.uniform4f(u.uHaze, 0.72, 0.50, 0.60, main ? 0 : haze * s.heaven);
          gl.bindVertexArray(vao);
          gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0);
        };
        const base = mix(mix(0.36, 0.52, s.heaven * (1 - close)), 1.02, live) * (main ? 1 : 1 - 0.55 * close);
        sheet(name, [0, 0, 1, 1], base, k, 0);
        if (main && s.zoom > 0.12) {
          sheet("face", FACE.rect, base, clamp((s.zoom - 0.2) / 0.22) * k, 0.16);
          // and sharper still, his eyes: the same picture, turned round for the other one
          const on = clamp((s.zoom - 0.5) / 0.2) * k;
          const [a, b] = EYES.vishnu.at;
          sheet("eye", [b[0] - EYE.x * EYE.w, b[1] - EYE.y * EYE.h, b[0] + (1 - EYE.x) * EYE.w, b[1] + (1 - EYE.y) * EYE.h], base, on, 0.2);
          sheet("eye", [a[0] + EYE.x * EYE.w, a[1] - EYE.y * EYE.h, a[0] - (1 - EYE.x) * EYE.w, a[1] + (1 - EYE.y) * EYE.h], base, on, 0.2);
        }
      }
      this.write(x.g, q, 0, i, name, { ink: k * (1 - clamp(live * 1.15)), w, gain: mix(1.36, 1.5, s.heaven * (1 - close)), warm: 0.12 * s.aura, rim: 0.55 * (1 - close), haze: main ? 0 : haze, float: 0.006 + 0.012 * close });
      this.fly(name, this.vp, k * (1 - close), "before");
      const us = main ? s.photo : s.all * k;
      if (us > 0.003 && this.pic && EYES[name].r) EYES[name].at.forEach((e, n) => this.mirror(name, i, q, depth, e[0], e[1], EYES[name].r, us, main && n === 0));
    }
    until(99);
    if (sky > 0.004) {
      const wide = Math.max(5, 11 * f.aspect);
      this.air.dust(this.vp, [camX, camY, this.dist - 9], [wide, 12, 12], 230, sky * 0.75, 0.034);
    }
  }

  /** the photo, on the wet curve of an eye */
  private mirror(name: God, i: number, q: Seat, depth: WebGLTexture | undefined, cu: number, cv: number, iris: number, on: number, turned: boolean) {
    const { gl, bind } = this.f.kit;
    const s = this.s;
    const r = iris * 1.1;
    // the iris is round on the card; its height is measured in card heights
    const ru = r / ASP;
    const rect: V4 = [cu - ru, cv - r, cu + ru, cv + r];
    const u = this.use("iris");
    const { vao, n } = this.sheet();
    gl.uniformMatrix4fv(u.uVP, false, this.vp);
    gl.uniform4f(u.uAt, q.x, q.y, q.z, q.h);
    gl.uniform4f(u.uRect, ...rect);
    gl.uniform4f(u.uDep, i / GODS.length, 0, 1 / GODS.length, 1);
    gl.uniform2f(u.uDeep, this.deep(q.h), 0);
    // the picture that is under it right now, so its lids and its lights stay on top
    const main = name === "vishnu";
    const near = main && s.zoom > 0.62 && this.bank.eye ? "eye" : main && this.bank.face && s.zoom > 0.2 ? "face" : name;
    bind(0, this.t(near), u.uEye);
    bind(1, depth, u.uDepth);
    bind(2, this.t("us"), u.uPic);
    const c = this.pic!.crop;
    gl.uniform4f(u.uCropP, c[0], c[1], c[2], c[3]);
    gl.uniform4f(u.uIn, on, this.time, s.wet, s.beat);
    gl.uniform1f(u.uLid, main ? -0.55 : -0.8);
    if (near === "eye") {
      const [w, h] = [ru / EYE.w, r / EYE.h];
      if (turned) gl.uniform4f(u.uPart, EYE.x + w, EYE.y - h, EYE.x - w, EYE.y + h);
      else gl.uniform4f(u.uPart, EYE.x - w, EYE.y - h, EYE.x + w, EYE.y + h);
    } else {
      const R: V4 = near === "face" ? FACE.rect : [0, 0, 1, 1];
      const [w, h] = [R[2] - R[0], R[3] - R[1]];
      gl.uniform4f(u.uPart, (rect[0] - R[0]) / w, (rect[1] - R[1]) / h, (rect[2] - R[0]) / w, (rect[3] - R[1]) / h);
    }
    gl.bindVertexArray(vao);
    gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0);
  }
}

/** let the page breathe */
const pause = () => new Promise<void>((r) => setTimeout(r, 0));

const PROGS = {
  card: [CARD_VS, CARD_FS],
  text: [TEXT_VS, TEXT_FS],
  aura: [PLANE_VS, AURA_FS],
  space: [FULL2_VS, SPACE_FS],
  pass: [PLANE_VS, PASS_FS],
  earth: [PLANE_VS, EARTH_FS],
  cloud: [FULL2_VS, CLOUD_FS],
  iris: [CARD_VS, IRIS_FS],
  drop: [PLANE_VS, DROP_FS],
  trail: [PLANE_VS, TRAIL_FS],
  glass: [PLANE_VS, GLASS_FS],
  sea: [FLAT_VS, SEA_FS],
  puff: [FLAT_VS, PUFF_FS],
  gate: [GATE_VS, GATE_FS],
  leaf: [LEAF_VS, LEAF_FS],
  rays: [FLAT_VS, RAYS_FS],
  dust: [DUST_VS, DUST_FS],
  petal: [PETAL_VS, PETAL_FS],
} as const satisfies Record<string, readonly [string, string]>;
