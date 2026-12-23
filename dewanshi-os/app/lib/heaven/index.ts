import type { Flower, Scene } from "../flower/engine";
import { TOTAL } from "../flower/words";
import { loadImage } from "../asset";
import { STEP, readSheet, sorted, writeGod, writeHalo } from "./lay";
import { AURA_FS, CARD_FS, CARD_VS, CLOUD_FS, DROP_FS, EARTH_FS, FULL2_VS, IRIS_FS, PASS_FS, PLANE_VS, SPACE_FS, TEXT_FS, TEXT_VS } from "./glsl";
import { EYE, EYES, FACE } from "./marks";

/* ──────────────────────────────────────────────────────────────
   Before the flower: the gods, seated together, written with the
   same 22,000 words. The camera falls into Vishnu's eye, the two
   of them are in it, one tear falls through the universe down to
   the Earth. A timeline moves `s`; every frame just draws it.
   ────────────────────────────────────────────────────────────── */

/** in the order they take their seats: Ganesha always first, Vishnu last */
export const GODS = ["ganesha", "shiva", "lakshmi", "durga", "hanuman", "vishnu"] as const;
export type God = (typeof GODS)[number];
type Seat = { x: number; y: number; z: number; h: number };
type V4 = [number, number, number, number];

const T15 = Math.tan((30 * Math.PI) / 360);
/** at the start the picture is ten units high */
const D0 = 10 / (2 * T15);
const ASP = 2 / 3;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => k * k * (3 - 2 * k);

/** Where everybody sits. Upright they are around him, sideways they are his court on both sides.
    x, y, how near, how tall; nobody covers anybody's face, and the lowest part stays free for one line of text. */
const TALL: Record<God, Seat> = {
  vishnu: { x: 0, y: 0.42, z: 0.6, h: 4.3 },
  shiva: { x: -1.33, y: 3.22, z: -0.8, h: 2.5 },
  durga: { x: 1.33, y: 3.22, z: -0.8, h: 2.5 },
  ganesha: { x: -1.47, y: -2.8, z: 0.9, h: 2.15 },
  hanuman: { x: 0, y: -2.86, z: 1.2, h: 2.2 },
  lakshmi: { x: 1.47, y: -2.8, z: 0.9, h: 2.15 },
};
const WIDE: Record<God, Seat> = {
  vishnu: { x: 0, y: 1.1, z: 0.4, h: 6.2 },
  shiva: { x: -6.5, y: 0.75, z: -1.2, h: 4.8 },
  durga: { x: 6.5, y: 0.75, z: -1.2, h: 4.8 },
  hanuman: { x: -3.55, y: -0.95, z: 0.8, h: 4.7 },
  lakshmi: { x: 3.55, y: -0.95, z: 0.8, h: 4.6 },
  ganesha: { x: 0, y: -2.72, z: 1.4, h: 2.3 },
};
/** a tablet held upright, or a nearly square window */
const MIDDLE: Record<God, Seat> = {
  vishnu: { x: 0, y: 0.5, z: 0.6, h: 5.2 },
  shiva: { x: -2.3, y: 3.05, z: -1, h: 3.0 },
  durga: { x: 2.3, y: 3.05, z: -1, h: 3.0 },
  ganesha: { x: -2.4, y: -2.6, z: 0.9, h: 2.6 },
  hanuman: { x: 0, y: -2.9, z: 1.2, h: 2.4 },
  lakshmi: { x: 2.4, y: -2.6, z: 0.9, h: 2.6 },
};

/** things it falls past: when, for how long, how far to the side, how big, how it leans, how round its edge is */
const PASSES = [
  { name: "galaxy", at: 0.95, span: 1.25, x: 0.46, size: 0.86, turn: 0.35, edge: 0, light: 1.15 },
  { name: "saturn", at: 2.15, span: 0.95, x: -0.56, size: 0.62, turn: -0.12, edge: 0, light: 1 },
  { name: "moon", at: 3.25, span: 0.8, x: 0.62, size: 0.46, turn: 0, edge: 0.93, light: 1 },
] as const;

