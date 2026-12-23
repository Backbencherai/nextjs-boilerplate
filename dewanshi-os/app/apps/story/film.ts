import { gsap, touch } from "../../lib/gsap";
import { Reel, move, mul, turn, type Crop, type Print } from "../../lib/reel";
import { sfx } from "../../lib/sfx";
import { buzz } from "../../lib/haptic";
import { loadFont } from "../../lib/fonts";
import { cropFor, focus, story as S } from "../../content";

/* The film. One screen of scrolling is one unit of film time; nothing on the stage scrolls by itself,
   every picture and every word is placed from the time alone, so it plays backwards just as well. */

/** when each scene starts, and how long it lasts */
export const CUT = {
  title: [0, 1.3],
  shoulder: [1, 2.4],
  sofa: [3.15, 3.2],
  drive: [5.85, 3.35],
  garba: [8.65, 3],
  lives: [11.5, 3.3],
  selfies: [14.65, 3.1],
  flip: [17.4, 2.3],
  night: [19.4, 2.6],
  letter: [21.7, 3.4],
  credits: [24.8, 3],
} as const;
export type SceneId = keyof typeof CUT;
export const END = 27.6;
const at = (id: SceneId) => CUT[id][0];

/** what has to be loaded for each scene */
const PICS: Record<SceneId, string[]> = {
  title: ["014", "015", "016"],
  shoulder: ["014", "015", "016"],
  sofa: ["049", "044"],
  drive: ["049", "044"],
  garba: ["044", ...S.garba.pics],
  lives: [S.garba.pics[2], ...S.lives.pics],
  selfies: S.selfies.pics,
  flip: ["046"],
  night: ["038", "039"],
  letter: ["039", "055"],
  credits: ["055"],
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const soft = (k: number) => k * k * (3 - 2 * k);
const out = (k: number) => 1 - Math.pow(1 - k, 3);
const PI = Math.PI;

type Box = { x: number; y: number; w: number; h: number };
const lerpBox = (a: Box, b: Box, k: number): Box => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), w: mix(a.w, b.w, k), h: mix(a.h, b.h, k) });
/** the same moment in three outfits: a sliver at the top and right is left out, where the little original ends */
const SAME: Crop = [0, 0.055, 0.965, 0.945];
const SAME_R = (0.965 * 844) / (0.945 * 1500);
/** where the words are on the scrapbook note */
const WORDS: Crop = [0.075, 0.462, 0.425, 0.425];

const SHOTS = S.selfies.pics.map((_, k) => 0.24 + k * 0.215);

type Opts = {
  stage: HTMLElement;
  scroller: HTMLElement;
  onScene: (id: SceneId) => void;
  onAuto: (on: boolean) => void;
  onTime: (t: number) => void;
};

export class Film {
  reel = new Reel();
  /** film time, smoothed */
  T = 0;
  auto = false;
  private o: Opts;
  private w = 1;
  private h = 1;
  private side = false;
  private box: Record<string, Box> = {};
  private slots: Box[] = [];
  private tiles: Box[] = [];
  private horizon = 400;
  private strings = 16;
  private heart = { x: 0, y: 0, s: 40 };
  private sec = new Map<SceneId, HTMLElement>();
  private tl = new Map<SceneId, gsap.core.Timeline>();
  private raf = 0;
  private last = 0;
  private pos = 0;
  private was = 0;
  private scene: SceneId = "title";
  private want = "";
  private flashAt = -9;
  private blinkAt = -9;
  private mx = 0;
  private my = 0;
  private tilt: { b: number; g: number } | null = null;
  private intro = { v: 0 };
  private scale = 1;
  private ema = 0.016;
  private slow = 0;
  private locked: string | null;
  private off: (() => void)[] = [];
  private ro: ResizeObserver;
  private gone = false;

  constructor(o: Opts) {
    this.o = o;
    this.locked = null;
    try {
      this.locked = sessionStorage.getItem("dos-quality");
    } catch {}
    if (this.locked === "low") this.scale = 0.5;
    o.stage.prepend(this.reel.canvas);
    o.stage.querySelectorAll<HTMLElement>("[data-scene]").forEach((e) => this.sec.set(e.dataset.scene as SceneId, e));
    const css = getComputedStyle(document.documentElement);
    const ui = `${css.getPropertyValue("--f-ui").trim() || "system-ui"}, system-ui, sans-serif`;
    const hand = `${css.getPropertyValue("--f-hand").trim() || "cursive"}, cursive`;
    const paint = () => {
      if (this.gone) return;
      this.reel.paintRoad(S.drive.road, ui);
      this.cover(hand);
    };
    // once now, and again with the right letters if their fonts were not here yet
    paint();
    void Promise.all([loadFont(`800 200px ${ui}`), loadFont(`700 128px ${hand}`, S.letter.cover)]).then(paint);
    this.build();
    this.ro = new ResizeObserver(() => this.layout());
    this.ro.observe(o.stage);
    this.layout();
    this.listen();
  }

  /** ready when the first picture is */
  ready() {
    return Promise.race([this.reel.keep(PICS.title), new Promise((r) => setTimeout(r, 3000))]);
  }

