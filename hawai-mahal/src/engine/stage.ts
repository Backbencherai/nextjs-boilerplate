import { LinearSRGBColorSpace, NoToneMapping, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import { light, tiny } from "./light";

export interface World { readonly scene: Scene; readonly cam: PerspectiveCamera; before?(stage: Stage): void }
/** where the eye is, what it looks at, how it is turned, and where the middle sits on the screen (in halves of it) */
export type Shot = { at: Vector3; to: Vector3; fov: number; roll?: number; shiftX?: number; shiftY?: number; near?: number; far?: number };
const MOST = 3.4e6;

/* Draws straight onto the page: every surface brings its own film curve along, and the chip smooths the edges.
   That is the fastest way there is on a phone. It lowers its own resolution when a device cannot keep up. */
export class Stage {
  readonly gl: WebGLRenderer; readonly time = { value: 0 }; width = 1; height = 1; cssW = 1; cssH = 1;
  readonly sized: ((w: number, h: number) => void)[] = [];
  private scale = 1; private locked = false; private fixed = 0;
  constructor(readonly canvas: HTMLCanvasElement, public maxDpr = tiny ? 1.35 : light ? 1.7 : 2) {
    // a picture without holes: with an alpha channel the page behind it would shine through every soft edge
    const how = { alpha: false, antialias: true, stencil: false, depth: true, powerPreference: "high-performance", preserveDrawingBuffer: false } as const, context = canvas.getContext("webgl2", how) as WebGL2RenderingContext | null; if (!context) throw new Error("no webgl2"); this.gl = new WebGLRenderer({ canvas, context, ...how });
    this.gl.outputColorSpace = LinearSRGBColorSpace; this.gl.toneMapping = NoToneMapping; this.gl.info.autoReset = false; this.gl.autoClear = false; this.gl.setClearColor(0xffffff, 1);
  }
  get aspect() { return this.cssW / this.cssH; }
  get dpr() { return this.height / Math.max(1, this.cssH); }
  resize(cssW: number, cssH: number) { this.cssW = Math.max(1, cssW); this.cssH = Math.max(1, cssH); this.apply(); }
  /** a fixed resolution (tests), or let the stage decide */
  lock(scale: number | null) { this.locked = scale !== null; if (scale) this.scale = scale; this.apply(); }
  private apply() {
    const want = Math.min(this.maxDpr, window.devicePixelRatio || 1), dpr = this.fixed || Math.min(want, Math.sqrt(MOST / (this.cssW * this.cssH))) * this.scale, w = Math.max(2, Math.round(this.cssW * dpr)), h = Math.max(2, Math.round(this.cssH * dpr));
    if (w === this.width && h === this.height) return; this.width = w; this.height = h; this.gl.setPixelRatio(1); this.gl.setSize(w, h, false); this.sized.forEach((f) => f(w, h));
  }
  shoot(c: PerspectiveCamera, s: Shot) {
    c.position.copy(s.at); c.up.set(Math.sin(s.roll ?? 0), Math.cos(s.roll ?? 0), 0); c.fov = s.fov; c.aspect = this.aspect; c.near = s.near ?? c.near; c.far = s.far ?? c.far; c.lookAt(s.to); c.updateProjectionMatrix();
    c.projectionMatrix.elements[8] = -(s.shiftX ?? 0); c.projectionMatrix.elements[9] = -(s.shiftY ?? 0); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld(true);
  }
  draw(w: World) { const { gl } = this; gl.info.reset(); w.before?.(this); gl.setRenderTarget(null); gl.clear(); gl.render(w.scene, w.cam); }
  /** a picture to keep, w by h dots */
  still(draw: () => void, w: number, h: number, type = "image/jpeg", fine = .93): Promise<Blob | null> {
    const a = this.cssW, b = this.cssH; this.fixed = 1; this.cssW = w; this.cssH = h; this.apply(); draw(); const p = new Promise<Blob | null>((r) => this.canvas.toBlob(r, type, fine)); this.fixed = 0; this.cssW = a; this.cssH = b; this.apply(); draw(); return p;
  }

  /** for a moment everything believes that the screen is this large; the page itself does not change */
  like<T>(w: number, h: number, f: () => T): T { const a = this.cssW, b = this.cssH; this.cssW = w; this.cssH = h; this.sized.forEach((g) => g(w, h)); try { return f(); } finally { this.cssW = a; this.cssH = b; this.sized.forEach((g) => g(this.width, this.height)); } }

  private sum = 0; private n = 0; private cap = 9; private rest = 3; private fine = 0; private goal = 1; private even = 0; private lows: number[] = [];
  /** called while there is little to draw: a phone that saves its battery shows 30 pictures a second and not one more */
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
