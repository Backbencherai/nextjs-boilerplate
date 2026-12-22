"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { useOS } from "../os/store";
import { G } from "../os/icons";
import { FlowerArt } from "../os/FlowerStage";
import { namesShape, PALETTE, tally } from "../os/stage";
import { borrow, getFlower, TOTAL, type Flower } from "../lib/flower";
import type { V3 } from "../lib/flower/engine";
import { globe, heart, page, infinity } from "../lib/flower/shapes";
import { LANGUAGES } from "../data/languages";
import { HOMES } from "../data/world";
import { cropFor, full, us, words as T } from "../content";
import { gsap, reduced } from "../lib/gsap";
import { norm } from "../lib/detect";
import { canSpeak, CODES, useSpeak } from "../lib/speak";
import { sfx } from "../lib/sfx";
import { buzz } from "../lib/haptic";
import { useEsc, useToast } from "./ui";
import { loadFont } from "../lib/fonts";

/* 22,000: the flower itself, in her hands. She can turn it, fly down to any single word, light up
   one language at a time, and let all the words become a globe, a heart, their names or a photo. */

type Shape = "flower" | "world" | "heart" | "names" | "photo" | "forever";
type Box = { x: number; y: number; w: number; h: number };

const T15 = Math.tan((30 * Math.PI) / 360);
const HOME = LANGUAGES.findIndex((l) => l.lang === "Gujarati");
const fmt = (n: number) => n.toLocaleString("en-US");
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/* how each one may be turned, and how it drifts when nobody is holding it */
type Turn = {
  /** keeps going round, or swings gently around its front */
  spin?: number;
  sway?: number;
  /** can't be turned further than this to the side (flat things) */
  side?: number;
  up: [number, number];
  rest: number;
  close: number;
  glow: number;
};
const TURN: Record<Shape, Turn> = {
  flower: { spin: 0.09, up: [-0.35, 1.45], rest: 0.2, close: 0.26, glow: 1 },
  world: { spin: 0.12, up: [-1.2, 1.35], rest: 0.3, close: 0.3, glow: 1.75 },
  heart: { sway: 0.55, up: [-1.1, 1.1], rest: 0.08, close: 0.3, glow: 1.45 },
  names: { sway: 0.2, side: 0.8, up: [-0.6, 0.6], rest: 0.04, close: 0.24, glow: 1.7 },
  photo: { sway: 0.16, side: 0.6, up: [-0.4, 0.4], rest: 0, close: 0.2, glow: 1.15 },
  forever: { sway: 0.6, up: [-1.1, 1.1], rest: 0.14, close: 0.26, glow: 1.45 },
};

