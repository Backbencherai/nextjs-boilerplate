import { HalfFloatType, LinearFilter, LinearSRGBColorSpace, NoToneMapping, PerspectiveCamera, RGBAFormat, Scene, UnsignedByteType, Vector2, Vector3, WebGLRenderTarget, WebGLRenderer } from "three";
import { light, tiny } from "./light";
import { Post } from "./post";
import { probe, type Canvas } from "./probe";

export interface World {
  readonly scene: Scene; readonly cam: PerspectiveCamera;
  /** pictures it needs before the big one is drawn (shadows, what is behind a door) */
  before?(stage: Stage): void;
  look?: Partial<Look>;
}
export type Look = { exposure: number; glow: number; /** light above this glows */ cut: number; vignette: number; grain: number; fade: number; fadeColor: [number, number, number]; tint: [number, number, number]; /** flying fast: everything streams away from this point */ rush: number; mid: [number, number]; /** glass at the edge of a lens */ warp: number; /** the lens is open */ blur: boolean };
const PLAIN: Look = { exposure: 1, glow: .3, cut: .9, vignette: .42, grain: .024, fade: 1, fadeColor: [0, 0, 0], tint: [1, 1, 1], rush: 0, mid: [.5, .5], warp: 0, blur: true };
const MOST = 3.6e6;
/** where the eye is, what it looks at, how it is turned, and where the middle sits on the screen (in halves of it) */
export type Shot = { at: Vector3; to: Vector3; fov: number; roll?: number; shiftX?: number; shiftY?: number; near?: number; far?: number };

/* Draws one world: first into a picture with room for very bright light, then lens, glow and film.
   It lowers its own resolution when a device cannot keep up. */
export class Stage {
  readonly gl: WebGLRenderer; readonly post: Post; readonly time = { value: 0 }; readonly hdr: boolean; private can: Canvas;
  width = 1; height = 1; cssW = 1; cssH = 1; main!: WebGLRenderTarget;
  readonly sized: ((w: number, h: number) => void)[] = [];
  private scale = 1; private locked = false; private fixed = 0;