/** what part of the world the close picture shows */
const RAD = Math.PI / 180;
export const HERE = { w: 48, e: 100, s: 2, n: 41 };
/** Gujarat */
const HOME = { lon: 72.2, lat: 22.3 };

type Prog = ReturnType<Flower["kit"]["prog"]>;
type Bank = Record<string, HTMLImageElement | null>;
export type Pic = { img: HTMLImageElement; crop: V4 };

export class Heaven implements Scene {
  alone = true;
  s = {
    sky: 0,
    build: 0,
    aura: 0,
    zoom: 0, // from all of them (0) to his eye (1)
    alive: 0, // words → the living face
    photo: 0, // the two of them in his eye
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
    // the tear: how visible, where (−1…1 across and up), how big (part of the shorter side), and what it is made of
    drop: 0,
    dropX: 0,
    dropY: 0,
    dropS: 0.1,
    point: 0,
    shake: 0,
    pic: 0,
    heart: 0,
    back: 0, // what you see through it: his skin (0) or the stars (1)
    trail: 0,
    // everybody's tears: there (0…1), and on their way together (0…1)
    cry: 0,
    flow: 0,
  };
  /** everything needed for the first picture is there */
  ready = false;
  time = 0;
  /** the seats for this screen */
  seats: Record<God, Seat> = TALL;
  private f: Flower;
  private bank: Bank = {};
  private pic: Pic | null = null;
  private words = new Float32Array(TOTAL * STEP);
  private groups: { name: string; first: number; n: number; kind: 0 | 1 | 2 }[] = [];
  private p: Record<string, Prog> | null = null;
  private tex = new Map<string, WebGLTexture>();
  private vaos: WebGLVertexArrayObject[] = [];
  private grid: { vao: WebGLVertexArrayObject; n: number } | null = null;
  private bufs: WebGLBuffer[] = [];
  private gone = false;
  private vp = new Float32Array(16);
  private dist = D0;
  private look = { x: 0, y: 0 };

  constructor(f: Flower) {
    this.f = f;
  }

  /* ── getting everybody here ── */

  private async fetch(names: readonly string[]) {
    await Promise.all(
      names.map(async (n) => {
        this.bank[n] = await loadImage(`/art/heaven/${n}.webp`).catch(() => null);
      })
    );
  }
  /** the gods and the sky. Says whether there is anything to show. */
  async load() {
    await this.fetch([...GODS, "depth", "nebula"]);
    if (this.gone || !this.bank.vishnu || !this.bank.depth) return false;
    const fit = sorted(this.f.aspects);
    const rest = 2700;
    let k = 0;
    const put = (name: string, a: number[], kind: 0 | 1 | 2) => {
      const n = Math.min(a.length / STEP, TOTAL - k);
      this.words.set(n * STEP === a.length ? a : a.slice(0, n * STEP), k * STEP);
      this.groups.push({ name, first: k, n, kind });
      k += n;
    };
    for (const [i, g] of GODS.entries()) {
      const img = this.bank[g];
      if (!img) continue;
      const main = g === "vishnu";
      put(g, writeGod(readSheet(img), main ? 6000 : rest, fit, 31 + i * 7, main ? (_x, y) => (y < 0.42 ? 1.5 : 0.9) : (_x, y) => (y < 0.4 ? 1.35 : 0.95)), 0);
      // one at a time, so the sky keeps moving
      await new Promise((r) => setTimeout(r, 0));
      if (this.gone) return false;
    }
    put("halo", writeHalo([{ r: 0.232, h: 0.0098 }, { r: 0.262, h: 0.0145 }, { r: 0.298, h: 0.0108 }], fit, 5), 1);
    // everyone who is left is a star
    const left: number[] = [];
    for (let i = k; i < TOTAL; i++) {
      const [a, b] = [Math.sin(i * 12.9898) * 43758.5453, Math.sin(i * 78.233) * 12543.123];
      left.push(0, 0, 0.02, i % fit.asp.length, 1, 0, a - Math.floor(a), b - Math.floor(b));
    }
    put("star", left, 2);
    this.ready = true;
    return true;
  }
  /** everything the tear falls past; loaded while they are still taking their seats */
  async more(pic: Pic | null) {
    this.pic = pic;
    await this.fetch(["day", "night", "india"]);
  }