export default function Words({ visible, params, nonce }: AppProps) {
  const os = useOS();
  const desk = os.mode === "desktop";
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const eng = useRef<Engine | null>(null);
  const [live, setLive] = useState<"wait" | "yes" | "no">("wait");
  const [shape, setShape] = useState<Shape>("flower");
  const [lang, setLang] = useState(-1);
  const [word, setWord] = useState(-1);
  const [list, setList] = useState(false);
  const [q, setQ] = useState("");
  const [touched, setTouched] = useState(false);
  const { speak, speaking, voiceFor } = useSpeak();
  const [toast, show] = useToast();

  /* the flower comes here while this is open, and goes back afterwards */
  useEffect(() => {
    const el = host.current!;
    const f = getFlower();
    if (!f) return setLive("no");
    const e = new Engine(f, el, root.current!, desk);
    eng.current = e;
    e.onWord = setWord;
    e.onCount = (n) => num.current && (num.current.textContent = fmt(n));
    e.onTouch = () => setTouched(true);
    const back = borrow(el, () => {
      e.wake();
      return () => e.sleep();
    });
    setLive("yes");
    return () => {
      e.dead = true;
      back();
      eng.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => eng.current?.setDesk(desk), [desk]);
  useEffect(() => eng.current?.show(visible), [visible, live]);
  useEffect(() => {
    if (typeof params?.lang === "string") pickLang(LANGUAGES.findIndex((l) => l.lang === params.lang));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce]);

  // Esc goes back one step: the list, then the word, then the language
  useEsc(list || word >= 0 || lang >= 0, () => (list ? setList(false) : word >= 0 ? leaveWord() : pickLang(-1)));

  const counts = useMemo(() => {
    const n = new Array<number>(LANGUAGES.length).fill(0);
    const a = live === "yes" ? getFlower()?.words.a : null;
    if (a) for (let i = 0; i < TOTAL; i++) n[a[i * 4]]++;
    return n;
  }, [live]);

  const change = (s: Shape) => {
    sfx.tap();
    setWord(-1);
    setTouched(true);
    if (s === shape && s === "photo") return eng.current?.nextPhoto();
    setShape(s);
    eng.current?.become(s);
  };
  const pickLang = (i: number) => {
    setLang(i);
    setList(false);
    setQ("");
    setWord(-1);
    eng.current?.light(i);
    if (i >= 0) sfx.pop();
  };
  const visit = (i: number, skip = -1) => {
    buzz(8);
    eng.current?.visit(i, skip);
  };
  const leaveWord = () => {
    eng.current?.leave();
    setWord(-1);
  };
  const say = (i: number) => {
    if (!speak(LANGUAGES[i])) show(`This device has no ${LANGUAGES[i].lang} voice`);
  };

  const found = useMemo(() => {
    const n = norm(q);
    return LANGUAGES.map((l, i) => ({ ...l, i })).filter((l) => !n || norm(l.lang).includes(n) || norm(l.text).includes(n));
  }, [q]);

  const f = word >= 0 ? getFlower() : null;
  const at = f ? f.words.a[word * 4] : lang;
  const l = at >= 0 ? LANGUAGES[at] : null;
  const line = T.shapes.find((s) => s.id === shape)?.line;

  const listing = (
    <div className="wd-list">
      <label className="wd-search">
        <G n="search" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search languages" aria-label="Search a language" />
      </label>
      <ul role="list">
        {found.map((x) => (
          <li key={x.lang}>
            <button className={x.i === lang ? "on" : ""} aria-pressed={x.i === lang} onClick={() => pickLang(x.i === lang ? -1 : x.i)}>
              <b>{x.lang}</b>
              <span lang={CODES[x.lang]}>{x.text}</span>
              {counts[x.i] > 0 && <em>{counts[x.i]}</em>}
            </button>
          </li>
        ))}
        {!found.length && <li className="wd-none">I don’t know “{q}” yet. Teach me?</li>}
      </ul>
    </div>
  );

  return (
    <div className={`app wd-app ${live === "no" ? "flat" : ""} ${word >= 0 ? "near" : ""}`} ref={root} data-tone="light">
      <div className="wd-stage" ref={host} aria-hidden>
        {live === "no" && <FlowerArt className="wd-still" />}
      </div>

      <header className="wd-head">
        <div>
          <h1>
            <span ref={num}>{fmt(us.total)}</span>
          </h1>
          <p>{T.sub}</p>
        </div>
        <button className="wd-round" onClick={() => void save(eng.current, show)} aria-label="Save this as a picture" disabled={live !== "yes"}>
          <G n="download" />
        </button>
      </header>

      {desk && <aside className="wd-side">{listing}</aside>}

      <div className="wd-panel">
        {l ? (
          <div className="wd-card" key={word >= 0 ? `w${word}` : `l${lang}`}>
            <p className="wd-meta">
              <b>{l.lang}</b>
              {word >= 0 ? ` · No. ${fmt(eng.current?.rank(word) ?? 0)} of ${fmt(TOTAL)}` : ` · ${counts[at]} of the ${fmt(TOTAL)}`}
            </p>
            <p className="wd-say" lang={CODES[l.lang]}>
              {l.text}
            </p>
            <div className="wd-acts">
              <button onClick={() => say(at)} className={speaking ? "on" : ""} disabled={!canSpeak()} aria-disabled={!voiceFor(l.lang)}>
                <G n="speaker" />
                Listen
              </button>
              {live === "yes" && (
                <button onClick={() => visit(at, word)}>
                  <G n="next" />
                  {word >= 0 ? "Next one" : "Fly to one"}
                </button>
              )}
              {word >= 0 && live === "yes" && (
                <button onClick={() => pickLang(at)}>
                  <G n="heart" />
                  All {counts[at]}
                </button>
              )}
              <button className="x" onClick={word >= 0 ? leaveWord : () => pickLang(-1)} aria-label={word >= 0 ? "Back to the whole thing" : "Show every language again"}>
                <G n="close" />
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="wd-line" key={touched ? shape : "hint"}>
              {live === "yes" && !touched ? (desk ? T.hintDesk : T.hint) : line}
            </p>
            {live === "yes" && (
              <div className="wd-shapes" role="group" aria-label="What the words make">
                {T.shapes
                  .filter((s) => s.id !== "forever" || os.s.update === "installed")
                  .map((s) => (
                    <button key={s.id} aria-pressed={shape === s.id} aria-label={s.label} onClick={() => change(s.id as Shape)}>
                      {s.id === "forever" ? <G n="forever" /> : s.label}
                    </button>
                  ))}
              </div>
            )}
            <div className="wd-more">
              {!desk && (
                <button onClick={() => (sfx.tap(), setList(true))}>
                  <G n="globe" />
                  {LANGUAGES.length} languages
                </button>
              )}
              {live === "yes" &&
                (shape === "photo" ? (
                  <button onClick={() => (sfx.tap(), eng.current?.nextPhoto())}>
                    <G n="image" />
                    Another photo
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      sfx.whoosh();
                      setShape("flower");
                      setLang(-1);
                      eng.current?.regrow();
                    }}
                  >
                    <G n="replay" />
                    Write it again
                  </button>
                ))}
            </div>
          </>
        )}
      </div>

      {!desk && list && (
        <div className="wd-sheet" role="dialog" aria-modal="true" aria-label="Languages">
          <header>
            <h2>{LANGUAGES.length} ways to say it</h2>
            <button className="wd-round" onClick={() => setList(false)} aria-label="Close">
              <G n="close" />
            </button>
          </header>
          {listing}
        </div>
      )}
      {toast}
    </div>
  );
}