  constructor(readonly canvas: HTMLCanvasElement, public maxDpr = tiny ? 1.4 : light ? 1.7 : 2) {
    this.gl = new WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: "high-performance" });
    this.gl.outputColorSpace = LinearSRGBColorSpace; this.gl.toneMapping = NoToneMapping; this.gl.info.autoReset = false; this.gl.autoClear = false;
    const c = this.gl.getContext(); this.can = probe(c as WebGL2RenderingContext); this.hdr = this.can.hdr; this.gl.resetState(); c.getExtension("OES_texture_float_linear");
    this.post = new Post(this); this.gl.setClearColor(0x000000, 1);
  }
  get aspect() { return this.cssW / this.cssH; }
  get dpr() { return this.height / Math.max(1, this.cssH); }
  resize(cssW: number, cssH: number) { this.cssW = Math.max(1, cssW); this.cssH = Math.max(1, cssH); this.apply(); }
  /** a fixed resolution (tests), or let the stage decide */
  lock(scale: number | null) { this.locked = scale !== null; if (scale) this.scale = scale; this.apply(); }
  private apply() {
    const want = Math.min(this.maxDpr, window.devicePixelRatio || 1), dpr = this.fixed || Math.min(want, Math.sqrt(MOST / (this.cssW * this.cssH))) * this.scale, w = Math.max(2, Math.round(this.cssW * dpr)), h = Math.max(2, Math.round(this.cssH * dpr));
    if (w === this.width && h === this.height && this.main) return;
    this.width = w; this.height = h; this.gl.setPixelRatio(1); this.gl.setSize(w, h, false); this.main?.dispose(); this.main = this.target(w, h, { samples: Math.min(this.can.samples, light ? 2 : 4), depth: true }); this.post.resize(w, h); this.sized.forEach((f) => f(w, h));
  }
  target(w: number, h: number, o: { samples?: number; depth?: boolean } = {}) {
    const ten = this.can.ten ? { internalFormat: "RGB10_A2" as const, type: "UNSIGNED_INT_2_10_10_10_REV" as never } : {};
    return new WebGLRenderTarget(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)), { type: this.hdr ? HalfFloatType : UnsignedByteType, format: RGBAFormat, colorSpace: LinearSRGBColorSpace, samples: o.samples ?? 0, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: !!o.depth, resolveDepthBuffer: false, generateMipmaps: false, ...ten });
  }
  shoot(c: PerspectiveCamera, s: Shot) {
    c.position.copy(s.at); c.up.set(Math.sin(s.roll ?? 0), Math.cos(s.roll ?? 0), 0); c.fov = s.fov; c.aspect = this.aspect; c.near = s.near ?? c.near; c.far = s.far ?? c.far; c.lookAt(s.to); c.updateProjectionMatrix();
    c.projectionMatrix.elements[8] = -(s.shiftX ?? 0); c.projectionMatrix.elements[9] = -(s.shiftY ?? 0); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld(true);
  }
  /** fade: how much of it is seen, on top of what the world itself wants */
  draw(w: World, fade = 1, to: WebGLRenderTarget | null = null) {
    const { gl } = this, u = this.post.film.uniforms, l = { ...PLAIN, ...w.look };
    gl.info.reset(); w.before?.(this); gl.setRenderTarget(this.main); gl.clear(); gl.render(w.scene, w.cam);
    u.uTime.value = this.time.value; this.post.down.uniforms.uCut.value = l.cut; u.uExposure.value = l.exposure; u.uGlow.value = l.glow; u.uVignette.value = l.vignette; u.uGrain.value = l.grain; u.uFade.value = l.fade * fade; u.uRush.value = l.rush; u.uWarp.value = l.warp; (u.uMid.value as Vector2).set(...l.mid);
    (u.uFadeColor.value as Vector3).set(...l.fadeColor); (u.uTint.value as Vector3).set(...l.tint);
    this.post.run(this.main.texture, this.width, this.height, l.blur && this.hdr, to);
  }

  /** a picture to keep, w by h dots. make: puts everything in its place for it, once for the picture and once more for the page */
  still(make: () => World, w: number, h: number, type = "image/jpeg", fine = .93): Promise<Blob | null> {
    const a = this.cssW, b = this.cssH; this.fixed = 1; this.cssW = w; this.cssH = h; this.apply(); this.draw(make()); const p = new Promise<Blob | null>((r) => this.canvas.toBlob(r, type, fine)); this.fixed = 0; this.cssW = a; this.cssH = b; this.apply(); this.draw(make()); return p;
  }

  private sum = 0; private n = 0; private cap = 9; private rest = 3; private fine = 0; private goal = 1; private even = 0; private lows: number[] = [];
  /** called while there is nothing to draw yet: a phone that saves its battery shows 30 pictures a second and not one more */
  idle(ms: number) { if (ms > 200 || this.lows.length > 120) return; const l = this.lows; l.push(ms); if (l.length >= 24 && l.length % 8 === 0) this.goal = [...l].sort((a, b) => a - b)[l.length >> 2] > 30 ? 1.75 : 1; }
  /** called once per picture with the time since the last one; keeps everything smooth on every phone */
  pace(ms: number) {
    if (this.locked || ms > 260) return; this.sum += ms; if (++this.n < 40) return;
    const avg = this.sum / this.n, slow = avg > 21.5 * this.goal; this.sum = this.n = 0; const to = (scale: number, rest: number) => { this.scale = scale; this.rest = rest; this.apply(); };
    if (this.goal > 1 && avg < 26) { this.goal = 1; this.rest = 3; }
    // 30 a second even with the smallest picture: then the size is not the reason, and it gets the sharp one back
    if (avg > 31.5 && avg < 36) this.even = Math.max(this.even, this.scale);
    if (slow && avg < 36 && this.scale <= .43 && this.even > this.scale) { this.goal = 1.75; this.cap = 9; return to(this.even, 3); }
    if (!slow) this.fine = this.scale;
    if (slow && this.scale > .42) { this.cap = this.scale; to(this.fine && this.fine < this.scale ? this.fine : Math.max(.42, this.scale * Math.min(.92, Math.max(.68, (17 * this.goal) / avg))), 7); }
    else if (avg < (this.goal > 1 ? 35 : 17.6) && this.scale < 1 && --this.rest <= 0) { const next = Math.min(1, this.scale * 1.12); if (next < this.cap * .99) to(next, 4); else this.rest = 4; }
  }
}