  lost() {
    this.p = null;
    this.tex.clear();
    this.vaos = [];
    this.bufs = [];
    this.grid = null;
  }
  /** give the memory back: the flower needs it next */
  end() {
    this.gone = true;
    const gl = this.f.kit.gl;
    if (this.p) {
      for (const t of this.tex.values()) gl.deleteTexture(t);
      for (const v of this.vaos) gl.deleteVertexArray(v);
      for (const b of this.bufs) gl.deleteBuffer(b);
      if (this.grid) gl.deleteVertexArray(this.grid.vao);
      for (const q of Object.values(this.p)) gl.deleteProgram(q.p);
    }
    this.lost();
    this.bank = {};
    this.f.scenes = this.f.scenes.filter((x) => x !== this);
  }

  private setup() {
    const { gl, prog, buf } = this.f.kit;
    this.p = {
      card: prog(CARD_VS, CARD_FS),
      text: prog(TEXT_VS, TEXT_FS),
      aura: prog(PLANE_VS, AURA_FS),
      space: prog(FULL2_VS, SPACE_FS),
      pass: prog(PLANE_VS, PASS_FS),
      earth: prog(PLANE_VS, EARTH_FS),
      cloud: prog(FULL2_VS, CLOUD_FS),
      iris: prog(CARD_VS, IRIS_FS),
      drop: prog(PLANE_VS, DROP_FS),
    };
    // a sheet that can bend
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
    this.grid = { vao, n: ix.length };

  }
  /** the words, once they are written */
  private fill() {
    const { gl, buf } = this.f.kit;
    const corner = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    const all = buf(this.words);
    this.bufs.push(corner, all);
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

  /** a picture on the graphics card, put there the first time it is needed */
  private t(name: string): WebGLTexture | undefined {
    const had = this.tex.get(name);
    if (had) return had;
    const img = name === "us" ? this.pic?.img : this.bank[name];
    if (!img) return undefined;
    const gl = this.f.kit.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    // the Earth keeps its clouds in the alpha, the gods are cut out with it
    const cut = (GODS as readonly string[]).includes(name) || name === "face";
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, cut ? 1 : 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const wrap = name === "nebula" ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, name === "day" || name === "night" ? gl.REPEAT : wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    this.tex.set(name, t);
    return t;
  }
  /** put one more picture on the graphics card. Called while nothing else is going on; false when all are there. */
  warm() {
    if (!this.f.ok || !this.p) return true;
    for (const n of [...Object.keys(this.bank), "us"]) {
      if (this.tex.has(n) || (n === "us" ? !this.pic : !this.bank[n])) continue;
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
      const k = clamp((a * 10) / 17.2, 0.62, 1.12);
      const s = Math.min(1, k * 1.04);
      this.seats = Object.fromEntries(GODS.map((g) => [g, { ...WIDE[g], x: WIDE[g].x * k, h: WIDE[g].h * (g === "vishnu" ? Math.min(1, s * 1.02) : s) }])) as Record<God, Seat>;
      return;
    }
    const [M, w0] = a > 0.62 ? [MIDDLE, 6.7] : [TALL, 4.5];
    const k = (a * 10) / w0;
    const s = Math.min(1, k * 1.02);
    this.seats = Object.fromEntries(GODS.map((g) => [g, { ...M[g], x: M[g].x * Math.min(k, 1.18), h: M[g].h * s }])) as Record<God, Seat>;
  }
  private deep(_h: number) {
    // close to him everything lies flat, so his eyes stay exactly where they are
    return 0.2 * (1 - ease(clamp(this.s.zoom * 1.3)));
  }
  /** a place on his card, in the world */
  private spot(u: number, v: number): [number, number, number] {
    const q = this.seats.vishnu;
    return [q.x + (u - 0.5) * ASP * q.h, q.y + (0.5 - v) * q.h, q.z + (EYE.deep - 0.5) * this.deep(q.h) * q.h];
  }
  private aim() {
    const s = this.s;
    const f = this.f;
    this.seat();
    const q = this.seats.vishnu;
    // a wide screen has room for both of his eyes, a phone for one
    const both = f.aspect > 1.2 ? 1 : 0;
    const [ex, ey, ez] = this.spot(both ? (EYES.vishnu[0] + EYES.vishnu[2]) / 2 : EYE.iris[0], EYE.iris[1] + 0.004);
    // close enough for the iris to fill most of the shorter side
    const wide = (EYE.iris[2] * 2 * q.h) / 0.23;
    const near = (f.aspect < 1 ? wide / f.aspect : wide) / (2 * T15);
    const D = D0 * Math.pow(near / D0, s.zoom);
    const k = clamp((D - near) / (D0 - near));
    this.dist = D;
    const calm = Math.pow(1 - clamp(s.zoom), 1.5);
    const yaw = (Math.sin(this.time * 0.23) * 0.05 + this.look.x * 0.07) * calm;
    const pitch = (Math.sin(this.time * 0.19 + 1) * 0.018 - this.look.y * 0.035) * calm;
    const at = [mix(ex, 0, k), mix(ey, 0, k) - s.down, mix(ez, 0, k)];
    const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
    const back = [sy * cp, sp, cy * cp];
    const right = [cy, 0, -sy];
    const up = [-sp * sy, cp, -sp * cy];
    const eye = [at[0] + back[0] * D, at[1] + back[1] * D, at[2] + back[2] * D];
    const d3 = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const fy = 1 / T15;
    const fx = fy / f.aspect;
    const m = this.vp;
    const w = [-back[0], -back[1], -back[2]];
    // no depth: things are drawn from far to near
    for (let c = 0; c < 3; c++) m.set([right[c] * fx, up[c] * fy, 0, w[c]], c * 4);
    m.set([-d3(right, eye) * fx, -d3(up, eye) * fy, 0, -d3(w, eye)], 12);
  }
  /** a place on his card, on the screen (−1…1) */
  onScreen(u: number, v: number, q = this.seats.vishnu): [number, number] {
    const p = [q.x + (u - 0.5) * ASP * q.h, q.y + (0.5 - v) * q.h, q.z];
    const m = this.vp;
    const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w];
  }