/* a picture of what she is looking at, with one line under it, ready for a status or a wall */
async function save(e: Engine | null, show: (t: string) => void) {
  const cv = e?.snapshot();
  if (!cv) return;
  const W = 1080;
  const H = 1350;
  const out = document.createElement("canvas");
  out.width = W;
  out.height = H;
  const g = out.getContext("2d")!;
  const b = e!.area();
  const k = cv.width / e!.f.w;
  // the part of the screen the flower is on, filling the picture
  const want = W / (H - 150);
  let [w, h] = [b.w, b.h];
  if (w / h > want) h = Math.min(e!.f.h, w / want);
  else w = Math.min(e!.f.w, h * want);
  if (w / h > want) w = h * want;
  else h = w / want;
  const x = clamp(b.x + b.w / 2 - w / 2, 0, e!.f.w - w);
  const y = clamp(b.y + b.h / 2 - h / 2, 0, e!.f.h - h);
  g.fillStyle = "#0b0408";
  g.fillRect(0, 0, W, H);
  g.drawImage(cv, x * k, y * k, w * k, h * k, 0, 0, W, H - 150);
  const fade = g.createLinearGradient(0, H - 270, 0, H - 150);
  fade.addColorStop(0, "rgba(11,4,8,0)");
  fade.addColorStop(1, "rgba(11,4,8,1)");
  g.fillStyle = fade;
  g.fillRect(0, H - 270, W, 121);
  const ff = getComputedStyle(document.documentElement);
  const big = `600 46px ${ff.getPropertyValue("--f-serif") || "serif"}`;
  const small = `500 27px ${ff.getPropertyValue("--f-ui") || "sans-serif"}`;
  await Promise.all([loadFont(big), loadFont(small)]);
  g.textAlign = "center";
  g.fillStyle = "#ffe9ec";
  g.font = big;
  g.fillText(`${fmt(us.total)} I love yous`, W / 2, H - 92);
  g.fillStyle = "rgba(255,190,202,.8)";
  g.font = small;
  g.fillText(`in ${us.languages} languages, for ${us.her}`, W / 2, H - 46);
  const blob = await new Promise<Blob | null>((r) => out.toBlob(r, "image/jpeg", 0.92));
  if (!blob) return show("Couldn’t save it, sorry");
  const file = new File([blob], "22000-i-love-yous.jpg", { type: "image/jpeg" });
  try {
    if (navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file] });
  } catch (err) {
    if ((err as DOMException)?.name === "AbortError") return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  show("Saved the picture");
}

/* ── everything the hand and the camera do ── */

class Engine {
  dead = false;
  onWord: (i: number) => void = () => {};
  onCount: (n: number) => void = () => {};
  onTouch: () => void = () => {};
  private shape: Shape = "flower";
  private lang = -1;
  private word = -1;
  /** the side we look at it from (null: straight on) */
  private from: V3 | null = null;
  private photo = -1;
  private o = { yaw: 0.16, pitch: 0.2, vy: 0, vp: 0, zoom: 1, to: 1, drag: false, idle: 0 };
  private pose = { dist: 10, y: 0, sx: 0, sy: 0 };
  private close = false;
  private next: Shape | null = null;
  private fly: gsap.core.Timeline | null = null;
  private seen = true;
  private births: Float32Array | null = null;
  private count: ReturnType<typeof tally> | null = null;
  private off: (() => void)[] = [];
  private awake = false;
  private calm = reduced();

