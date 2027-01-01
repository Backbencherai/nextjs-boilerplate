import { LinearSRGBColorSpace, NoToneMapping, PerspectiveCamera, Scene, Vector3, WebGLRenderer, WebGLRenderTarget, type Object3D } from "three";
import { Lens, type Glass } from "./lens";
import { light, tiny } from "./light";

export interface World { readonly scene: Scene; readonly cam: PerspectiveCamera; before?(stage: Stage): void }
/** where the eye is, what it looks at, how it is turned, and where the middle sits on the screen (in halves of it) */
export type Shot = { at: Vector3; to: Vector3; fov: number; roll?: number; shiftX?: number; shiftY?: number; near?: number; far?: number };
const MOST = 2.6e6, /** smaller than this it is never drawn */ LOW = .42;

/* One picture: the scene goes through the lens and onto the page. It lowers its own resolution when a device cannot keep up. */
export class Stage {
  readonly gl: WebGLRenderer; readonly time = { value: 0 }; readonly lens = new Lens(); width = 1; height = 1; cssW = 1; cssH = 1;
  readonly sized: ((w: number, h: number) => void)[] = [];
  private scale = 1; private locked = false; private fixed = 0;
  constructor(readonly canvas: HTMLCanvasElement, public maxDpr = tiny ? 1.2 : light ? 1.5 : 1.8) {
    // a picture without holes: with an alpha channel the page behind it would shine through every soft edge
    const how = { alpha: false, antialias: false, stencil: false, depth: true, powerPreference: "high-performance", preserveDrawingBuffer: false } as const, context = canvas.getContext("webgl2", how) as WebGL2RenderingContext | null; if (!context) throw new Error("no webgl2"); this.gl = new WebGLRenderer({ canvas, context, ...how });
    this.gl.outputColorSpace = LinearSRGBColorSpace; this.gl.toneMapping = NoToneMapping; this.gl.info.autoReset = false; this.gl.autoClear = false; this.gl.setClearColor(0x000000, 1);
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
    c.position.copy(s.at); { /* turned around the line of sight, also when it looks straight down */ const d = s.to.clone().sub(s.at).normalize(), r = new Vector3().crossVectors(d, new Vector3(0, 1, 0)).normalize(), u = new Vector3().crossVectors(r, d), a = s.roll ?? 0; c.up.copy(u.multiplyScalar(Math.cos(a)).addScaledVector(r, Math.sin(a))); } c.fov = s.fov; c.aspect = this.aspect; c.near = s.near ?? c.near; c.far = s.far ?? c.far; c.lookAt(s.to); c.updateProjectionMatrix();
    c.projectionMatrix.elements[8] = -(s.shiftX ?? 0); c.projectionMatrix.elements[9] = -(s.shiftY ?? 0); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld(true);
  }
  draw(w: World, g: Glass) { const { gl } = this; gl.info.reset(); w.before?.(this); this.lens.open(gl, this.width, this.height); gl.render(w.scene, w.cam); this.lens.close(gl, g, this.time.value); }
  private nook: WebGLRenderTarget | null = null;
  /** drawn once where nobody sees it: from then on the chip has it, and nothing stumbles when it appears */
  greet(m: Object3D, c: PerspectiveCamera) { const was = this.gl.getRenderTarget(), v = m.visible; m.visible = true; this.gl.setRenderTarget((this.nook ??= new WebGLRenderTarget(4, 4))); this.gl.render(m as Scene, c); this.gl.setRenderTarget(was); m.visible = v; }
  /** a picture to keep, w by h dots */
  still(draw: () => void, w: number, h: number, type = "image/jpeg", fine = .93): Promise<Blob | null> {
    const a = this.cssW, b = this.cssH; this.fixed = 1; this.cssW = w; this.cssH = h; this.apply(); draw(); const p = new Promise<Blob | null>((r) => this.canvas.toBlob(r, type, fine)); this.fixed = 0; this.cssW = a; this.cssH = b; this.apply(); draw(); return p;
  }

  /** for a moment everything believes that the screen is this large; the page itself does not change */
  like<T>(w: number, h: number, f: () => T): T { const a = this.cssW, b = this.cssH; this.cssW = w; this.cssH = h; this.sized.forEach((g) => g(w, h)); try { return f(); } finally { this.cssW = a; this.cssH = b; this.sized.forEach((g) => g(this.width, this.height)); } }

  private took: number[] = []; private total = 0; private stuck = 0; private cap = 9; private rest = 3; private fine = 0; private goal = 1; private big = 0; private then = 0; private brisk = false;
  private to(scale: number, rest: number) { this.scale = scale; this.rest = rest; this.apply(); }
  /** too slow at this size: smaller, and never quite as large again */
  private less(avg: number) { this.cap = this.scale; this.brisk = false; const by = avg > 60 ? .5 : avg > 31.5 ? .6 : Math.min(.92, Math.max(.68, (17 * this.goal) / avg)); this.to(this.fine && this.fine < this.scale ? this.fine : Math.max(LOW, this.scale * by), 7); }
  /** everything is there now and the chip has nothing else to do: what was too much a moment ago may be easy from here on */
  fresh() { this.cap = 9; this.rest = 1; this.big = this.then = this.fine = 0; this.brisk = true; this.took.length = this.total = 0; }
  /** called once per picture with the time since the last one; keeps everything smooth on every phone.
      busy: other things are being made ready at the same time. Then only the quicker half of the pictures tells what the chip can do */
  pace(ms: number, busy = false) {
    if (this.locked) return;
    // one very long picture is a hiccup. Three in a row are a computer that cannot keep up
    if (ms > 260) { if (++this.stuck < 3) return; this.stuck = this.total = this.took.length = 0; if (this.scale > LOW) this.less(ms); return; } this.stuck = 0;
    const l = this.took; l.push(ms); this.total += ms; if (l.length < 40 && (this.total < (busy ? 1500 : 900) || l.length < 6)) return;
    if (busy) { l.sort((a, b) => a - b); l.length = Math.ceil(l.length / 2); }
    const avg = l.reduce((a, b) => a + b, 0) / l.length; l.length = this.total = 0;
    if (this.goal > 1 && avg < 26) { this.goal = 1; this.rest = 3; } const slow = avg > 21.5 * this.goal;
    // much smaller and still just as slow (a phone that saves its battery shows 30 a second and not one more): then the size is not the reason, and it gets the sharp one back
    if (slow && this.then && this.scale * 1.6 < this.big && avg > this.then * .82) { this.goal = (avg * 1.13) / 21.5; this.cap = 9; const { big } = this; this.big = this.then = 0; return this.to(big, 3); }
    if (slow && this.scale > this.big) { this.big = this.scale; this.then = avg; }
    if (!slow) this.fine = this.scale;
    if (slow && this.scale > LOW) this.less(avg);
    else if (avg < (this.goal > 1 ? 35 : 17.6) && this.scale < 1 && --this.rest <= 0) { const next = Math.min(1, this.scale * 1.12); if (next < this.cap * .99) this.to(next, this.brisk ? 1 : 4); else this.rest = 4; }
  }
}