  /* ── drawing ── */

  step(dt: number, x: number, y: number) {
    this.time += dt;
    const k = 1 - Math.exp(-dt * 3);
    this.look.x += (x - this.look.x) * k;
    this.look.y += (y - this.look.y) * k;
  }

  /** when each god is written, within the whole */
  private when(i: number): V4 {
    const main = i === GODS.length - 1;
    return [main ? 0.44 : i * 0.085, main ? 0.36 : 0.28, main ? 0.2 : 0.2, this.s.build * 1.0001];
  }

  draw(f: Flower) {
    const { gl, bind, quad, tri, atlas, rects } = f.kit;
    if (!this.p) this.setup();
    if (this.ready && !this.vaos.length) this.fill();
    const P = this.p!;
    const s = this.s;
    this.aim();
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.disable(gl.BLEND);
    const use = (p: Prog) => {
      gl.useProgram(p.p);
      return p.u;
    };
    const small = Math.min(f.w, f.h);

    // space
    let u = use(P.space);
    bind(0, this.t("nebula"), u.uNeb);
    gl.uniform4f(u.uGo, s.fall, s.speed, this.time, s.sky * (1 - s.dark));
    const gas = this.bank.nebula ? mix(0.5, 0.14, s.court * s.build) : 0;
    gl.uniform4f(u.uSee, f.aspect, 1 + s.zoom * 0.35, this.look.x, gas);
    gl.bindVertexArray(tri);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // what it falls past
    for (const q of PASSES) {
      const k = (s.fall - q.at) / q.span;
      if (k < -1 || k > 1 || !this.bank[q.name]) continue;
      u = use(P.pass);
      const size = q.size * (1 + 0.28 * k) * small;
      bind(0, this.t(q.name), u.uImg);
      gl.uniform4f(u.uAt, q.x * (f.aspect > 1 ? 0.8 : 1) * (1 + 0.25 * k), k * (1 + size / f.h) * 1.02, size / f.w, size / f.h);
      gl.uniform2f(u.uFlat, 1, 1);
      gl.uniform4f(u.uTone, q.light * (1 - 0.45 * s.speed) * (1 - s.dark), q.edge, 0.04, q.turn + this.time * 0.012);
      gl.bindVertexArray(quad);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    if (s.court > 0.002) this.court(f, P, use);

    if (s.earth > 0.001 && s.earth < 1 && this.bank.day && this.bank.night) {
      // it comes up from below and grows until there is nothing else
      const k = s.earth;
      const r = 0.05 * Math.pow(96, k);
      const y = mix(-0.98, -0.02, ease(clamp(k * 1.35)));
      u = use(P.earth);
      bind(0, this.t("day"), u.uDay);
      bind(1, this.t("night"), u.uNight);
      bind(2, this.t("india") ?? this.t("night"), u.uHere);
      gl.uniform4f(u.uAt, 0, y, (r * 1.3) / f.aspect, r * 1.3);
      gl.uniform2f(u.uFlat, 1, 1);
      gl.uniform4f(u.uTurnE, (HOME.lon - 26 * (1 - k)) * RAD, HOME.lat * RAD, clamp(k * 9), this.time);
      gl.uniform4f(u.uBox, HERE.w * RAD, HERE.e * RAD, HERE.s * RAD, HERE.n * RAD);
      gl.uniform3f(u.uSun, -0.62, 0.62, -0.28);
      gl.bindVertexArray(quad);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (s.land > 0.002 && this.bank.land) {
      const img = this.bank.land;
      const z = Math.pow(3.2, s.landZ) * 1.04;
      const ia = img.width / img.height;
      const [kw, kh] = f.aspect > ia ? [1, f.aspect / ia] : [ia / f.aspect, 1];
      u = use(P.pass);
      bind(0, this.t("land"), u.uImg);
      gl.uniform4f(u.uAt, 0, 0, kw * z, kh * z);
      gl.uniform2f(u.uFlat, 1, 1);
      gl.uniform4f(u.uTone, s.land, 3, 0.04, 0);
      gl.bindVertexArray(quad);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (s.air > 0.002) {
      u = use(P.cloud);
      gl.uniform4f(u.uAir, s.air, s.airY, f.aspect, s.airL);
      gl.bindVertexArray(tri);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    const bead = (x: number, y: number, tall: number, seen: number, point: number, shake: number, pic: number, heart: number, seed: number) => {
      if (seen < 0.003) return;
      const size = tall * small;
      u = use(P.drop);
      bind(0, this.t("nebula"), u.uBack);
      bind(1, this.t("us"), u.uPic);
      const c = this.pic?.crop ?? [0, 0, 1, 1];
      gl.uniform4f(u.uCropP, c[0], c[1], c[2], c[3]);
      gl.uniform4f(u.uBk, 0.5, 0.5 + s.fall * 0.045, 0.42, 0.42);
      gl.uniform3f(u.uTintB, 1, 1, 1);
      gl.uniform4f(u.uAt, x, y, (size * 1.5) / f.w, (size * 1.5) / f.h);
      gl.uniform2f(u.uFlat, 1, 1);
      gl.uniform4f(u.uD, point, seen, this.time + seed, shake);
      gl.uniform4f(u.uIn2, this.pic ? pic : 0, heart, s.beat, 1.4);
      gl.bindVertexArray(quad);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    // one from every eye; they find each other on the way down
    if (s.cry > 0.002 && s.flow < 1) {
      GODS.forEach((g, i) => {
        if (!this.bank[g]) return;
        const e = EYES[g];
        for (let n = 0; n < 2; n++) {
          const late = (((i * 2 + n) * 5) % 12) / 12;
          const k = clamp((s.flow - late * 0.38) / 0.62);
          const m = ease(k);
          const from = this.onScreen(e[n * 2], e[n * 2 + 1], this.seats[g]);
          const side = n ? 1 : -1;
          const x = mix(from[0], s.dropX, m) + Math.sin(Math.PI * m) * side * 0.1;
          const y = mix(from[1], s.dropY, m) - Math.sin(Math.PI * Math.min(1, m * 1.4)) * 0.07 - 0.012 * s.cry;
          const big = mix(g === "vishnu" ? 0.05 : 0.036, 0.1, ease(clamp(k * 2.6)));
          bead(x, y, big * mix(0.3, 1, s.cry) * mix(1, 0.8, m), s.cry * (1 - ease(clamp((k - 0.9) / 0.1))), mix(0.7, 1.1, m), 0.5, 1, 0, i + n * 0.4);
        }
      });
    }
    bead(s.dropX, s.dropY, s.dropS, s.drop, s.point, s.shake, s.pic, s.heart, 0);
    gl.disable(gl.BLEND);
  }

  private court(f: Flower, P: Record<string, Prog>, use: (p: Prog) => Prog["u"]) {
    const { gl, bind, quad, atlas, rects } = f.kit;
    const s = this.s;
    const depth = this.t("depth");
    const seen = GODS.map((name, i) => ({ name, i, q: this.seats[name], g: this.groups.findIndex((x) => x.name === name) }))
      .filter((x) => x.g >= 0)
      .sort((a, b) => a.q.z - b.q.z);
    const close = clamp((s.zoom - 0.25) / 0.5);
    // the others step back into the dark while the camera is on its way to him
    const rest = s.court * (1 - 0.75 * close);
    const face = this.seats.vishnu;
    const hub: [number, number, number] = [face.x, face.y + face.h * 0.3, face.z - 0.35];

    const words = (g: number, q: Seat, kind: number, i: number, tex: string, gain: number, ink: number, warm: number) => {
      const grp = this.groups[g];
      if (ink < 0.004 || !grp.n) return;
      const u = use(P.text);
      gl.uniformMatrix4fv(u.uVP, false, this.vp);
      bind(0, atlas, u.uAtlas);
      bind(1, rects, u.uRects);
      bind(2, depth, u.uDepth);
      bind(3, kind ? undefined : this.t(tex), u.uImg);
      gl.uniform4f(u.uAt, q.x, q.y, q.z, q.h);
      gl.uniform4f(u.uDep, i / GODS.length, 0, 1 / GODS.length, 1);
      gl.uniform2f(u.uDeep, this.deep(q.h), 0);
      const w = this.when(kind === 1 ? GODS.length - 1 : i);
      gl.uniform4f(u.uWhen, w[0], w[1], w[2], w[3]);
      gl.uniform4f(u.uMove, this.time, 0.006 + 0.012 * close, ink, kind);
      gl.uniform3f(u.uHub, face.x, face.y, 0);
      gl.uniform1f(u.uTurn, this.time * 0.02);
      gl.uniform1f(u.uNear, this.dist);
      gl.uniform2f(u.uGain, gain, warm);
      gl.bindVertexArray(this.vaos[g]);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, grp.n);
    };
    const glow = (x: number, y: number, z: number, size: number, k: number, rays: number, seed: number) => {
      if (k < 0.004) return;
      const u = use(P.aura);
      gl.uniformMatrix4fv(u.uVP, false, this.vp);
      gl.uniform4f(u.uAt, x, y, z, size);
      gl.uniform2f(u.uFlat, 0, 1);
      gl.uniform4f(u.uGlow, k, this.time, rays, seed);
      gl.bindVertexArray(quad);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const star = this.groups.findIndex((x) => x.kind === 2);
    if (star >= 0) words(star, face, 2, 0, "", 1, s.sky * s.court * (1 - close), 0);
    // his light is behind everybody
    glow(hub[0], hub[1], -2.4, face.h * 1.35, s.aura * s.court * (0.85 + 0.15 * Math.sin(this.time * 0.8)), 1, 0);

    for (const x of seen) {
      const { q, i, name } = x;
      const main = name === "vishnu";
      const k = main ? s.court : rest;
      const w = this.when(i);
      const wipe = clamp((s.build - w[0] - w[2] * 0.85) / w[1], 0, 1);
      if (main) {
        const h = this.groups.findIndex((g) => g.kind === 1);
        if (h >= 0) words(h, { ...q, y: hub[1], z: hub[2] }, 1, i, "", 1, s.court * (1 - close * 0.6), 0);
      } else glow(q.x, q.y + q.h * 0.24, q.z - 0.2, q.h * 0.62, wipe * k * 0.55 * (0.4 + 0.6 * s.aura), 0.25, i * 1.7);
      const live = main ? s.alive : 0;
      if (wipe > 0.003) {
        // the living picture under the words
        const sheet = (img: string, rect: V4, bright: number, on: number, soft: number) => {
          const t = this.t(img);
          if (!t || on < 0.003) return;
          const u = use(P.card);
          gl.uniformMatrix4fv(u.uVP, false, this.vp);
          gl.uniform4f(u.uAt, q.x, q.y, q.z, q.h);
          gl.uniform4f(u.uRect, ...rect);
          gl.uniform4f(u.uDep, i / GODS.length, 0, 1 / GODS.length, 1);
          gl.uniform2f(u.uDeep, this.deep(q.h), 0);
          bind(0, t, u.uImg);
          bind(1, depth, u.uDepth);
          gl.uniform4f(u.uTone, bright, on, soft, 0);
          gl.bindVertexArray(this.grid!.vao);
          gl.drawElements(gl.TRIANGLES, this.grid!.n, gl.UNSIGNED_SHORT, 0);
        };
        const base = mix(0.36, 1.02, live) * (main ? 1 : 1 - 0.55 * close);
        sheet(name, [0, 0, 1, 1], base, ease(wipe) * k, 0);
        if (main && s.zoom > 0.12) {
          sheet("face", FACE.rect, base, clamp((s.zoom - 0.2) / 0.22) * k, 0.16);
        }
      }
      words(x.g, q, 0, i, name, 1.36, k * mix(1, 0.0, clamp(live * 1.15)), 0.12 * s.aura);
      if (main && s.photo > 0.003 && this.pic) for (const n of [0, 2]) this.mirror(f, P, use, i, q, depth, EYES.vishnu[n], EYES.vishnu[n + 1]);
    }
  }

  /** the photo, on the curve of his eye */
  private mirror(f: Flower, P: Record<string, Prog>, use: (p: Prog) => Prog["u"], i: number, q: Seat, depth: WebGLTexture | undefined, cu: number, cv: number) {
    const { gl, bind } = f.kit;
    const r = EYE.iris[2] * 1.12;
    // the iris is round on the card; its height is measured in card heights
    const ru = (r * 1.0) / ASP;
    const rect: V4 = [cu - ru, cv - r, cu + ru, cv + r];
    const u = use(P.iris);
    gl.uniformMatrix4fv(u.uVP, false, this.vp);
    gl.uniform4f(u.uAt, q.x, q.y, q.z, q.h);
    gl.uniform4f(u.uRect, ...rect);
    gl.uniform4f(u.uDep, i / GODS.length, 0, 1 / GODS.length, 1);
    gl.uniform2f(u.uDeep, this.deep(q.h), 0);
    const near = this.bank.face ? "face" : "vishnu";
    bind(0, this.t(near), u.uEye);
    bind(1, depth, u.uDepth);
    bind(2, this.t("us"), u.uPic);
    const c = this.pic!.crop;
    gl.uniform4f(u.uCropP, c[0], c[1], c[2], c[3]);
    gl.uniform4f(u.uIn, this.s.photo, this.time, this.s.wet, this.s.beat);
    const R: V4 = near === "face" ? FACE.rect : [0, 0, 1, 1];
    const [w, h] = [R[2] - R[0], R[3] - R[1]];
    gl.uniform4f(u.uPart, (rect[0] - R[0]) / w, (rect[1] - R[1]) / h, (rect[2] - R[0]) / w, (rect[3] - R[1]) / h);
    gl.bindVertexArray(this.grid!.vao);
    gl.drawElements(gl.TRIANGLES, this.grid!.n, gl.UNSIGNED_SHORT, 0);
  }
}