  constructor(
    public f: Flower,
    private el: HTMLElement,
    private root: HTMLElement,
    private desk: boolean
  ) {}

  setDesk(d: boolean) {
    this.desk = d;
    this.fit(false);
  }

  /** the free part of the screen, between the title and the buttons */
  area(): Box {
    const R = this.root.getBoundingClientRect();
    const k = R.width / (this.root.offsetWidth || 1) || 1;
    const q = (s: string) => {
      const e = this.root.querySelector<HTMLElement>(s);
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return { l: (r.left - R.left) / k, t: (r.top - R.top) / k, r: (r.right - R.left) / k, b: (r.bottom - R.top) / k };
    };
    const head = q(".wd-head");
    const pan = q(".wd-panel");
    const side = this.desk ? q(".wd-side") : null;
    // a phone on its side: the buttons stand beside the scene, so it gets the whole height
    if (pan && head && !side && pan.l > this.root.offsetWidth * 0.4) {
      const l = (q(".wd-head > div")?.r ?? 0) + 4;
      return { x: l, y: head.t + 2, w: Math.max(120, pan.l - l), h: Math.max(120, this.root.offsetHeight - head.t - 20) };
    }
    const x = side ? side.r : 0;
    const y = head ? head.b : 60;
    // the scene fades out just above the buttons, so everything has to end before that
    return { x, y: y + 6, w: this.root.offsetWidth - x, h: Math.max(120, (pan ? pan.t : this.root.offsetHeight - 170) - 34 - y) };
  }

  private want(s: Shape) {
    const f = this.f;
    const b = s === "flower" ? { r: 1.55, top: 1.2, low: -1.62 } : f.bounds(this.nameOf(s));
    const a = this.area();
    const p = Math.min((a.w * 0.93) / (2 * b.r), (a.h * 0.93) / (b.top - b.low));
    return { dist: f.h / p / (2 * T15), y: (b.top + b.low) / 2, sx: ((a.x + a.w / 2) / f.w) * 2 - 1, sy: 1 - ((a.y + a.h / 2) / f.h) * 2 };
  }
  private nameOf(s: Shape) {
    return s === "photo" ? (this.desk ? "us-wide" : "us-tall") : s === "world" ? "globe" : s === "forever" ? "infinity" : s;
  }
  private get page(): [number, number] {
    return this.desk ? [4.1, 2.95] : [2.62, 3.5];
  }
  private make(s: Shape) {
    const f = this.f;
    const a = f.words.a;
    if (s === "world") f.shape("globe", () => globe(1.5, a, f.aspects));
    if (s === "heart") f.shape("heart", () => heart(1.35, a, f.aspects));
    if (s === "forever") f.shape("infinity", () => infinity(1.7, a, f.aspects));
    if (s === "names") namesShape(f, us.from, us.her, getComputedStyle(document.documentElement).getPropertyValue("--f-serif") || "serif");
    if (s === "photo") f.shape(this.nameOf(s), () => page(...this.page, a, f.aspects));
  }

  /* the flower has just arrived in this window */
  wake() {
    const f = this.f;
    this.awake = true;
    this.count ??= tally(f);
    gsap.killTweensOf([f.s, f.cam]);
    this.word = -1;
    f.hot = -1;
    f.lang = this.lang;
    this.make(this.shape);
    f.set(0, this.shape === "flower" ? "flower" : this.nameOf(this.shape), { tint: this.shape === "photo" ? "photo" : "pink" });
    Object.assign(f.s, PALETTE, { build: 1.2, ink: 1, beat: 0, lookX: 0, lookY: 0, hop: 1, lit: this.lang >= 0 ? 1 : 0, page: this.shape === "photo" ? 0.3 : 0, glow: TURN[this.shape].glow });
    Object.assign(f.cam, { x: 0, z: 0, fov: 30 });
    // words in the air stay out of the title, and out of the list next to it
    const texts = [".wd-head > div", ".wd-side"].map((x) => [this.root.querySelector(x)]);
    const sit = () => {
      this.fit(false);
      if (this.awake) f.leave(...texts);
    };
    sit();
    f.onFrame = (dt) => this.frame(dt);
    this.hands();
    const ro = new ResizeObserver(() => requestAnimationFrame(sit));
    ro.observe(this.root);
    const pan = this.root.querySelector(".wd-panel");
    if (pan) ro.observe(pan);
    this.off.push(() => ro.disconnect());
    if (this.seen) f.start();
  }
  sleep() {
    const f = this.f;
    this.awake = false;
    this.off.forEach((x) => x());
    this.off = [];
    this.fly?.kill();
    this.fly = null;
    gsap.killTweensOf([f.s, f.cam, this.o, this.pose]);
    f.onFrame = null;
    f.hot = -1;
    f.lang = -1;
    Object.assign(f.s, { focus: 0, hop: 1, lit: 0, morph: 0, page: 0, glow: 1 });
    f.leave();
    f.set(0, "flower");
    f.stop();
    if (!this.dead) this.onWord(-1);
  }
  show(on: boolean) {
    this.seen = on;
    if (!this.awake) return;
    if (on) this.f.start();
    else this.f.stop();
  }

