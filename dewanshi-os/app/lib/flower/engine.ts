import { drawAtlas, layWords, packBlades, stemAt, widthAt, PETALS, STEM, TOTAL, type Atlas, type Words } from "./words";
import { TW, TH, type Shape, type Solid } from "./shapes";
import { MESH_VS, MESH_FS, WORD_VS, WORD_FS, PAGE_VS, PAGE_FS, FULL_VS, SKY_FS, BLUR_FS, FINAL_FS, SOLID_VS, SOLID_FS } from "./glsl";
import { LANGUAGES } from "../../data/languages";
import { loadImage } from "../asset";

/* ──────────────────────────────────────────────────────────────
   The flower. 22,000 words, one draw call.
   Timelines tween `s` and `cam`; every frame just draws them.
   ────────────────────────────────────────────────────────────── */

export type V3 = [number, number, number];
export type Tint = "pink" | "photo" | "white";
const TINT: Record<Tint, number> = { pink: 0, photo: 1, white: 2 };

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mix3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
const PICK = 21;
type Slot = { kind: 0 | 1 | 2; tint: Tint; name: string; x: number; y: number; z: number; scale: number };
type Placed = { p: V3; r: V3; u: V3; n: V3 };
type Look = { eye: V3; at: V3; up: V3 };
export type Photo = { img: HTMLImageElement; dep: HTMLImageElement | null };
/** Something else on the same canvas, with the same words: the heavens before the flower, the ground it grows out of.
    `alone`: it fills the picture by itself, and the flower and its evening are not drawn. */
export interface Scene {
  /** it is the whole picture: no sky, no flower */
  readonly alone: boolean;
  /** drawn behind the flower, in front of the sky */
  readonly under?: boolean;
  draw(f: Flower): void;
  /** the graphics card forgot everything */
  lost(): void;
}

export class Flower {
  readonly canvas: HTMLCanvasElement;
  ok = false;
  /** the numbers a timeline can move */
  s = {
    build: 0, // how much has been written
    open: 0, // bud → bloom
    grow: 0.62, // how big the petals are
    tilt: 0.62, // how far the head nods towards you
    back: 1, // the satin under the words
    dim: 0.76,
    beat: 0,
    morph: 0, // from slot A to slot B
    swirl: 1,
    air: 0,
    glow: 1,
    warm: 0,
    sun: 0,
    halo: 0.42,
    vignette: 0.42,
    split: 0,
    flash: 0,
    page: 0, // the real photo behind the words
    ink: 1, // how visible the words are
    focus: 0, // orbit camera → looking at one word
    hop: 1, // from the word we were looking at to the next one
    lit: 0, // how brightly one language stands out
    shiftX: 0,
    shiftY: 0,
    foot: -3, // below this height (-1…1) the stem disappears into the dark
    lookX: 0,
    lookY: 0,
  };
  cam = { yaw: 0, pitch: 0.3, dist: 9, x: 0, y: -0.6, z: 0, fov: 30 };
  words!: Words;
  hot = -1;
  /** the language `s.lit` lights up */
  lang = -1;
  time = 0;
  aspect = 1;
  w = 1;
  h = 1;
  /** called before each frame */
  onFrame: ((dt: number, t: number) => void) | null = null;
  /** drawn with the flower, in this order */
  scenes: Scene[] = [];
  /** a bright scene: only what really shines glows, and nothing burns out (0…1). Nothing changes for the flower, which leaves it at 0. */
  film = 0;
  /** a scene that was measured beforehand: the engine only steps in when a phone really can't keep up */
  steady = false;

  private gl!: WebGL2RenderingContext;
  private atlas!: Atlas;
  private font: string;
  private sky!: Prog;
  private mesh!: Prog;
  private word!: Prog;
  private pageP!: Prog;
  private blur!: Prog;
  private solidP!: Prog;
  private final!: Prog;
  private vMesh!: WebGLVertexArrayObject;
  private vWord!: WebGLVertexArrayObject;
  private vTri!: WebGLVertexArrayObject;
  private vQuad!: WebGLVertexArrayObject;
  private nMesh = 0;
  private tex: Record<string, WebGLTexture> = {};
  private made = new Map<string, Shape>();
  private held = new Map<string, { at: WebGLTexture; dir: WebGLTexture; body?: { vao: WebGLVertexArrayObject; n: number; solid: Solid } }>();
  private slots: [Slot, Slot] = [
    { kind: 0, tint: "pink", name: "", x: 0, y: 0, z: 0, scale: 1 },
    { kind: 0, tint: "pink", name: "", x: 0, y: 0, z: 0, scale: 1 },
  ];
  private fb: { flat: boolean; ms: WebGLFramebuffer | null; col: WebGLRenderbuffer | null; dep: WebGLRenderbuffer | null; res: WebGLFramebuffer; tex: WebGLTexture; a: WebGLFramebuffer; at: WebGLTexture; b: WebGLFramebuffer; bt: WebGLTexture; w: number; h: number } | null = null;
  private pickFb: { f: WebGLFramebuffer } | null = null;
  private photo: { img: HTMLImageElement; dep: HTMLImageElement | null; crop: [number, number, number, number]; w: number; h: number } | null = null;
  private pageWH: [number, number] = [2, 2.6];
  private focusTo: Look = { eye: [0, 0, 5], at: [0, 0, 0], up: [0, 1, 0] };
  private focusFrom: Look = { eye: [0, 0, 5], at: [0, 0, 0], up: [0, 1, 0] };
  private ptr = { x: 0, y: 0, tx: 0, ty: 0, k: 0, on: false };
  private ring = { x: 0, y: 0, r: 0, k: 0 };
  /** where text stands, for `leave()` */
  private rooms = new Float32Array(12);
  private room = { k: 0, to: 0 };
  private raf = 0;
  private last = 0;
  private scale = 1;
  private slow = 0;
  private fast = 0;
  private locked = false;
  private basis = { eye: [0, 0, 9] as V3, right: [1, 0, 0] as V3, up: [0, 1, 0] as V3, dir: [0, 0, -1] as V3, vp: new Float32Array(16), proj: new Float32Array(16), view: new Float32Array(16) };