  open(calm = false) {
    const t = this.sec.get("title")!;
    gsap.fromTo(this.intro, { v: 0 }, { v: 1, duration: 1.3, delay: 0.55, ease: "elastic.out(1, 0.55)" });
    if (calm) return;
    gsap.fromTo(t.querySelectorAll(".ln > i"), { yPercent: 118, rotate: 7 }, { yPercent: 0, rotate: 0, duration: 1, stagger: 0.055, ease: "expo.out" });
    gsap.fromTo(t.querySelectorAll(".fs-by, .fs-star, .fs-start"), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.16, delay: 0.75, ease: "power2.out" });
  }

  /* ── listening ── */

  private listen() {
    const { stage, scroller } = this.o;
    const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement | Window, k: K | string, f: (e: never) => void, opt?: AddEventListenerOptions) => {
      el.addEventListener(k, f as EventListener, opt);
      this.off.push(() => el.removeEventListener(k, f as EventListener, opt));
    };
    on(stage, "pointermove", (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = stage.getBoundingClientRect();
      this.mx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      this.my = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
    });
    // on a phone she looks around by tilting it (where that needs no permission)
    const D = window.DeviceOrientationEvent as (typeof DeviceOrientationEvent & { requestPermission?: unknown }) | undefined;
    if (touch() && D && !D.requestPermission)
      on(window, "deviceorientation", (e: DeviceOrientationEvent) => {
        if (e.beta === null || e.gamma === null) return;
        this.tilt ??= { b: e.beta, g: e.gamma };
        // the way she normally holds it is the middle
        this.tilt.b += (e.beta - this.tilt.b) * 0.02;
        this.tilt.g += (e.gamma - this.tilt.g) * 0.02;
        this.mx = clamp((e.gamma - this.tilt.g) / 16, -1, 1);
        this.my = clamp((e.beta - this.tilt.b) / 16, -1, 1);
      });
    // any scrolling of her own takes over from the player
    const stop = () => this.play(false);
    on(scroller, "wheel", stop, { passive: true });
    // a tap only brings the buttons back. moving a finger is scrolling
    let down = 0;
    on(scroller, "touchstart", (e: TouchEvent) => void (down = e.touches[0].clientY), { passive: true });
    on(scroller, "touchmove", (e: TouchEvent) => {
      if (Math.abs(e.touches[0].clientY - down) > 7 && !(e.target as HTMLElement).closest("[data-ctl]")) stop();
    }, { passive: true });
    on(scroller, "keydown", (e: KeyboardEvent) => {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(e.key) && !(e.target as HTMLElement).closest("[data-ctl]")) stop();
    });
  }

  destroy() {
    this.gone = true;
    this.stop();
    this.ro.disconnect();
    this.off.forEach((f) => f());
    this.tl.forEach((t) => t.kill());
    gsap.killTweensOf(this.intro);
    this.reel.canvas.remove();
    this.reel.destroy();
  }

  start() {
    if (this.raf) return;
    this.last = performance.now();
    const loop = (ms: number) => {
      this.raf = requestAnimationFrame(loop);
      this.frame(Math.min(0.05, Math.max(0.001, (ms - this.last) / 1000)));
      this.last = ms;
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** let it play by itself */
  play(on: boolean) {
    if (on === this.auto) return;
    this.auto = on;
    this.pos = this.o.scroller.scrollTop / this.h;
    if (on && this.pos > END - 0.1) this.jump(0);
    this.o.onAuto(on);
  }
  /** cut straight to a moment */
  jump(t: number) {
    this.pos = t;
    this.o.scroller.scrollTop = t * this.h;
    this.T = this.was = t;
    this.load(true);
  }
  jumpTo(id: SceneId) {
    // a moment into the scene, when its picture is there
    const into: Partial<Record<SceneId, number>> = { shoulder: 0.9, sofa: 0.62, drive: 0.75, garba: 1.05, lives: 0.62, selfies: 0.3, flip: 0.55, night: 0.42, letter: 0.62, credits: 0.6 };
    this.jump(at(id) + (into[id] ?? 0));
  }

  /* ── where everything goes ── */

  private layout() {
    const { stage } = this.o;
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    const keep = this.pos || this.T;
    this.w = w;
    this.h = h;
    this.side = w > h * 1.05;
    stage.classList.toggle("side", this.side);
    this.size();
    const ctl = stage.querySelector<HTMLElement>(".st-ctl")!.offsetTop;
    const side = this.side;
    const big = Math.min(w, h) > 700;

    const area = (id: SceneId, wide = false) => {
      const s = this.sec.get(id)!;
      const head = s.querySelector<HTMLElement>(".fs-head");
      if (side && !wide) return { x0: w * 0.45, x1: w * 0.95, y0: Math.max(30, h * 0.07), y1: ctl - 22 };
      const notes = Math.max(0, ...[...s.querySelectorAll<HTMLElement>(".fs-note")].map((n) => n.offsetHeight));
      const y0 = head ? head.offsetTop + head.offsetHeight + (big ? 26 : 16) : h * 0.12;
      const m = side ? w * 0.08 : Math.max(18, w * 0.045);
      return { x0: m, x1: w - m, y0, y1: ctl - 14 - notes - 14 };
    };
    const fit = (r: number, a: ReturnType<typeof area>, k = 1): Box => {
      const W = a.x1 - a.x0;
      const H = Math.max(120, a.y1 - a.y0);
      const ww = Math.min(W, H * r) * k;
      return { x: (a.x0 + a.x1) / 2, y: (a.y0 + a.y1) / 2, w: ww, h: ww / r };
    };
    const put = (id: SceneId, b: Box, rim = 0) => {
      const st = this.sec.get(id)!.style;
      st.setProperty("--x", `${b.x - b.w / 2 - rim}px`);
      st.setProperty("--y", `${b.y - b.h / 2 - rim}px`);
      st.setProperty("--w", `${b.w + rim * 2}px`);
      st.setProperty("--h", `${b.h + rim * 2}px`);
    };

    // as big as the space allows: a little wider than the photo on a short screen
    let a = area("shoulder");
    const B = this.box;
    B.shoulder = fit(clamp((a.x1 - a.x0) / (a.y1 - a.y0), 0.5627, side ? 0.72 : 0.8), a);
    put("shoulder", B.shoulder);

    a = area("sofa", true);
    B.sofa = fit(side ? 2.171 : 1.08, a);
    put("sofa", B.sofa);
    // the list has its own place, in the middle of that same space
    this.sec.get("sofa")!.style.setProperty("--mid", `${(a.y0 + a.y1) / 2}px`);

    a = area("drive", true);
    const mw = Math.min(side ? 460 : 560, (a.x1 - a.x0) * 0.92, Math.max(120, h * 0.2) * 2.171);
    const mh = mw / 2.171;
    B.mirror = { x: w / 2, y: side ? 40 + mh / 2 : a.y0 + mh / 2 + 6, w: mw, h: mh };
    put("drive", B.mirror, 8);
    const dash = this.sec.get("drive")!.querySelector<HTMLElement>(".fs-dash")!.offsetTop;
    const low = B.mirror.y + mh / 2 + 20;
    this.horizon = low + (dash - low) * (side ? 0.16 : 0.2);
    // the charm stops where the road begins, so it never hangs in front of the words
    this.sec.get("drive")!.style.setProperty("--charm", `${clamp(this.horizon - B.mirror.y - mh / 2 - 4, 44, 84)}px`);

    a = area("garba");
    this.strings = side ? 16 : a.y0 - 4;
    // room above the picture for the strings of lights, which stay under the words
    if (!side) a.y0 += Math.min(54, h * 0.055);
    B.garba = fit(0.75, a, side ? 0.84 : 0.92);
    if (side) B.garba.y -= 6;
    put("garba", B.garba, 7);
    B.lives = fit(SAME_R, area("lives"));
    put("lives", B.lives);

    a = area("selfies");
    const gap = 6;
    const H = a.y1 - a.y0;
    const th = (H - gap * 6) / 7;
    const tw = th * 0.461;
    const fw = Math.min(H * 0.461, a.x1 - a.x0 - tw - 24);
    const left = (a.x0 + a.x1) / 2 - (fw + tw + 18) / 2;
    B.finder = { x: left + fw / 2, y: (a.y0 + a.y1) / 2, w: fw, h: fw / 0.461 };
    put("selfies", B.finder);
    this.slots = S.selfies.pics.map((_, i) => ({ x: left + fw + 18 + tw / 2, y: a.y0 + th / 2 + i * (th + gap), w: tw, h: th }));
    // the contact sheet: three across on a phone with room for a line of text, one long row on a computer
    const sheet = this.sec.get("selfies")!.querySelector<HTMLElement>(".fs-sheet")!;
    const g = side ? 12 : 8;
    if (side) {
      const x0 = w * 0.07;
      const W = w * 0.86;
      const cw = (W - g * 6) / 7;
      const ch = Math.min(cw / 0.5, h * 0.52);
      this.tiles = S.selfies.pics.map((_, i) => ({ x: x0 + cw / 2 + i * (cw + g), y: h * 0.45, w: cw, h: ch }));
      Object.assign(sheet.style, { left: `${x0}px`, width: `${W}px`, top: `${h * 0.45 + ch / 2 + 24}px`, height: "auto" });
    } else {
      const W = Math.min(a.x1 - a.x0, ((H - g * 2) / 3) * 0.9 * 3 + g * 2);
      const cw = (W - g * 2) / 3;
      const ch = Math.min((H - g * 2) / 3, cw / 0.56);
      const x0 = (w - W) / 2;
      const y0 = a.y0 + (H - ch * 3 - g * 2) / 2;
      this.tiles = S.selfies.pics.map((_, i) => ({ x: x0 + cw / 2 + (i % 3) * (cw + g), y: y0 + ch / 2 + Math.floor(i / 3) * (ch + g), w: cw, h: ch }));
      Object.assign(sheet.style, { left: `${x0 + cw + g}px`, width: `${cw * 2 + g}px`, top: `${y0 + (ch + g) * 2}px`, height: `${ch}px` });
    }

    a = area("flip");
    B.flip = fit(0.5627, a);
    B.flipped = fit(1 / 0.5627, a);
    put("flip", B.flipped);
    const over = this.sec.get("flip")!;
    const hd = over.querySelector<HTMLElement>(".fs-head")!;
    const lift = Math.max(0, 2 * B.flipped.y - hd.offsetTop - (ctl - 12)) / 2;
    over.style.setProperty("--ox", side ? "23.5vw" : "50%");
    over.style.setProperty("--oy", side ? "50%" : `${B.flipped.y - lift}px`);
    B.night = fit(side ? 1.508 : 1.1, area("night", true));
    put("night", B.night);
    B.letter = fit(0.5627, area("letter"));
    put("letter", B.letter);

    // the heart in the title
    const o = this.sec.get("title")!.querySelector<HTMLElement>(".fs-o")!;
    let x = 0;
    let y = 0;
    for (let e: HTMLElement | null = o; e && e !== stage; e = e.offsetParent as HTMLElement | null) {
      x += e.offsetLeft;
      y += e.offsetTop;
    }
    this.heart = { x: x + o.offsetWidth / 2, y: y + o.offsetHeight / 2, s: o.offsetWidth / 1.207 };
    const h1 = this.sec.get("title")!.querySelector<HTMLElement>(".fs-h1")!;
    let hx = 0;
    let hy = 0;
    for (let e: HTMLElement | null = h1; e && e !== stage; e = e.offsetParent as HTMLElement | null) {
      hx += e.offsetLeft;
      hy += e.offsetTop;
    }
    h1.style.transformOrigin = `${this.heart.x - hx}px ${this.heart.y - hy}px`;

    // the credits roll through the whole screen
    const roll = this.sec.get("credits")!.querySelector<HTMLElement>(".fs-roll")!;
    this.rollBy = { from: h + 10, to: -roll.offsetHeight - 10 };
    this.o.scroller.scrollTop = keep * h;
  }
  private rollBy = { from: 0, to: 0 };

  private size() {
    const most = this.side ? 1.75 : 2;
    this.reel.resize(this.w, this.h, Math.min(window.devicePixelRatio || 1, most) * this.scale);
  }

  /* ── the words ── */

  private build() {
    const line = (id: SceneId, from: number, to: number) => {
      const s = this.sec.get(id)!;
      const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
      const slug = s.querySelectorAll(".fs-slug i");
      const act = s.querySelectorAll(".fs-act");
      if (slug.length) {
        tl.fromTo(slug, { opacity: 0 }, { opacity: 1, duration: 0.004, stagger: { amount: 0.24 } }, from);
        tl.fromTo(act, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.16, ease: "power2.out" }, from + 0.16);
        tl.to(s.querySelectorAll(".fs-head"), { autoAlpha: 0, y: -10, duration: 0.14 }, to - 0.14);
      }
      this.tl.set(id, tl);
      return { s, tl };
    };
    /** handwriting: one word after the other */
    const write = (tl: gsap.core.Timeline, el: Element | null | undefined, from: number, to = 99) => {
      if (!el) return;
      const w = el.querySelectorAll("span");
      const each = Math.min(0.07, 0.34 / Math.max(1, w.length));
      tl.fromTo(w, { clipPath: "inset(-30% 104% -30% -4%)" }, { clipPath: "inset(-30% -6% -30% -4%)", duration: each * 1.25, stagger: each }, from);
      if (to < 90) tl.to(el, { opacity: 0, duration: 0.08 }, to - 0.08);
    };

    const title = this.sec.get("title")!;
    const t0 = gsap.timeline({ paused: true, defaults: { ease: "none" } });
    t0.to(title.querySelectorAll(".fs-by, .fs-star, .fs-start"), { opacity: 0, y: -30, duration: 0.16, stagger: 0.02 }, 0.06);
    this.tl.set("title", t0);

    let q = line("shoulder", 0.35, 2.1);
    write(q.tl, q.s.querySelector(".fs-note"), 0.8, 2.1);

    q = line("sofa", 0.1, 2.68);
    const rows = q.s.querySelectorAll(".fs-list li");
    q.tl.fromTo(rows, { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: 0.12, stagger: 0.09, ease: "power2.out" }, 0.28);
    q.tl.fromTo(q.s.querySelectorAll(".fs-list svg path"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.09, stagger: 0.14, ease: "power1.inOut" }, 0.72);
    q.tl.to(rows, { y: () => this.h * 0.7, rotate: (i: number) => [16, -11, 20, -15][i % 4], duration: 0.3, stagger: { each: 0.03, from: "end" }, ease: "power2.in" }, 1.2);
    q.tl.to(q.s.querySelector(".fs-list"), { autoAlpha: 0, duration: 0.05 }, 1.5);
    write(q.tl, q.s.querySelector(".fs-note"), 2, 2.68);

    q = line("drive", 0.5, 2.75);
    q.tl.fromTo(q.s.querySelector(".fs-dash"), { yPercent: 105 }, { yPercent: 0, duration: 0.36, ease: "power3.out" }, 0.25);
    q.tl.fromTo(q.s.querySelector(".fs-charm"), { autoAlpha: 0, y: -30 }, { autoAlpha: 1, y: 0, duration: 0.2, ease: "power2.out" }, 0.55);
    q.tl.fromTo(q.s.querySelector(".fs-sticky"), { scale: 0.6, rotate: -14, autoAlpha: 0 }, { scale: 1, rotate: -3, autoAlpha: 1, duration: 0.14, ease: "back.out(2)" }, 0.85);
    q.tl.to(q.s.querySelector(".fs-charm"), { y: () => -this.h * 0.45, duration: 0.4, ease: "power2.in" }, 2.8);
    q.tl.to(q.s.querySelector(".fs-dash"), { yPercent: 112, duration: 0.34, ease: "power2.in" }, 2.82);

    q = line("garba", 0.5, 2.75);
    let n = q.s.querySelectorAll(".fs-note");
    write(q.tl, n[0], 0.98, 1.42);
    write(q.tl, n[1], 1.72, 2.16);
    write(q.tl, n[2], 2.46, 2.88);

    q = line("lives", 0.4, 3.1);
    n = q.s.querySelectorAll(".fs-note");
    write(q.tl, n[0], 0.58, 1.06);
    write(q.tl, n[1], 1.4, 1.92);
    write(q.tl, n[2], 2.28, 2.62);
    q.tl.fromTo(q.s.querySelector(".fs-last"), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.16, ease: "power2.out" }, 2.64);
    q.tl.to(q.s.querySelector(".fs-last"), { opacity: 0, duration: 0.06 }, 3.12);

    q = line("selfies", 0.12, 1.76);
    n = q.s.querySelectorAll(".fs-note");
    n.forEach((e, k) => {
      q.tl.fromTo(e, { opacity: 0 }, { opacity: 1, duration: 0.02 }, SHOTS[k]);
      if (k < n.length - 1) q.tl.to(e, { opacity: 0, duration: 0.01 }, SHOTS[k + 1] - 0.01);
      else q.tl.to(e, { opacity: 0, duration: 0.06 }, 1.74);
    });
    q.tl.fromTo(q.s.querySelector(".fs-finder"), { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.16).to(q.s.querySelector(".fs-finder"), { opacity: 0, duration: 0.06 }, 1.72);
    q.tl.fromTo(q.s.querySelector(".fs-sheet"), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.14, ease: "power2.out" }, 2.18).to(q.s.querySelector(".fs-sheet"), { autoAlpha: 0, y: 40, duration: 0.14 }, 2.76);

    q = line("flip", 0.3, 2.05);
    q.tl.fromTo(q.s.querySelector(".fs-over"), { rotate: 0 }, { rotate: 180, duration: 0.5, ease: "power3.inOut" }, 0.85);
    write(q.tl, q.s.querySelector(".fs-note"), 1.3, 2.05);

    q = line("night", 0.08, 2.35);
    n = q.s.querySelectorAll(".fs-note");
    write(q.tl, n[0], 0.72, 1.4);
    write(q.tl, n[1], 1.62, 2.3);

    q = line("letter", 0.35, 3.05);
    write(q.tl, q.s.querySelector(".fs-note"), 1.5, 3.05);

    const c = this.sec.get("credits")!;
    const t9 = gsap.timeline({ paused: true, defaults: { ease: "none" } });
    t9.fromTo(c.querySelector(".fs-roll"), { y: () => this.rollBy.from }, { y: () => this.rollBy.to, duration: 2.05 }, 0.15);
    t9.fromTo(c.querySelector(".fs-next"), { autoAlpha: 0, y: 46 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: "power2.out" }, 2.12);
    this.tl.set("credits", t9);
  }

  /** the folded note's front, with her name on it */
  private cover(font: string) {
    const c = document.createElement("canvas");
    c.width = 844;
    c.height = 500;
    const g = c.getContext("2d")!;
    const p = g.createLinearGradient(0, 0, 0, 500);
    p.addColorStop(0, "#f7ede1");
    p.addColorStop(1, "#ecdccb");
    g.fillStyle = p;
    g.fillRect(0, 0, 844, 500);
    // the grain of the paper
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(${i % 2 ? "120,80,60" : "255,255,255"},${Math.random() * 0.06})`;
      g.fillRect(Math.random() * 844, Math.random() * 500, 1 + Math.random() * 9, 1);
    }
    g.fillStyle = "#7a1f34";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `700 128px ${font}`;
    g.fillText(S.letter.cover, 422, 232);
    g.fillStyle = "#e0476b";
    g.beginPath();
    const [x, y, k] = [422, 372, 34];
    g.moveTo(x, y + k);
    g.bezierCurveTo(x - k * 2.1, y - k * 0.3, x - k * 1.05, y - k * 1.5, x, y - k * 0.45);
    g.bezierCurveTo(x + k * 1.05, y - k * 1.5, x + k * 2.1, y - k * 0.3, x, y + k);
    g.fill();
    this.reel.paint("cover", c);
  }

  /* ── one frame ── */

  private frame(dt: number) {
    const { scroller } = this.o;
    const r = this.reel;
    r.time += dt;
    this.quality(dt);
    if (this.auto) {
      this.pos = Math.min(END, this.pos + this.pace(this.pos) * dt);
      scroller.scrollTop = this.pos * this.h;
      if (this.pos >= END) this.play(false);
    } else this.pos = scroller.scrollTop / this.h;
    const go = this.auto ? this.pos : clamp(scroller.scrollTop / this.h, 0, END);
    const d = go - this.T;
    this.T = Math.abs(d) < 0.0004 ? go : this.T + d * (1 - Math.exp(-dt * 12));
    const T = this.T;
    this.moments(this.was, T);
    if (Math.abs(T - this.was) < 0.09) this.load();
    this.was = T;

    // the scene she is in, for the player and the menu
    let now: SceneId = "title";
    for (const id of Object.keys(CUT) as SceneId[]) if (T >= at(id) + (id === "shoulder" ? 0.1 : 0.22)) now = id;
    if (now !== this.scene) this.o.onScene((this.scene = now));
    this.o.onTime(T);

    this.sec.forEach((e, id) => {
      const [a, len] = CUT[id];
      const on = T >= a - 0.02 && (T <= a + len || id === "credits");
      const v = on ? "visible" : "hidden";
      if (e.style.visibility !== v) e.style.visibility = v;
      if (on) this.tl.get(id)!.time(Math.max(0, T - a));
    });

    // looking around: her hand, plus a little breathing of its own
    const lx = this.mx * 0.9 + Math.sin(r.time * 0.62) * 0.42;
    const ly = this.my * 0.7 + Math.cos(r.time * 0.47) * 0.3;
    r.lookX += (lx - r.lookX) * (1 - Math.exp(-dt * 5));
    r.lookY += (ly - r.lookY) * (1 - Math.exp(-dt * 5));
    this.draw(T);
  }

  /** how fast it plays by itself, in screens per second: slower where there is something to read */
  private pace(t: number) {
    if (t < 1.1) return 0.42;
    if (t < at("drive") + 0.3) return 0.34;
    if (t < at("garba")) return 0.4;
    if (t > at("letter") + 1.7 && t < at("letter") + 3) return 0.2;
    if (t > at("credits")) return 0.2;
    return 0.36;
  }

  /** things that happen once, the moment she gets there */
  private moments(a: number, b: number) {
    if (b <= a || b - a > 0.6) return;
    const pass = (x: number) => a < x && b >= x;
    const now = this.reel.time;
    const flash = () => {
      this.flashAt = now;
      sfx.shutter();
      buzz(14);
    };
    if (pass(at("selfies") + 0.03)) flash();
    SHOTS.forEach((s) => {
      // never more than two a second, however fast she scrolls
      if (!pass(at("selfies") + s) || now - this.blinkAt < 0.45) return;
      this.blinkAt = now;
      sfx.shutter();
      buzz(8);
    });
    if (pass(at("night") + 0.36) || pass(at("night") + 1.42)) flash();
    if (pass(at("letter") + 0.86) || pass(at("letter") + 1.14)) sfx.page();
    if (pass(at("garba") + 1.32) || pass(at("garba") + 2.06) || pass(at("lives") + 0.04)) sfx.whoosh();
    if (pass(at("lives") + 1) || pass(at("lives") + 1.88)) sfx.chime();
  }

  private load(force = false) {
    const need = new Set<string>(["cover"]);
    for (const id of Object.keys(CUT) as SceneId[]) if (this.T > at(id) - 1 && this.T < at(id) + CUT[id][1] + 0.35) PICS[id].forEach((p) => need.add(p));
    const key = [...need].sort().join();
    if (key === this.want && !force) return;
    this.want = key;
    void this.reel.keep([...need]);
  }

  /** a slow phone gets a slightly softer picture rather than a stuttering one */
  private quality(dt: number) {
    if (this.locked) return;
    this.ema += (dt - this.ema) * 0.05;
    this.slow = this.ema > 0.025 ? this.slow + dt : 0;
    if (this.slow > 1.2 && this.scale > 0.55) {
      this.scale *= 0.8;
      this.slow = 0;
      this.size();
    }
  }

  /* ── the pictures ── */

  private draw(T: number) {
    const r = this.reel;
    r.begin();
    this.rooms(T);
    this.drive(T);
    this.lights(T);
    this.first(T);
    this.sofa(T);
    this.dance(T);
    this.selfies(T);
    this.flip(T);
    this.night(T);
    this.letter(T);
    r.white(0.9 * Math.exp(-(r.time - this.flashAt) * 5.5));
  }

  /** each scene has its own light */
  private rooms(T: number) {
    const r = this.reel;
    const m = Math.max(this.w, this.h);
    const room = (from: number, to: number, edge: [number, number, number], mid: [number, number, number], b: Box, k = 0.75) =>
      r.room(edge, mid, b.x, b.y, m * k, Math.min(seg(T, from - 0.3, from + 0.1), 1 - seg(T, to - 0.1, to + 0.3)));
    const B = this.box;
    room(-1, at("sofa") - 0.1, [0.05, 0.018, 0.045], [0.24, 0.07, 0.13], B.shoulder);
    room(at("sofa"), at("drive") + 0.1, [0.045, 0.024, 0.03], [0.19, 0.12, 0.09], B.sofa);
    room(at("garba") + 0.25, at("lives") + 0.3, [0.05, 0.016, 0.06], [0.27, 0.09, 0.12], { ...B.garba, y: B.garba.y + B.garba.h * 0.4 });
    room(at("lives") + 0.3, at("selfies") - 0.05, [0.05, 0.022, 0.025], [0.3, 0.14, 0.05], B.lives);
    room(at("selfies"), at("flip") + 0.1, [0.06, 0.025, 0.045], [0.2, 0.09, 0.13], B.finder);
    room(at("flip") + 0.2, at("night") - 0.25, [0.035, 0.03, 0.06], [0.13, 0.14, 0.24], B.flip);
    room(at("letter") + 0.35, at("credits") + 0.1, [0.05, 0.028, 0.03], [0.24, 0.13, 0.11], B.letter);
  }

  /** the road, seen from the front seat */
  private drive(T: number) {
    const t = T - at("drive");
    if (t < 0.08 || t > 3.3) return;
    const beam = t < 0.44 ? 0 : t < 0.47 ? 0.7 : t < 0.5 ? 0.1 : Math.min(1, (t - 0.5) * 9 + 0.4);
    this.reel.road({ horizon: this.horizon, travel: this.travel(T), beam, alpha: seg(t, 0.1, 0.46) * (1 - seg(t, 2.88, 3.26)), warm: 0.35, first: 23, long: 10.2 });
  }
  private travel(T: number) {
    return Math.max(0, T - at("drive") - 0.25) * 31;
  }

  /** lamps along the road become a garba night, then gold dust, then the city behind them at night */
  private lights(T: number) {
    const G = this.box.garba;
    const foot: [number, number, number] = [G.x, G.y + G.h / 2 + 8, this.side ? Math.min(this.w * 0.3, this.h * 0.52) : this.w * 0.72];
    const note: [number, number, number, number] = this.side ? [this.w * 0.2, this.h * 0.5, this.w * 0.2, this.h * 0.24] : [this.w / 2, G.y + G.h / 2 + 36, this.w * 0.46, 34];
    const base = { top: this.strings, hole: T > at("garba") + 0.3 && T < at("lives") + 0.4 ? note : undefined, travel: this.travel(T), spin: Math.max(0, T - at("garba")) * 1.5 + this.reel.time * 0.1, horizon: this.horizon, floor: foot };
    const g = T - at("garba");
    const v = T - at("lives");
    if (v < 0) this.reel.lamps({ ...base, from: 0, to: 1, k: seg(g, 0, 0.6), alpha: seg(T, at("drive") + 0.18, at("drive") + 0.6) });
    else if (v < 3.3) this.reel.lamps({ ...base, from: 1, to: 2, k: seg(v, 0, 0.6), alpha: 1 - seg(v, 3.12, 3.24) });
    const n = T - at("night");
    if (n > 0.2 && n < 2.7) this.reel.lamps({ ...base, from: 2, to: 2, k: 0, alpha: seg(n, 0.3, 0.7) * (1 - seg(n, 2.3, 2.6)) * 0.55 });
  }

  /** the o in Story is a heart, and we fall through it into the first picture */
  private first(T: number) {
    const t = T - at("shoulder");
    if (t > 2.35) return;
    const r = this.reel;
    const id = "014";
    const p = soft(seg(T, 0.06, 1.06));
    // first it fills the screen, then it settles into its frame
    // (on a wide screen it only fills the height, or their faces would be enormous)
    const end = this.box.shoulder;
    const whole: Box = this.side ? { x: end.x, y: this.h / 2, w: this.h * 0.9, h: this.h * 1.12 } : { x: this.w / 2, y: this.h / 2, w: this.w, h: this.h };
    const B = lerpBox(whole, end, io(seg(T, 1.02, 1.42)));
    const crop = cropFor(id, B.w / B.h);
    const beat = 1 + 0.055 * (Math.exp(-((r.time * 1.1) % 1) * 9) + 0.7 * Math.exp(-(((r.time * 1.1 + 0.72) % 1) * 11))) * (1 - p);
    const H = this.heart;
    const S0 = H.s * beat * this.intro.v;
    const zoom = Math.log(((this.w + this.h) * 1.08) / H.s);
    const grow = Math.exp(p * zoom);
    const hs = S0 * grow;
    // the photo grows with the heart around it, until it is as big as the screen
    const [fx, fy] = focus(id);
    const f = [(fx - crop[0]) / crop[2] - 0.5, (fy - crop[1]) / crop[3] - 0.5];
    const fill = 1.07 * H.s * Math.max(0.6036 / ((0.5 - Math.abs(f[0])) * B.w), 0.5436 / ((0.5 + f[1]) * B.h), 0.56 / ((0.5 - f[1]) * B.h));
    const s = Math.min(1, fill * grow);
    // the point between their faces stays in the middle of the heart while everything grows
    const near = Math.pow(s, 1.5);
    const ax = mix(H.x, B.x + f[0] * B.w, near);
    const ay = mix(H.y, B.y + f[1] * B.h, near);
    const x = ax - f[0] * B.w * s;
    const y = ay - f[1] * B.h * s;
    const past = s < 1 ? 0 : seg(grow, 1 / fill, Math.exp(zoom));
    const hx = mix(ax, B.x, past);
    const hy = mix(ay, B.y, past);
    const h1 = this.sec.get("title")!.querySelector<HTMLElement>(".fs-h1")!;
    if (T < 1.3) {
      h1.style.transform = `translate(${hx - H.x}px, ${hy - H.y}px) scale(${grow})`;
      h1.style.opacity = String(1 - seg(p, 0.14, 0.4));
    }
    if (S0 <= 0.5) return;
    // three frames taken a second apart: a photo that breathes
    const seq = ["014", "015", "016", "015"];
    const beatAt = r.time / 0.7;
    const i = Math.floor(beatAt) % 4;
    const all = seq.every((q) => r.has(q));
    const leave = seg(t, 1.98, 2.32);
    const o: Print = {
      x,
      y,
      w: B.w,
      h: B.h,
      scale: s * (1 - leave * 0.05),
      crop,
      round: 20 * seg(T, 1.02, 1.3),
      deep: 0.055 * seg(T, 1.3, 1.6),
      depth: "014",
      push: 0.02 + seg(t, 0, 2.3) * 0.12,
      heart: p < 0.999 ? [(hx - x) / s, (hy - y) / s + (hs / s) * 0.01, hs / s] : null,
      over: all ? seq[(i + 1) % 4] : null,
      mix: soft(seg(beatAt % 1, 0.72, 1)),
      light: 1 - leave,
      shadow: 0.5 * seg(T, 1.1, 1.4) * (1 - leave),
      alpha: 1 - seg(t, 2.28, 2.34),
    };
    r.print(all ? seq[i] : id, o);
  }

  /** everything else can go. the sofa stays, and turns into the mirror of the car */
  private sofa(T: number) {
    const t = T - at("sofa");
    const d = T - at("drive");
    if (t < 1.5 || d > 3.35) return;
    const r = this.reel;
    const m = io(seg(t, 2.7, 3.16));
    const b = lerpBox(this.box.sofa, this.box.mirror, m);
    const up = Math.pow(seg(d, 2.86, 3.3), 2);
    const drive = seg(d, 0.6, 1);
    // street lamps passing over their faces
    const lamp = drive * 0.34 * Math.exp(-Math.pow(((this.travel(T) + 5) % 9) - 3, 2) * 0.6);
    const inCar = t > 3.42;
    const o: Print = {
      x: b.x,
      y: b.y - up * (b.y + b.h),
      w: b.w,
      h: b.h,
      rz: m * (Math.sin(r.time * 1.25) * 0.008 + Math.sin(this.travel(T) * 0.5) * 0.004),
      crop: cropFor("049", b.w / b.h),
      round: mix(20, b.h * 0.3, m),
      rim: [8 * m, 7 * m, 8 * m, 8 * m],
      paper: [0.1, 0.085, 0.1],
      over: "044",
      mix: seg(t, 3.02, 3.4),
      sweep: 2,
      deep: inCar ? 0.03 * seg(t, 3.42, 3.8) : 0.05 * (1 - m),
      push: inCar ? 0 : (0.02 + seg(t, 1.6, 2.8) * 0.1) * (1 - m),
      develop: seg(t, 1.54, 2.14),
      color: 0.15 + 0.85 * seg(t, 1.7, 2.22),
      light: mix(1, 0.92, drive) + lamp,
      alpha: seg(t, 1.5, 1.62),
      shadow: 0.5,
    };
    if (inCar) r.print("044", { ...o, over: null });
    else r.print("049", o);
  }

  /** one card, spinning like a garba skirt. the last turn takes them into another life */
  private dance(T: number) {
    const g = T - at("garba");
    const v = T - at("lives");
    if (g < 0.3 || v > 3.2) return;
    const r = this.reel;
    const turns = [io(seg(g, 1.3, 1.78)), io(seg(g, 2.04, 2.52)), io(seg(v, 0, 0.52))];
    const come = out(seg(g, 0.34, 0.98));
    const half = -2.5 + 2.5 * come + 3 * (turns[0] + turns[1] + turns[2]);
    const th = half * PI;
    const k = Math.floor(half + 0.5);
    const pic = clamp(Math.floor((k + 1) / 3), 0, 3);
    const back = ((k % 2) + 2) % 2 === 1 ? 2 : 0;
    const hop = turns.reduce((s, q) => s + Math.sin(PI * q), 0);
    const q = turns[2];
    const b = lerpBox(this.box.garba, this.box.lives, q);
    const base: Print = {
      x: b.x,
      y: b.y - hop * 16 + (1 - come) * 40,
      w: b.w,
      h: b.h,
      ry: th,
      rz: hop * 0.035 * (k % 2 ? -1 : 1),
      scale: 0.55 + 0.45 * come,
      round: mix(11, 20, q),
      rim: [7, 7, 7, 7].map((n) => n * (1 - q)) as Print["rim"],
      shade: 0.62 + 0.38 * Math.abs(Math.cos(th)),
      alpha: seg(g, 0.34, 0.5),
      deep: 0.045 * (1 - Math.min(1, hop * 2)),
      shadow: 0.45,
    };
    if (pic < 3) {
      const id = S.garba.pics[pic];
      r.print(id, { ...base, crop: cropFor(id, b.w / b.h) }, back);
      return;
    }
    // the same crop for all three, so only their clothes change
    const want = b.w / b.h;
    const crop: Crop = [...SAME];
    if (want > SAME_R) {
      crop[3] = (SAME[3] * SAME_R) / want;
      crop[1] = SAME[1] + (SAME[3] - crop[3]) * 0.55;
    }
    const [one, two, three] = S.lives.pics;
    const s1 = soft(seg(v, 0.98, 1.44));
    const s2 = soft(seg(v, 1.86, 2.34));
    const push = seg(v, 0.5, 3.2) * 0.07;
    if (s1 < 1) r.print(one, { ...base, crop, depth: two, push, over: two, mix: s1, sweep: 1 }, back);
    else r.print(two, { ...base, crop, depth: two, push, over: three, mix: s2, sweep: 1 }, back);
  }

  /** a viewfinder, seven times, and then the whole contact sheet */
  private selfies(T: number) {
    const s = T - at("selfies");
    if (s < 0.04 || s > 3.1) return;
    const r = this.reel;
    const F = this.box.finder;
    const taken = SHOTS.filter((x) => s >= x).length;
    const pics = S.selfies.pics;
    const blink = Math.exp(-(r.time - this.blinkAt) * 9);
    // the last picture opens up with the others
    const open = seg(s, 1.76, 1.86);
    if (taken && open < 1) {
      const id = pics[taken - 1];
      r.print(id, { ...F, crop: cropFor(id, F.w / F.h), round: 16, light: 1 + blink * 0.7, deep: 0.04, push: 0.03 + 0.05 * seg(s, SHOTS[taken - 1], SHOTS[taken - 1] + 0.3), alpha: 1 - open, shadow: 0.45 });
    }
    for (let j = 0; j < taken; j++) {
      // each one drops into its own place beside the viewfinder, never over a face
      const fly = out(seg(s, SHOTS[j] + 0.02, SHOTS[j] + 0.13));
      const g = io(seg(s, 1.76 + j * 0.022, 2.16 + j * 0.022));
      const b = lerpBox(this.slots[j], this.tiles[j], g);
      const e = seg(s, 2.74 + j * 0.018, 3.02 + j * 0.018);
      const id = pics[j];
      r.print(id, {
        x: b.x + (1 - fly) * 26 + (j - 3) * e * e * 26,
        y: b.y + e * e * this.h * 1.15 - Math.sin(g * PI) * 22,
        w: b.w,
        h: b.h,
        crop: cropFor(id, b.w / b.h),
        round: mix(5, 10, g),
        rz: Math.sin(g * PI) * (j % 2 ? 0.09 : -0.09) + e * (j % 2 ? 1.1 : -1.3),
        scale: 0.7 + 0.3 * fly,
        alpha: fly,
        shadow: 0.3 * g,
        deep: 0.03 * g,
      });
    }
  }

  /** the only photo that has to be turned to be right */
  private flip(T: number) {
    const f = T - at("flip");
    if (f < 0.1 || f > 2.28) return;
    const come = out(seg(f, 0.12, 0.5));
    const q = io(seg(f, 0.82, 1.32));
    const a = this.box.flip;
    const b = this.box.flipped;
    const off = seg(f, 1.96, 2.24);
    this.reel.print("046", {
      x: mix(a.x, b.x, q),
      y: mix(a.y, b.y, q) + (1 - come) * this.h * 0.8,
      w: a.w,
      h: a.h,
      scale: mix(1, b.w / a.h, q) * (1 - Math.sin(PI * q) * 0.12) * (1 - off * 0.04),
      rz: (1 - come) * 0.3 - (PI / 2) * q,
      round: 20,
      deep: 0.05,
      push: 0.03 + q * 0.05,
      light: 1 - off,
      shadow: 0.5 * (1 - off),
      alpha: 1 - seg(f, 2.2, 2.27),
    });
  }

  /** lights off. flash on */
  private night(T: number) {
    const n = T - at("night");
    const l = T - at("letter");
    if (n < 0.12 || l > 0.27) return;
    const r = this.reel;
    const B = this.box.night;
    const pop = Math.exp(-(r.time - this.flashAt) * 3.4);
    const second = n >= 1.42;
    const id = second ? "039" : "038";
    const lit = n >= 0.36 ? 1 + pop * 1.8 : 0.05 * seg(n, 0.12, 0.36);
    const q = io(seg(l, 0, 0.52));
    const c = this.box.letter;
    const b = lerpBox(B, { x: c.x, y: c.y, w: c.w, h: c.h / 3 }, q);
    r.print(id, {
      ...b,
      ry: PI * q,
      crop: cropFor(id, B.w / B.h),
      round: mix(20, 4, q),
      light: lit,
      deep: 0.085 * (1 - seg(l, 0, 0.1)),
      push: second ? 0.02 + seg(n, 1.42, 2.4) * 0.14 : 0.1 * (1 - out(seg(n, 0.36, 1.3))),
      shade: 0.6 + 0.4 * Math.abs(Math.cos(PI * q)),
      shadow: 0.5 * Math.min(1, lit),
    });
  }

  /** the back of that photo is a folded note */
  private letter(T: number) {
    const l = T - at("letter");
    if (l <= 0.25 || l > 3.4) return;
    const r = this.reel;
    const c = this.box.letter;
    const N = this.box.night;
    const third = c.h / 3;
    if (l < 0.86) {
      const q = io(seg(l, 0, 0.52));
      if (q < 0.5) return;
      const b = lerpBox(N, { x: c.x, y: c.y, w: c.w, h: third }, q);
      r.print("cover", { ...b, ry: PI * q, round: 4, shade: 0.6 + 0.4 * Math.abs(Math.cos(PI * q)), shadow: 0.5 }, 2);
      return;
    }
    const a = io(seg(l, 0.86, 1.22));
    const b = io(seg(l, 1.14, 1.5));
    const id = "055";
    if (l < 1.51) {
      const part = (i: number): Crop => [0, i / 3, 1, 1 / 3];
      r.print(id, { x: c.x, y: c.y, w: c.w, h: third, crop: part(1), round: 1, shadow: 0.5, shade: 0.72 + 0.28 * Math.min(a, 0.5 + b / 2) });
      const fold = (k: number, sign: number) => {
        const phi = PI * (1 - k);
        const m = mul(move(c.x, c.y + (sign * c.h) / 6), mul(turn(sign * phi, 0, 0), move(0, (sign * c.h) / 6)));
        const lit = 0.56 + 0.44 * Math.abs(Math.cos(phi));
        const open = phi < PI / 2;
        if (open) r.print(id, { x: 0, y: 0, m, w: c.w, h: third, crop: part(sign < 0 ? 0 : 2), round: 1, shade: lit });
        else r.print("cover", { x: 0, y: 0, m, w: c.w, h: third, crop: sign < 0 ? [0, 1, 1, -1] : [0, 0.08, 1, 0.02], round: 1, shade: lit });
      };
      fold(b, 1);
      fold(a, -1);
      return;
    }
    // close enough to read, then the whole page again
    const z = io(seg(l, 1.84, 2.2)) - io(seg(l, 2.84, 3.04));
    const down = seg(l, 2.16, 2.86) * 0.05;
    const x = seg(l, 3.06, 3.4);
    const crop: Crop = [mix(0, WORDS[0], z), mix(0, WORDS[1] + down, z), mix(1, WORDS[2], z), mix(1, WORDS[3], z)];
    r.print(id, { x: c.x, y: c.y - x * x * this.h * 0.5, w: c.w, h: c.h, crop, round: 4, scale: 1 - x * 0.2, rz: -x * 0.12, shadow: 0.5, alpha: 1 - x });
  }
}