  private fit(soft: boolean) {
    if (!this.awake) return;
    const w = this.want(this.shape);
    if (soft && !this.calm) gsap.to(this.pose, { ...w, duration: 1.9, ease: "power2.inOut", overwrite: true });
    else if (!this.fly) {
      gsap.killTweensOf(this.pose);
      Object.assign(this.pose, w);
    }
  }

  private frame(dt: number) {
    const f = this.f;
    const o = this.o;
    const t = TURN[this.shape];
    // someone who asked for less motion gets a flower that only moves when she moves it
    if (this.calm) f.time = 4;
    if (!o.drag) {
      o.idle += dt;
      o.yaw += o.vy * dt;
      o.pitch += o.vp * dt;
      const slow = Math.exp(-dt * 2.6);
      o.vy *= slow;
      o.vp *= slow;
      const rest = clamp((o.idle - 1.4) / 2, 0, 1);
      if (t.sway) {
        const front = Math.round(o.yaw / (2 * Math.PI)) * 2 * Math.PI;
        const to = front + (this.calm ? 0 : Math.sin(f.time * 0.5) * t.sway);
        o.yaw += (to - o.yaw) * (1 - Math.exp(-dt * 1.8 * rest));
      } else if (!this.calm) o.yaw += (t.spin ?? 0) * rest * dt;
      o.pitch += (t.rest - o.pitch) * (1 - Math.exp(-dt * 0.7 * rest));
    }
    if (t.side) o.yaw = clamp(o.yaw, -t.side, t.side);
    o.pitch = clamp(o.pitch, t.up[0], t.up[1]);
    o.zoom += (o.to - o.zoom) * (1 - Math.exp(-dt * 9));
    f.cam.yaw = o.yaw;
    f.cam.pitch = o.pitch;
    f.cam.dist = this.pose.dist * o.zoom;
    // up close the petals run behind the title, so it gets its quiet strip there too
    const close = o.zoom < 0.8;
    if (close !== this.close) this.el.classList.toggle("up-close", (this.close = close));
    f.cam.y = this.pose.y;
    f.s.shiftX = this.pose.sx;
    f.s.shiftY = this.pose.sy;
    if (this.word >= 0) f.aim(this.word, this.fill(), 0, this.from);
  }
  /** how much of the free space one word takes up when we are next to it */
  private fill() {
    const a = this.area2;
    return Math.min(0.66, (a.w / this.f.w) * 0.62);
  }
  private box: Box | null = null;
  private boxAt = 0;
  private get area2() {
    // measuring the page is slow; twice a second is plenty
    if (!this.box || performance.now() - this.boxAt > 500) {
      this.box = this.area();
      this.boxAt = performance.now();
    }
    return this.box;
  }

  /* ── fingers, mouse, wheel ── */