  constructor(font: string) {
    this.font = font;
    this.canvas = document.createElement("canvas");
    this.canvas.className = "flower";
    this.canvas.setAttribute("aria-hidden", "true");
    const gl = this.canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: false });
    if (!gl) return;
    this.gl = gl;
    try {
      // the tests fix the resolution; everyone else gets whatever keeps the motion smooth
      const q = sessionStorage.getItem("dos-quality");
      this.locked = q === "high" || q === "low";
      if (q === "low") this.scale = 0.5;
    } catch {}
    this.atlas = drawAtlas(font);
    this.words = layWords(this.atlas.aspect);
    try {
      this.setup();
      this.ok = true;
    } catch (e) {
      console.warn("flower:", e);
    }
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.ok = false;
    });
    this.canvas.addEventListener("webglcontextrestored", () => {
      this.fb = null;
      this.pickFb = null;
      this.tex = {};
      this.held.clear();
      for (const c of this.scenes) c.lost();
      this.setup();
      this.ok = true;
      if (this.photo) this.uploadPhoto();
    });
  }

  /** what another scene needs to draw here */
  get kit() {
    return {
      gl: this.gl,
      prog: (vs: string, fs: string) => this.prog(vs, fs),
      buf: (d: Float32Array | Uint16Array, target?: number) => this.buf(d, target),
      image: (img: HTMLImageElement, old?: WebGLTexture) => this.imageTex(img, old),
      bind: (unit: number, t: WebGLTexture | undefined, loc: WebGLUniformLocation | null | undefined) => this.bind(unit, t, loc),
      atlas: this.tex.atlas,
      rects: this.tex.rects,
      quad: this.vQuad,
      tri: this.vTri,
      basis: this.basis,
    };
  }

  /* ── building ── */

  private prog(vs: string, fs: string): Prog {
    const gl = this.gl;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const p = gl.createProgram()!;
    const a = sh(gl.VERTEX_SHADER, vs);
    const b = sh(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, a);
    gl.attachShader(p, b);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${gl.getShaderInfoLog(a) ?? ""}\n${gl.getShaderInfoLog(b) ?? ""}\n${gl.getProgramInfoLog(p) ?? ""}`);
    const u: Prog["u"] = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(p, i)!;
      u[info.name] = gl.getUniformLocation(p, info.name);
    }
    return { p, u };
  }

  private buf(data: Float32Array | Uint16Array, target?: number) {
    const gl = this.gl;
    const b = gl.createBuffer()!;
    gl.bindBuffer(target ?? gl.ARRAY_BUFFER, b);
    gl.bufferData(target ?? gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  }

  private dataTex(w: number, h: number, data: Float32Array) {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  private setup() {
    const gl = this.gl;
    this.sky = this.prog(FULL_VS, SKY_FS);
    this.mesh = this.prog(MESH_VS, MESH_FS);
    this.word = this.prog(WORD_VS, WORD_FS);
    this.pageP = this.prog(PAGE_VS, PAGE_FS);
    this.blur = this.prog(FULL_VS, BLUR_FS);
    this.final = this.prog(FULL_VS, FINAL_FS);
    this.solidP = this.prog(SOLID_VS, SOLID_FS);

    // a petal: a grid that the shader bends
    const GU = 22;
    const GV = 12;
    const g: number[] = [];
    const ix: number[] = [];
    for (let i = 0; i <= GU; i++) for (let j = 0; j <= GV; j++) g.push(Math.pow(i / GU, 0.92), (j / GV) * 2 - 1);
    for (let i = 0; i < GU; i++)
      for (let j = 0; j < GV; j++) {
        const a = i * (GV + 1) + j;
        const b = a + GV + 1;
        ix.push(a, b, a + 1, a + 1, b, b + 1);
      }
    this.nMesh = ix.length;
    this.vMesh = gl.createVertexArray()!;
    gl.bindVertexArray(this.vMesh);
    this.buf(new Float32Array(g));
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER);

    // the words
    this.vWord = gl.createVertexArray()!;
    gl.bindVertexArray(this.vWord);
    this.buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buf(this.words.a);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);
    this.buf(this.words.b);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(2, 1);

    this.vTri = gl.createVertexArray()!;
    gl.bindVertexArray(this.vTri);
    this.buf(new Float32Array([-1, -1, 3, -1, -1, 3]));
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.vQuad = gl.createVertexArray()!;
    gl.bindVertexArray(this.vQuad);
    this.buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    const bl = this.words.blades;
    this.tex.blades = this.dataTex(4, bl.length, packBlades(bl));
    const n = this.atlas.aspect.length;
    const rects = new Float32Array(n * 8);
    rects.set(this.atlas.rects);
    for (let i = 0; i < n; i++) rects[(n + i) * 4] = this.atlas.aspect[i];
    this.tex.rects = this.dataTex(n, 2, rects);
    this.tex.none = this.dataTex(TW, TH, new Float32Array(TW * TH * 4));

    const t = (this.tex.atlas = gl.createTexture()!);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, this.atlas.canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const af = gl.getExtension("EXT_texture_filter_anisotropic");
    if (af) gl.texParameterf(gl.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number));
    this.tex.grey = this.flat([140, 140, 140, 255]);
  }

  private flat(c: number[]) {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(c));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  }

  /* ── shapes: what the words are, and what they are turning into ── */

  /** register a shape (worked out once, only when it is first needed) */
  shape(name: string, make: () => Shape) {
    let s = this.made.get(name);
    if (!s) {
      s = make();
      let n = 0;
      for (let i = 3; i < TOTAL * 4; i += 4) if (s.at[i] < 0) n++;
      s.home = n > TOTAL / 2;
      this.made.set(name, s);
    }
    return s;
  }
  /** how far a shape reaches from its middle: to the side however it is turned, up, and down */
  bounds(name: string) {
    const at = this.made.get(name)?.at;
    let [r, top, low] = [0, 0, 0];
    for (let i = 0; at && i < at.length; i += 4) {
      if (at[i + 3] <= 0) continue;
      r = Math.max(r, Math.hypot(at[i], at[i + 2]));
      top = Math.max(top, at[i + 1]);
      low = Math.min(low, at[i + 1]);
    }
    return { r, top, low };
  }
  forget(name: string) {
    const h = this.held.get(name);
    if (h) {
      this.gl.deleteTexture(h.at);
      this.gl.deleteTexture(h.dir);
      this.held.delete(name);
    }
    this.made.delete(name);
  }
  private hold(name: string) {
    let h = this.held.get(name);
    if (!h) {
      const s = this.made.get(name)!;
      h = { at: this.dataTex(TW, TH, s.at), dir: this.dataTex(TW, TH, s.dir) };
      if (s.solid) {
        const gl = this.gl;
        const vao = gl.createVertexArray()!;
        gl.bindVertexArray(vao);
        this.buf(s.solid.pos);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        this.buf(s.solid.nor);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
        this.buf(s.solid.idx, gl.ELEMENT_ARRAY_BUFFER);
        gl.bindVertexArray(null);
        h.body = { vao, n: s.solid.idx.length, solid: s.solid };
      }
      this.held.set(name, h);
    }
    return h;
  }
  /** slot 0 is what they are now, slot 1 is what comes next; `flower` puts them back */
  set(slot: 0 | 1, name: "flower" | (string & {}), o: { tint?: Tint; screen?: boolean; x?: number; y?: number; z?: number; scale?: number } = {}) {
    const s = this.slots[slot];
    s.name = name;
    s.kind = name === "flower" ? 0 : o.screen ? 2 : 1;
    s.tint = o.tint ?? "pink";
    s.x = o.x ?? 0;
    s.y = o.y ?? 0;
    s.z = o.z ?? (o.screen ? 4 : 0);
    s.scale = o.scale ?? 1;
  }
  /** what was coming next is now what they are */
  settle() {
    this.slots[0] = { ...this.slots[1] };
    this.s.morph = 0;
  }
  get now() {
    return this.slots[0].name;
  }

  /** the photo the words can take their colours from */
  async setPhoto(url: string, depth: string | null, page: [number, number], crop: [number, number, number, number]) {
    this.usePhoto(await this.fetchPhoto(url, depth), page, crop);
  }
  /** load one now, so it can be swapped in later at exactly the right moment */
  async fetchPhoto(url: string, depth: string | null): Promise<Photo> {
    const [img, dep] = await Promise.all([loadImage(url), depth ? loadImage(depth).catch(() => null) : null]);
    return { img, dep };
  }
  usePhoto(p: Photo, page: [number, number], crop: [number, number, number, number]) {
    this.pageWH = page;
    this.photo = { ...p, crop, w: page[0], h: page[1] };
    if (this.ok) this.uploadPhoto();
  }
  private uploadPhoto() {
    const { img, dep } = this.photo!;
    this.tex.photo = this.imageTex(img, this.tex.photo);
    if (dep) this.tex.depth = this.imageTex(dep, this.tex.depth);
  }
  private imageTex(img: HTMLImageElement, old?: WebGLTexture) {
    const gl = this.gl;
    const t = old ?? gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  /* ── one word ── */

  /** the same bend as the shader, for finding where a word is */
  private bend(id: number, u: number, x: number): Placed {
    const B = this.words.blades[id];
    const s = this.s;
    const leaf = B.y0 < -0.1;
    const o = leaf ? 1 : B.green ? clamp(s.open * 1.5, 0, 1) : clamp(s.open * 1.55 - (1 - B.ord) * 0.55, 0, 1.12);
    const m = (a: number, b: number) => a + (b - a) * o;
    const A = m(B.a0, B.a1) + Math.sin(this.time * 0.9 + B.ph * 1.7) * 0.016 + Math.sin(this.time * 0.37 + B.th * 2) * 0.012;
    const K = m(B.k0, B.k1);
    const tip = B.tip * o;
    const L = B.L * (leaf ? 1 : s.grow);
    let r = B.r0;
    let y = leaf ? 0 : B.y0;
    const du = u / 6;
    for (let i = 0; i < 6; i++) {
      const q = (i + 0.5) * du;
      const f = A + K * q + tip * q * q * q;
      r += L * du * Math.sin(f);
      y += L * du * Math.cos(f);
    }
    const f = A + K * u + tip * u * u * u;
    const er: V3 = [Math.cos(B.th), 0, Math.sin(B.th)];
    const es: V3 = [-er[2], 0, er[0]];
    const T: V3 = [er[0] * Math.sin(f), Math.cos(f), er[2] * Math.sin(f)];
    const N: V3 = [-er[0] * Math.cos(f), Math.sin(f), -er[2] * Math.cos(f)];
    const k = clamp(o, 0, 1);
    const R0 = Math.max(r, 0.09);
    const R = R0 + (B.W * (leaf ? 1.5 : 1.2 + B.ord) - R0) * k;
    const w = clamp(x / R, -1.5, 1.5);
    let p: V3 = [er[0] * r, y, er[2] * r];
    p = add(add(p, es, R * Math.sin(w)), N, R * (1 - Math.cos(w)));
    let n = add([N[0] * Math.cos(w), N[1] * Math.cos(w), N[2] * Math.cos(w)], es, -Math.sin(w));
    let rt = add([es[0] * Math.cos(w), es[1] * Math.cos(w), es[2] * Math.cos(w)], N, Math.sin(w));
    const xx = x / B.W;
    const am = B.ruf * o * u * u * (0.25 + xx * xx);
    const ph = xx * 5.5 + u * 4 + B.ph;
    p = add(p, n, am * Math.sin(ph));
    n = norm(add(n, rt, ((-am * Math.cos(ph) * 5.5) / B.W) * 0.8));
    let up = T;
    if (leaf) p = add(p, this.stem(B.y0));
    else {
      const c = Math.cos(s.tilt);
      const si = Math.sin(s.tilt);
      const nod = (q: V3): V3 => [q[0], q[1] * c - q[2] * si, q[1] * si + q[2] * c];
      p = nod(p);
      n = nod(n);
      rt = nod(rt);
      up = nod(up);
    }
    return { p, r: rt, u: up, n };
  }
  private stem(y: number): V3 {
    const [x, z] = stemAt(y);
    return [x, y, z + Math.tan(this.s.tilt) * y * Math.exp(y * 1.5)];
  }

  /** where word i is right now, and which way it faces */
  where(i: number): Placed & { h: number; w: number } {
    const a = this.words.a;
    const phrase = a[i * 4];
    const b = a[i * 4 + 1];
    const u = a[i * 4 + 2];
    const v = a[i * 4 + 3];
    let h = this.words.b[i * 4];
    let o: Placed;
    const slot = this.slots[0];
    if (slot.kind === 1) {
      const s = this.made.get(slot.name)!;
      const [yaw, pitch, roll] = [s.dir[i * 4], s.dir[i * 4 + 1], s.dir[i * 4 + 2]];
      const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
      const n: V3 = [sy * cp, sp, cy * cp];
      const r0: V3 = [cy, 0, -sy];
      const u0: V3 = [-sp * sy, cp, -sp * cy];
      const turn = (a: V3, b: V3, k: number): V3 => add([a[0] * Math.cos(roll), a[1] * Math.cos(roll), a[2] * Math.cos(roll)], b, k * Math.sin(roll));
      h = s.at[i * 4 + 3] * slot.scale;
      o = { p: [s.at[i * 4] * slot.scale + slot.x, s.at[i * 4 + 1] * slot.scale + slot.y, s.at[i * 4 + 2] * slot.scale + slot.z], n, r: turn(r0, u0, 1), u: turn(u0, r0, -1) };
    } else if (b >= 0) {
      const x = v * this.words.blades[b].W * widthAt(Math.max(u, 0.0005));
      o = this.bend(b, u, x);
      // the shader turns words the right way up; do the same
      if (o.u[1] * 0.88 - o.u[2] * 0.47 < 0) o.u = [-o.u[0], -o.u[1], -o.u[2]];
      if (dot(o.n, sub(this.basis.eye, o.p)) < 0) o.n = [-o.n[0], -o.n[1], -o.n[2]];
    } else if (b === -1) {
      const y = -0.07 - STEM * u;
      const ang = v * Math.PI;
      const er: V3 = [Math.cos(ang), 0, Math.sin(ang)];
      o = { p: add(this.stem(y), er, 0.05), r: [0, 1, 0], u: [-er[2], 0, er[0]], n: er };
    } else o = { p: [0, 0, 0], r: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] };
    return { ...o, h, w: h * this.atlas.aspect[phrase] };
  }

  phraseOf(i: number) {
    return LANGUAGES[this.words.a[i * 4]];
  }

  /** point the second camera straight at a word, the right way up. `fill` is how much of the screen it takes.
      `from`: come in from this side instead of straight on */
  aim(i: number, fill = 0.62, off = 0, from: V3 | null = null) {
    const q = this.where(i);
    if (from) {
      q.n = from;
      // keep the word level in the picture although we look at it from the side
      const k = dot(q.u, from);
      q.u = norm(add(q.u, from, -k));
    }
    const t = Math.tan((this.cam.fov * Math.PI) / 360);
    const dw = q.w / fill / (2 * t * this.aspect);
    const dh = q.h / 0.3 / (2 * t);
    const d = Math.max(dw, dh, 0.16);
    const at = add(q.p, q.u, -off * d * t * 2);
    this.focusTo = { eye: add(at, q.n, d), at, up: q.u };
  }

  /** which side to come in from so nothing is in the way: straight on if possible,
      otherwise closer and closer to where we are looking from now (we can see it from there) */
  approach(i: number, fill = 0.62): V3 | null {
    const was = { focus: this.s.focus, to: this.focusTo, hop: this.s.hop };
    const q = this.where(i);
    const here = norm(sub(this.basis.eye, q.p));
    this.s.hop = 1;
    this.s.focus = 1;
    let best: V3 | null = here;
    let most = 0;
    for (const k of [0, 0.3, 0.55, 0.8, 0.93]) {
      const from = k ? norm(mix3(q.n, here, k)) : null;
      this.aim(i, fill, 0, from);
      const n = this.seen(i, fill);
      if (n > most + 0.04) {
        most = n;
        best = from;
      }
      if (n > 0.9) break;
    }
    this.s.focus = was.focus;
    this.s.hop = was.hop;
    this.focusTo = was.to;
    this.aimCamera();
    return best;
  }
  /** the point of the canvas the camera looks at */
  private get middle(): [number, number] {
    return [((this.s.shiftX + 1) / 2) * this.w, ((1 - this.s.shiftY) / 2) * this.h];
  }

  /** leave the word we are looking at for another one: move `s.hop` from 0 to 1 */
  hopTo(i: number, fill = 0.62, from: V3 | null = null) {
    const b = this.basis;
    const far = Math.hypot(...sub(this.focusTo.at, this.focusTo.eye));
    this.focusFrom = { eye: [...b.eye], at: add(b.eye, b.dir, far), up: [...b.up] };
    this.s.hop = 0;
    this.aim(i, fill, 0, from);
  }

  /** is it part of the plant or the shape (not one of the few that just float)? */
  solid(i: number) {
    return i >= 0 && (this.slots[0].kind !== 0 || this.words.a[i * 4 + 1] >= -1);
  }

  /** a word in this language that faces you, near the front, with nothing in the way */
  find(phrase: number, fill = 0.62, skip = -1) {
    const a = this.words.a;
    const flower = this.slots[0].kind === 0;
    const all: { i: number; sc: number }[] = [];
    for (let i = 0; i < TOTAL; i++) {
      if (a[i * 4] !== phrase || i === skip) continue;
      const b = a[i * 4 + 1];
      if (flower && (b < 0 || b >= PETALS)) continue;
      const q = this.where(i);
      if (q.h <= 0) continue;
      const to = sub(this.basis.eye, q.p);
      let sc = dot(q.n, norm(to)) * 1.2 - Math.hypot(...to) * 0.1;
      if (flower) sc += this.words.blades[b].ord * 0.7 + a[i * 4 + 2] * 0.5 - Math.abs(a[i * 4 + 3]) * 0.35;
      all.push({ i, sc });
    }
    all.sort((x, y) => y.sc - x.sc);
    // look from where the camera will stand: is it really the word in the middle?
    const was = { focus: this.s.focus, to: this.focusTo, hop: this.s.hop };
    this.s.hop = 1;
    let best = all[0]?.i ?? -1;
    let most = 0;
    const t0 = performance.now();
    for (const c of all.slice(0, 24)) {
      this.aim(c.i, fill);
      this.s.focus = 1;
      const n = this.seen(c.i, fill);
      if (n > most) {
        most = n;
        best = c.i;
      }
      // good enough, or she has waited long enough
      if (n > 0.93 || (most > 0.75 && performance.now() - t0 > 90) || (most > 0.6 && performance.now() - t0 > 160)) break;
    }
    this.s.focus = was.focus;
    this.s.hop = was.hop;
    this.focusTo = was.to;
    this.aimCamera();
    return best;
  }

  /** which word is under this point of the canvas (-1: none) */
  pick(px: number, py: number): number {
    const N = PICK;
    const px4 = this.ids(px, py, N, N);
    let best = -1;
    let bd = 1e9;
    for (let y = 0; px4 && y < N; y++)
      for (let x = 0; x < N; x++) {
        const k = (y * N + x) * 4;
        const id = px4[k] + px4[k + 1] * 256;
        if (!id) continue;
        const d = (x - N / 2 + 0.5) ** 2 + (y - N / 2 + 0.5) ** 2;
        if (d < bd) {
          bd = d;
          best = id - 1;
        }
      }
    return best;
  }

  /** how much of the word the camera is looking at can really be seen (0 to 1) */
  private seen(i: number, fill: number) {
    const q = this.where(i);
    const wide = fill * this.w * 0.96;
    const [mx, my] = this.middle;
    const px4 = this.ids(mx, my, wide, Math.max(4, (wide / q.w) * q.h * 0.76));
    let n = 0;
    for (let k = 0; px4 && k < px4.length; k += 4) if (px4[k] + px4[k + 1] * 256 === i + 1) n++;
    return n / (PICK * PICK);
  }

  /** the word numbers in a patch of the screen, drawn small */
  private ids(px: number, py: number, wide: number, high: number): Uint8Array | null {
    if (!this.ok) return null;
    const gl = this.gl;
    const N = PICK;
    if (!this.pickFb) {
      const f = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, N, N);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      const d = gl.createRenderbuffer()!;
      gl.bindRenderbuffer(gl.RENDERBUFFER, d);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, N, N);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
      this.pickFb = { f };
    }
    this.aimCamera();
    // blow up that patch to fill the little buffer
    const nx = (px / this.w) * 2 - 1;
    const ny = 1 - (py / this.h) * 2;
    const sx = this.w / wide;
    const sy = this.h / high;
    const p = new Float32Array(this.basis.vp);
    for (let c = 0; c < 4; c++) {
      p[c * 4] = sx * (this.basis.vp[c * 4] - nx * this.basis.vp[c * 4 + 3]);
      p[c * 4 + 1] = sy * (this.basis.vp[c * 4 + 1] - ny * this.basis.vp[c * 4 + 3]);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.pickFb.f);
    gl.viewport(0, 0, N, N);
    gl.clearColor(0, 0, 0, 0);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
    this.drawPlant(p, true);
    const px4 = new Uint8Array(N * N * 4);
    gl.readPixels(0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, px4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return px4;
  }

  /* ── a finger on the glass ── */

  pointer(x: number, y: number, on: boolean) {
    this.ptr.tx = (x / this.w) * 2 - 1;
    this.ptr.ty = 1 - (y / this.h) * 2;
    if (on && !this.ptr.on && this.ptr.k < 0.02) {
      this.ptr.x = this.ptr.tx;
      this.ptr.y = this.ptr.ty;
    }
    this.ptr.on = on;
  }
  ripple(x: number, y: number) {
    this.ring = { x: (x / this.w) * 2 - 1, y: 1 - (y / this.h) * 2, r: 0, k: 1 };
  }

  /** Text on top of the scene: words in the air fade out before they get there. Up to three
      places, each as big as all its elements together; call it with nothing to end it. */
  leave(...places: (Element | null | undefined)[][]) {
    const c = this.canvas.getBoundingClientRect();
    const boxes = places
      .map((els) => els.map((e) => e?.getBoundingClientRect()).filter((r): r is DOMRect => !!r && r.width > 0))
      .filter((r) => r.length);
    this.room.to = boxes.length && c.width > 1 ? 1 : 0;
    if (!this.room.to) return;
    this.rooms.fill(0);
    boxes.slice(0, 3).forEach((rs, i) => {
      const l = Math.min(...rs.map((r) => r.left)) - c.left;
      const r = Math.max(...rs.map((r) => r.right)) - c.left;
      const t = Math.min(...rs.map((r) => r.top)) - c.top;
      const b = Math.max(...rs.map((r) => r.bottom)) - c.top;
      this.rooms.set([(l + r) / c.width - 1, 1 - (t + b) / c.height, (r - l) / c.width, (b - t) / c.height], i * 4);
    });
  }

  /* ── size ── */

  resize(w: number, h: number) {
    if (w < 2 || h < 2) return;
    this.w = w;
    this.h = h;
    this.aspect = w / h;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const most = this.locked ? 9e6 : 2.6e6;
    const k = Math.min(dpr, Math.sqrt(most / (w * h))) * this.scale;
    const pw = Math.max(2, Math.round(w * k));
    const ph = Math.max(2, Math.round(h * k));
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
      // a canvas that changes its size is empty: fill it before anybody sees it
      if (this.raf) this.draw();
    }
  }

  private buffers(flat: boolean) {
    const gl = this.gl;
    const w = this.canvas.width;
    const h = this.canvas.height;
    if (this.fb && this.fb.w === w && this.fb.h === h && this.fb.flat === flat) return this.fb;
    const o = this.fb;
    if (o) {
      gl.deleteFramebuffer(o.ms);
      gl.deleteRenderbuffer(o.col);
      gl.deleteRenderbuffer(o.dep);
      gl.deleteFramebuffer(o.res);
      gl.deleteTexture(o.tex);
      gl.deleteFramebuffer(o.a);
      gl.deleteTexture(o.at);
      gl.deleteFramebuffer(o.b);
      gl.deleteTexture(o.bt);
    }
    const target = (tw: number, th: number) => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, tw, th);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const f = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t, f };
    };
    let ms: WebGLFramebuffer | null = null;
    let col: WebGLRenderbuffer | null = null;
    let dep: WebGLRenderbuffer | null = null;
    if (!flat) {
      const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number);
      ms = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
      col = gl.createRenderbuffer()!;
      gl.bindRenderbuffer(gl.RENDERBUFFER, col);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, col);
      dep = gl.createRenderbuffer()!;
      gl.bindRenderbuffer(gl.RENDERBUFFER, dep);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dep);
    }
    const r = target(w, h);
    const bw = Math.max(2, w >> 2);
    const bh = Math.max(2, h >> 2);
    const a = target(bw, bh);
    const b = target(bw, bh);
    this.fb = { flat, ms, col, dep, res: r.f, tex: r.t, a: a.f, at: a.t, b: b.f, bt: b.t, w, h };
    return this.fb;
  }

  /* ── drawing ── */

  private aimCamera() {
    const c = this.cam;
    const cp = Math.cos(c.pitch);
    const at0: V3 = [c.x, c.y, c.z];
    let eye: V3 = [c.x + Math.sin(c.yaw) * cp * c.dist, c.y + Math.sin(c.pitch) * c.dist, c.z + Math.cos(c.yaw) * cp * c.dist];
    let at = at0;
    let up: V3 = [0, 1, 0];
    const k = this.s.focus;
    if (k > 0) {
      let f = this.focusTo;
      const h = this.s.hop;
      if (h < 1) {
        // from word to word: up over the petals and down again, never through them
        const a = this.focusFrom;
        const e = mix3(a.eye, f.eye, h);
        const o = mix3(a.at, f.at, h);
        const lift = Math.sin(h * Math.PI) * (0.12 + 0.6 * Math.hypot(...sub(f.at, a.at)));
        f = { eye: add(e, norm(sub(e, o)), lift), at: o, up: norm(mix3(a.up, f.up, h)) };
      }
      // come in along a curve: turn to the word first, then fall towards it
      eye = mix3(eye, f.eye, k);
      at = mix3(at, f.at, clamp(k * 1.25, 0, 1));
      up = norm(mix3(up, f.up, k));
    }
    const dir = norm(sub(at, eye));
    const right = norm(cross(dir, up));
    const u = cross(right, dir);
    const b = this.basis;
    b.eye = eye;
    b.right = right;
    b.up = u;
    b.dir = dir;
    const v = b.view;
    v.set([right[0], u[0], -dir[0], 0, right[1], u[1], -dir[1], 0, right[2], u[2], -dir[2], 0, -dot(right, eye), -dot(u, eye), dot(dir, eye), 1]);
    const f = 1 / Math.tan((c.fov * Math.PI) / 360);
    const near = clamp(Math.hypot(...sub(at, eye)) * 0.04, 0.004, 0.2);
    const far = 60;
    const p = b.proj;
    p.fill(0);
    p[0] = f / this.aspect;
    p[5] = f;
    p[8] = -this.s.shiftX;
    p[9] = -this.s.shiftY;
    p[10] = (far + near) / (near - far);
    p[11] = -1;
    p[14] = (2 * far * near) / (near - far);
    const m = b.vp;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) m[i * 4 + j] = p[j] * v[i * 4] + p[4 + j] * v[i * 4 + 1] + p[8 + j] * v[i * 4 + 2] + p[12 + j] * v[i * 4 + 3];
  }

  private bind(unit: number, t: WebGLTexture | undefined, loc: WebGLUniformLocation | null | undefined) {
    if (!loc) return;
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t ?? this.tex.grey);
    gl.uniform1i(loc, unit);
  }

  private common(P: Prog, vp: Float32Array) {
    const gl = this.gl;
    const s = this.s;
    const u = P.u;
    gl.useProgram(P.p);
    this.bind(0, this.tex.blades, u.uBlades);
    gl.uniformMatrix4fv(u.uVP, false, vp);
    gl.uniform3fv(u.uEye, this.basis.eye);
    gl.uniform1f(u.uTime, this.time);
    gl.uniform1f(u.uOpen, s.open);
    gl.uniform1f(u.uGrow, s.grow);
    gl.uniform1f(u.uTilt, s.tilt);
    gl.uniform1f(u.uBuild, s.build);
    gl.uniform1f(u.uBeat, s.beat);
    gl.uniform1f(u.uFoot, s.foot);
  }

  private place(slot: Slot): [number, number, number, number] {
    if (slot.kind !== 2) return [slot.x, slot.y, slot.z, slot.scale];
    // one unit of a screen shape is one CSS pixel
    const t = Math.tan((this.cam.fov * Math.PI) / 360);
    const d = slot.z;
    const k = (2 * d * t) / this.h;
    return [slot.x * k - this.s.shiftX * t * d * this.aspect, slot.y * k - this.s.shiftY * t * d, d, k * slot.scale];
  }

  private body(slot: Slot, k: number, vp: Float32Array, picking: boolean) {
    const b = slot.kind === 1 ? this.hold(slot.name).body : undefined;
    if (!b || k <= 0.002) return;
    const gl = this.gl;
    const u = this.solidP.u;
    gl.useProgram(this.solidP.p);
    gl.uniformMatrix4fv(u.uVP, false, vp);
    gl.uniform4f(u.uPlace, slot.x, slot.y, slot.z, slot.scale);
    gl.uniform3fv(u.uEye, this.basis.eye);
    gl.uniform3fv(u.uCol, b.solid.col);
    gl.uniform3fv(u.uRim, b.solid.rim);
    gl.uniform1f(u.uK, picking ? 9 : k);
    gl.uniform1f(u.uBeat, this.s.beat);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    if (picking) gl.colorMask(false, false, false, false);
    gl.bindVertexArray(b.vao);
    gl.drawElements(gl.TRIANGLES, b.n, gl.UNSIGNED_SHORT, 0);
    if (picking) gl.colorMask(true, true, true, true);
  }

  private drawPlant(vp: Float32Array, picking: boolean) {
    const gl = this.gl;
    const s = this.s;
    const [A, B] = this.slots;
    // make any new textures before binding the ones this frame reads
    const ha = A.kind ? this.hold(A.name) : null;
    const hb = B.kind ? this.hold(B.name) : null;
    const m = s.morph;
    // the satin goes when the words go, and stays when only a few of them leave
    const few = B.kind !== 0 && !!this.made.get(B.name)?.home;
    const out = (A.kind ? 0 : few ? 1 : 1 - clamp(m * 2.4, 0, 1)) + (B.kind ? 0 : clamp(m * 2.4 - 1.4, 0, 1));
    const back = s.back * clamp(out, 0, 1);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);

    if (back > 0.002 && s.build > 0.04) {
      this.common(this.mesh, vp);
      gl.uniform1i(this.mesh.u.uCount, this.words.blades.length);
      gl.uniform1f(this.mesh.u.uBack, picking ? 9 : back);
      gl.uniform1f(this.mesh.u.uDim, s.dim * s.glow);
      gl.depthMask(true);
      if (picking) gl.colorMask(false, false, false, false);
      gl.bindVertexArray(this.vMesh);
      gl.drawElementsInstanced(gl.TRIANGLES, this.nMesh, gl.UNSIGNED_SHORT, 0, this.words.blades.length + 1);
      if (picking) gl.colorMask(true, true, true, true);
    }

    // a shape that is still being written has no body yet
    this.body(A, (1 - clamp(m * 2.4, 0, 1)) * clamp((s.build - 0.4) / 0.5, 0, 1), vp, picking);
    this.body(B, clamp(m * 2.6 - 1.5, 0, 1), vp, picking);

    if (!picking && s.page > 0.002 && this.tex.photo) {
      const slot = A.tint === "photo" ? A : B;
      const u = this.pageP.u;
      gl.useProgram(this.pageP.p);
      gl.uniformMatrix4fv(u.uVP, false, vp);
      gl.uniform4f(u.uPlace, slot.x, slot.y, slot.z, slot.scale);
      gl.uniform4f(u.uPage, this.pageWH[0], this.pageWH[1], 0, 0);
      gl.uniform4fv(u.uCrop, this.photo?.crop ?? [0, 0, 1, 1]);
      gl.uniform3f(u.uLook, s.lookX, s.lookY, s.page);
      this.bind(1, this.tex.photo, u.uPhoto);
      this.bind(2, this.tex.depth, u.uDepth);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.bindVertexArray(this.vQuad);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    if (s.build <= 0) return;
    this.common(this.word, vp);
    const u = this.word.u;
    const b = this.basis;
    gl.uniform2i(u.uKind, A.kind, B.kind);
    gl.uniform2i(u.uTint, TINT[A.tint], TINT[B.tint]);
    gl.uniform4fv(u.uPlaceA, this.place(A));
    gl.uniform4fv(u.uPlaceB, this.place(B));
    gl.uniform4f(u.uPage, this.pageWH[0], this.pageWH[1], 0, 0);
    gl.uniform4fv(u.uCrop, this.photo?.crop ?? [0, 0, 1, 1]);
    gl.uniform1f(u.uMorph, m);
    gl.uniform1f(u.uSwirl, s.swirl);
    gl.uniform1f(u.uAir, s.air);
    gl.uniform1f(u.uGlow, s.glow);
    gl.uniform1f(u.uInk, picking ? 1 : s.ink);
    gl.uniform1f(u.uAspect, this.aspect);
    // a word starts just outside the screen, also when the camera is far away
    gl.uniform1f(u.uSide, Math.max(0.55, Math.min(this.aspect, 1.5), ((this.cam.dist - 2) * this.tan * this.aspect) / 3.2));
    gl.uniform3fv(u.uRight, b.right);
    gl.uniform3fv(u.uUp, b.up);
    gl.uniform3fv(u.uDir, b.dir);
    gl.uniform4f(u.uPtr, this.ptr.x, this.ptr.y, picking ? 0 : this.ptr.k, 26);
    gl.uniform4f(u.uRing, this.ring.x, this.ring.y, this.ring.r, picking ? 0 : this.ring.k);
    gl.uniform1i(u.uPick, picking ? 1 : 0);
    gl.uniform4fv(u["uRoom[0]"], this.rooms);
    gl.uniform3f(u.uRoomK, this.canvas.width, this.canvas.height, picking ? 0 : this.room.k);
    gl.uniform1i(u.uHot, this.hot);
    gl.uniform1i(u.uLang, this.lang);
    gl.uniform1f(u.uLit, picking || this.lang < 0 ? 0 : s.lit);
    this.bind(1, this.tex.atlas, u.uAtlas);
    this.bind(2, this.tex.rects, u.uRects);
    this.bind(3, ha?.at ?? this.tex.none, u.uAtA);
    this.bind(4, ha?.dir ?? this.tex.none, u.uDirA);
    this.bind(5, hb?.at ?? this.tex.none, u.uAtB);
    this.bind(6, hb?.dir ?? this.tex.none, u.uDirB);
    this.bind(7, this.tex.photo, u.uPhoto);
    if (!picking) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
    } else gl.depthMask(true);
    gl.bindVertexArray(this.vWord);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, TOTAL);
  }

  /** draw exactly one frame */
  draw() {
    if (!this.ok) return;
    const gl = this.gl;
    const s = this.s;
    this.aimCamera();
    const alone = this.scenes.some((c) => c.alone);
    const f = this.buffers(alone);
    gl.bindFramebuffer(gl.FRAMEBUFFER, alone ? f.res : f.ms);
    gl.viewport(0, 0, f.w, f.h);
    gl.depthMask(true);
    if (!alone) gl.clear(gl.DEPTH_BUFFER_BIT);

    if (!alone) {
      // the evening behind it, brightest where the flower is
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(this.sky.p);
      const vp = this.basis.vp;
      const hw = vp[15] || 1;
      const near = clamp(1 - s.focus * 0.7, 0.2, 1);
      gl.uniform4f(this.sky.u.uSun, vp[12] / hw, vp[13] / hw, s.sun * near, 1.5);
      gl.uniform1f(this.sky.u.uAspect, this.aspect);
      gl.uniform1f(this.sky.u.uTime, this.time);
      gl.uniform1f(this.sky.u.uWarm, s.warm);
      gl.bindVertexArray(this.vTri);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      for (const c of this.scenes) if (c.under) c.draw(this);
      gl.disable(gl.BLEND);
      gl.depthMask(true);

      this.drawPlant(vp, false);
    }
    for (const c of this.scenes) if (!c.under || alone) c.draw(this);

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    if (!alone) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f.ms);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, f.res);
      gl.blitFramebuffer(0, 0, f.w, f.h, 0, 0, f.w, f.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }

    // no glow over the real photo: it would bleach their faces
    const film = clamp(this.film, 0, 1);
    const halo = this.scale < 0.6 && !this.locked ? 0 : s.halo * (1 - 0.95 * clamp(s.page, 0, 1));
    gl.bindVertexArray(this.vTri);
    if (halo > 0) {
      const bw = Math.max(2, f.w >> 2);
      const bh = Math.max(2, f.h >> 2);
      gl.useProgram(this.blur.p);
      gl.viewport(0, 0, bw, bh);
      const pass = (from: WebGLTexture, to: WebGLFramebuffer, x: number, y: number, cut: number) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, to);
        this.bind(0, from, this.blur.u.uT);
        gl.uniform2f(this.blur.u.uStep, x / bw, y / bh);
        gl.uniform1f(this.blur.u.uCut, cut);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      pass(f.tex, f.a, 1, 0, 0.55 + 0.23 * film);
      pass(f.at, f.b, 0, 1, -1);
      pass(f.bt, f.a, 2.8, 0, -1);
      pass(f.at, f.b, 0, 2.8, -1);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, f.w, f.h);
    gl.useProgram(this.final.p);
    this.bind(0, f.tex, this.final.u.uT);
    this.bind(1, f.bt, this.final.u.uB);
    gl.uniform4f(this.final.u.uFx, halo, s.vignette, s.split, s.flash);
    gl.uniform1f(this.final.u.uTime, this.time);
    gl.uniform1f(this.final.u.uAspect, this.aspect);
    gl.uniform1f(this.final.u.uFilm, film);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  step(dt: number) {
    this.time += dt;
    const p = this.ptr;
    const k = 1 - Math.exp(-dt * 11);
    p.x += (p.tx - p.x) * k;
    p.y += (p.ty - p.y) * k;
    p.k += ((p.on ? 1 : 0) - p.k) * (1 - Math.exp(-dt * (p.on ? 9 : 3)));
    this.room.k += (this.room.to - this.room.k) * (1 - Math.exp(-dt * 5));
    const r = this.ring;
    if (r.k > 0) {
      r.r += dt * 1.7;
      r.k = Math.max(0, r.k - dt * 0.75);
    }
    this.onFrame?.(dt, this.time);
  }

  get running() {
    return this.raf !== 0;
  }
  start() {
    if (this.raf || !this.gl) return;
    this.last = performance.now();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      const ms = now - this.last;
      this.last = now;
      this.tune(ms);
      this.step(Math.min(0.05, ms / 1000));
      this.draw();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** how many of the pixels are drawn (1: all of them) */
  get pixels() {
    return this.scale;
  }
  quality(k: number) {
    this.slow = this.fast = 0;
    if (this.locked) return;
    this.scale = clamp(k, 0.42, 1);
    this.resize(this.w, this.h);
  }
  /** draw this picture and wait until it is really finished: how long it takes here, in ms */
  cost() {
    if (!this.ok) return 0;
    const gl = this.gl;
    const px = new Uint8Array(4);
    this.draw();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const t = performance.now();
    this.draw();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return performance.now() - t;
  }

  /** if the phone is struggling, draw fewer pixels; if it is bored, draw more */
  private tune(ms: number) {
    if (this.locked || ms > 400) return;
    if (ms > (this.steady ? 42 : 26)) this.slow++;
    else this.slow = Math.max(0, this.slow - 0.5);
    if (ms < 18) this.fast++;
    else this.fast = 0;
    if (this.slow > 24 && this.scale > 0.42) {
      this.quality(this.scale * 0.8);
      this.fast = -600;
    } else if (!this.steady && this.fast > 420 && this.scale < 0.95) this.quality(this.scale * 1.12);
  }

  get tan() {
    return Math.tan((this.cam.fov * Math.PI) / 360);
  }
  get aspects() {
    return this.atlas.aspect;
  }
}