  private hands() {
    const el = this.el;
    const f = this.f;
    const o = this.o;
    const at = new Map<number, { x: number; y: number }>();
    let start = { x: 0, y: 0, t: 0, moved: false, gap: 0, zoom: 1 };
    let last = { x: 0, y: 0, t: 0 };
    const pos = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const k = r.width / f.w || 1;
      return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
    };
    const gap = () => {
      const [a, b] = [...at.values()];
      return Math.hypot(a.x - b.x, a.y - b.y) || 1;
    };
    const down = (e: PointerEvent) => {
      if (e.button > 0) return;
      const p = pos(e);
      at.set(e.pointerId, p);
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}
      this.onTouch();
      o.drag = true;
      o.idle = 0;
      o.vy = o.vp = 0;
      gsap.killTweensOf(o);
      if (at.size === 1) {
        start = { ...p, t: performance.now(), moved: false, gap: 0, zoom: o.to };
        last = { ...p, t: performance.now() };
      } else if (at.size === 2) start = { ...start, moved: true, gap: gap(), zoom: o.to };
      f.pointer(p.x, p.y, at.size === 1 && this.word < 0);
    };
    const move = (e: PointerEvent) => {
      const p = pos(e);
      if (!at.has(e.pointerId)) {
        if (e.pointerType === "mouse" && this.word < 0) f.pointer(p.x, p.y, true);
        return;
      }
      at.set(e.pointerId, p);
      if (at.size === 2) {
        o.to = clamp(start.zoom * (start.gap / gap()), TURN[this.shape].close, 1.5);
        if (this.word >= 0 && gap() < start.gap * 0.8) this.leave();
        return;
      }
      if (!start.moved && Math.hypot(p.x - start.x, p.y - start.y) < 7) return;
      start.moved = true;
      if (this.word >= 0) {
        // pulling away from a word lets go of it
        if (Math.hypot(p.x - start.x, p.y - start.y) > 60) this.leave();
        last = { ...p, t: performance.now() };
        return;
      }
      const k = (3.4 / Math.min(f.w, 900)) * clamp(o.zoom, 0.35, 1);
      const now = performance.now();
      const dt = Math.max(0.008, (now - last.t) / 1000);
      const dx = -(p.x - last.x) * k;
      const dy = (p.y - last.y) * k;
      o.yaw += dx;
      o.pitch += dy;
      o.vy = o.vy * 0.5 + (dx / dt) * 0.5;
      o.vp = o.vp * 0.5 + (dy / dt) * 0.5;
      last = { ...p, t: now };
      f.pointer(p.x, p.y, true);
    };
    const up = (e: PointerEvent) => {
      if (!at.delete(e.pointerId)) return;
      const p = pos(e);
      if (at.size === 1) {
        const [q] = [...at.values()];
        last = { ...q, t: performance.now() };
        return;
      }
      o.drag = false;
      o.idle = 0;
      o.vy = clamp(o.vy, -5, 5);
      o.vp = clamp(o.vp, -3, 3);
      if (performance.now() - last.t > 90) o.vy = o.vp = 0;
      if (e.pointerType !== "mouse") f.pointer(p.x, p.y, false);
      if (start.moved || e.type !== "pointerup" || performance.now() - start.t > 600) return;
      this.tap(p.x, p.y);
    };
    const out = () => f.pointer(0, 0, false);
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      this.onTouch();
      o.idle = 0;
      const d = e.deltaY * (e.deltaMode === 1 ? 18 : 1);
      if (this.word >= 0) {
        if (d > 12) this.leave();
        return;
      }
      o.to = clamp(o.to * Math.exp(d * (e.ctrlKey ? 0.01 : 0.0016)), TURN[this.shape].close, 1.5);
    };
    const on = <K extends keyof HTMLElementEventMap>(k: K, h: (e: HTMLElementEventMap[K]) => void, opt?: AddEventListenerOptions) => {
      el.addEventListener(k, h, opt);
      this.off.push(() => el.removeEventListener(k, h, opt));
    };
    on("pointerdown", down);
    on("pointermove", move);
    on("pointerup", up);
    on("pointercancel", up);
    on("pointerleave", out);
    on("wheel", wheel, { passive: false });
  }

  private tap(x: number, y: number) {
    const f = this.f;
    if (this.fly) return;
    const i = f.pick(x, y);
    f.ripple(x, y);
    if (!f.solid(i)) {
      if (this.word >= 0) this.leave();
      return;
    }
    if (i === this.word) return;
    buzz(10);
    this.look(i);
  }

  /* ── one word ── */

  private look(i: number) {
    const f = this.f;
    const was = this.word >= 0 && f.s.focus > 0.9;
    this.word = i;
    this.onWord(i);
    f.hot = -1;
    f.pointer(0, 0, false);
    gsap.killTweensOf(f.s, "focus,hop,lit");
    gsap.to(f.s, { lit: 0, duration: 0.4 });
    sfx.whoosh();
    this.from = f.approach(i, this.fill());
    if (this.calm) {
      f.aim(i, this.fill(), 0, this.from);
      Object.assign(f.s, { focus: 1, hop: 1, lit: 0 });
      f.hot = i;
      return;
    }
    const lands = () => {
      if (this.word === i) f.hot = i;
    };
    if (was) {
      f.hopTo(i, this.fill(), this.from);
      gsap.to(f.s, { hop: 1, duration: 1.25, ease: "power2.inOut" });
      gsap.delayedCall(0.85, lands);
    } else {
      f.s.hop = 1;
      f.aim(i, this.fill(), 0, this.from);
      gsap.to(f.s, { focus: 1, duration: 1.7, ease: "power3.inOut" });
      gsap.delayedCall(1.15, lands);
    }
  }
  leave() {
    if (this.word < 0) return;
    const f = this.f;
    this.word = -1;
    this.onWord(-1);
    f.hot = -1;
    this.o.idle = 0;
    gsap.killTweensOf(f.s, "focus,hop");
    f.s.hop = 1;
    gsap.to(f.s, { focus: 0, duration: this.calm ? 0 : 1.2, ease: "power3.inOut" });
    if (this.lang >= 0) gsap.to(f.s, { lit: 1, duration: 0.8, delay: 0.4 });
  }
  visit(phrase: number, skip: number) {
    if (this.fly) return;
    const i = this.f.find(phrase, this.fill(), skip);
    if (i >= 0) this.look(i);
  }

  /** light up one language; on the globe, turn to where it is spoken */
  light(i: number) {
    const f = this.f;
    if (this.word >= 0) this.leave();
    this.lang = i;
    if (i >= 0) f.lang = i;
    gsap.killTweensOf(f.s, "lit");
    gsap.to(f.s, { lit: i >= 0 ? 1 : 0, duration: this.calm ? 0 : 0.7, ease: "power2.out", onComplete: () => void (this.lang < 0 && (f.lang = -1)) });
    if (i >= 0 && this.shape === "world") this.face(i);
  }
  private face(i: number, stay = -5) {
    const [lat, lon] = HOMES[i];
    const o = this.o;
    const turn = 2 * Math.PI;
    let yaw = (lon * Math.PI) / 180;
    yaw += Math.round((o.yaw - yaw) / turn) * turn;
    o.vy = o.vp = 0;
    o.idle = stay;
    gsap.to(o, { yaw, pitch: clamp((lat * Math.PI) / 180, -0.9, 0.95), duration: this.calm ? 0 : 1.6, ease: "power3.inOut", onUpdate: () => void (o.idle = stay) });
  }

  /* ── from one shape to the next ── */

  become(s: Shape) {
    if (this.fly) {
      this.next = s;
      this.fly.timeScale(2.6);
      return;
    }
    if (this.word >= 0) this.leave();
    if (s === this.shape) return;
    // let the button show it was pressed before the heavy part
    window.setTimeout(() => {
      if (this.awake && !this.fly) this.morph(s);
    }, 30);
  }

  private async morph(s: Shape) {
    const f = this.f;
    const from = this.shape;
    this.make(s);
    if (s === "photo") {
      if (this.photo < 0) this.photo = 0;
      const p = await this.fetch(this.photo);
      if (!p || !this.awake || this.fly) return;
      f.usePhoto(p.pic, this.page, p.crop);
      this.ready(this.photo + 1);
    }
    this.shape = s;
    f.set(1, s === "flower" ? "flower" : this.nameOf(s), { tint: s === "photo" ? "photo" : "pink" });
    this.o.to = 1;
    this.o.vy = this.o.vp = 0;
    this.fit(true);
    const quick = this.calm;
    const o = this.o;
    // things with a front turn it to her; the globe starts at the language she lit, or at home
    if (s === "world") this.face(this.lang >= 0 ? this.lang : HOME, 0);
    else if (TURN[s].sway) {
      o.yaw = Math.atan2(Math.sin(o.yaw), Math.cos(o.yaw));
      gsap.to(o, { yaw: 0, pitch: TURN[s].rest, duration: quick ? 0 : 1.6, ease: "power2.inOut", onUpdate: () => void (o.idle = 0) });
    }
    sfx.whoosh();
    const tl = gsap.timeline({
      onComplete: () => {
        this.fly = null;
        f.settle();
        this.fit(false);

        const n = this.next;
        this.next = null;
        if (n && n !== this.shape) this.become(n);
      },
    });
    this.fly = tl;
    if (from === "photo") tl.to(f.s, { page: 0, duration: 0.5 }, 0);
    tl.fromTo(f.s, { morph: 0 }, { morph: 1, duration: 2.5, ease: "sine.inOut" }, 0).to(f.s, { air: s === "flower" ? PALETTE.air : 0, duration: 1 }, s === "flower" ? 1.5 : 0)
      .to(f.s, { glow: TURN[s].glow, duration: 1.2, ease: "sine.inOut" }, 1.1);
    if (s === "photo") tl.to(f.s, { page: 0.3, duration: 0.9 }, 1.9);
    if (quick) tl.progress(1);
  }

  private list() {
    return this.desk ? T.wide : T.tall;
  }
  private fetch(k: number) {
    const id = this.list()[k % this.list().length];
    const [w, h] = this.page;
    return this.f
      .fetchPhoto(full(id), `/photos/depth/${id}.jpg`)
      .then((pic) => ({ pic, crop: cropFor(id, w / h) }))
      .catch(() => null);
  }
  private ahead: { k: number; p: ReturnType<Engine["fetch"]> } | null = null;
  private ready(k: number) {
    this.ahead = { k, p: this.fetch(k) };
  }

  /** every word lets go and comes back as the next photo */
  async nextPhoto() {
    if (this.fly || this.shape !== "photo") return;
    if (this.word >= 0) this.leave();
    const f = this.f;
    this.photo = (this.photo + 1) % this.list().length;
    const got = this.ahead?.k === this.photo ? await this.ahead.p : await this.fetch(this.photo);
    if (!got || !this.awake || this.fly) return;
    this.ready((this.photo + 1) % this.list().length);
    f.set(1, this.nameOf("photo"), { tint: "photo" });
    this.o.to = 1;
    sfx.whoosh();
    const tl = gsap.timeline({
      onComplete: () => {
        this.fly = null;
        f.settle();
      },
    });
    this.fly = tl;
    tl.to(f.s, { page: 0, duration: 0.35 }, 0)
      .fromTo(f.s, { morph: 0 }, { morph: 1, duration: 2.1, ease: "sine.inOut" }, 0)
      .to(f.s, { ink: 0.5, duration: 0.35, yoyo: true, repeat: 1, ease: "sine.inOut" }, 0.7)
      .call(() => f.usePhoto(got.pic, this.page, got.crop), undefined, 1.05)
      .to(f.s, { page: 0.3, duration: 0.7 }, 1.6);
    if (this.calm) tl.progress(1);
  }

  /** plant it again and watch all 22,000 being written */
  regrow() {
    const f = this.f;
    if (this.word >= 0) this.leave();
    this.fly?.kill();
    this.next = null;
    this.light(-1);
    if (this.calm) return;
    const o = this.o;
    this.shape = "flower";
    f.set(0, "flower");
    Object.assign(f.s, { morph: 0, page: 0, ink: 1, glow: 1, build: 0, open: 0, grow: 0.62, tilt: 0.34, air: 0 });
    o.to = 1;
    this.fit(true);
    let shown = -1;
    const tl = gsap.timeline({
      onComplete: () => {
        this.fly = null;
        this.onCount(TOTAL);
      },
    });
    this.fly = tl;
    tl.to(
      f.s,
      {
        build: 1.08,
        duration: 7.5,
        ease: "sine.inOut",
        onUpdate: () => {
          const n = this.count!.words(f.s.build);
          if (n !== shown) this.onCount((shown = n));
        },
      },
      0.1
    )
      .to(f.s, { grow: 0.86, duration: 4, ease: "power1.inOut" }, 3)
      .to(f.s, { open: 1, grow: 1, tilt: PALETTE.tilt, duration: 2.8, ease: "power2.inOut" }, 6.6)
      .to(f.s, { air: PALETTE.air, duration: 1.5 }, 7.6)
      .call(() => (sfx.success(), buzz([12, 40, 18])), undefined, 7.4);
  }

  /** which one it was, in the order they were written */
  rank(i: number) {
    const b = this.f.words.b;
    if (!this.births) {
      this.births = new Float32Array(TOTAL);
      for (let k = 0; k < TOTAL; k++) this.births[k] = b[k * 4 + 1];
      this.births.sort();
    }
    let lo = 0;
    let hi = TOTAL;
    const v = b[i * 4 + 1];
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (this.births[m] < v) lo = m + 1;
      else hi = m;
    }
    return lo + 1;
  }

  /** one clean frame, straight off the canvas */
  snapshot() {
    if (!this.awake) return null;
    this.f.draw();
    const c = document.createElement("canvas");
    c.width = this.f.canvas.width;
    c.height = this.f.canvas.height;
    c.getContext("2d")!.drawImage(this.f.canvas, 0, 0);
    return c;
  }
}
