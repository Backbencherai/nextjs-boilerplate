"use client";

import { useEffect, useId, useRef } from "react";
import { gsap, reduced } from "../lib/gsap";
import { buzz } from "../lib/haptic";
import { sfx } from "../lib/sfx";
import { burst } from "../lib/burst";
import { loadFont } from "../lib/fonts";
import { borrow, getFlower } from "../lib/flower";
import { heart } from "../lib/flower/shapes";
import { dice, wordHeart } from "../lib/wordart";
import { PALETTE, namesShape } from "../os/stage";
import { callName, picUrl, type Site } from "./made";
import { COLOR, INFO } from "./looks";

/* ──────────────────────────────────────────────────────────────
   Six ways a made site can begin. Each waits closed ("gate"), plays when it
   is tapped ("show"), and says when it is done, so the page can scroll.
   ────────────────────────────────────────────────────────────── */

export type Phase = "gate" | "show" | "open";
export type HeroProps = { site: Site; phase: Phase; tap: () => void; shown: () => void; quiet?: boolean; still?: boolean };

const HEART = "M12 20.5s-8-4.9-8-10.6A4.6 4.6 0 0 1 12 7.300a4.600 4.600 0 0 1 8 2.600c0 5.700-8 10.600-8 10.600z";
const Heart = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden>
    <path d={HEART} fill="currentColor" />
  </svg>
);
const first = (n: string) => Array.from(n)[0]?.toUpperCase() ?? "♥";
const cssFont = (n: string, or: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || or;

/** runs once, when the hero has been tapped */
function useShow(phase: Phase, run: () => void | (() => void)) {
  const did = useRef(false);
  useEffect(() => {
    if (phase === "gate" || did.current) return;
    did.current = true;
    return run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase === "gate"]);
}

const Title = ({ site, className = "" }: { site: Site; className?: string }) => (
  <div className={`md-title ${className}`}>
    <h1>{site.head || `${site.a} & ${site.b}`}</h1>
    <p>
      from {site.a}, to {callName(site)}
    </p>
  </div>
);

/* ── 1. written in hearts ── */

export function Hearts({ site, phase, tap, shown, quiet }: HeroProps) {
  const host = useRef<HTMLDivElement>(null);
  const still = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (phase === "gate") return;
    const box = host.current!;
    const f = reduced() ? null : getFlower();
    if (!f) {
      // the same heart, painted once
      const c = still.current!;
      const k = Math.min(2, window.devicePixelRatio || 1);
      const [w, h] = [box.clientWidth, box.clientHeight];
      [c.width, c.height] = [w * k, h * k];
      const g = c.getContext("2d")!;
      g.scale(k, k);
      const s = Math.min(w * 0.86, h * 0.6, 560);
      const col = COLOR[site.color];
      void loadFont(`700 20px ${cssFont("--f-ui", "sans-serif")}`).then(() => {
        g.setTransform(1, 0, 0, 1, 0, 0);
        wordHeart(g, { x: ((w - s) / 2) * k, y: (h * 0.4 - s * 0.45) * k, w: s * k, h: s * 0.9 * k }, cssFont("--f-ui", "sans-serif"), [col.light, "#ffffff", col.main, col.light], 17 * k);
        c.classList.add("on");
        shown();
      });
      return;
    }
    let dead = false;
    const T = Math.tan((30 * Math.PI) / 360);
    const { s, cam } = f;
    const back = borrow(box, () => () => {
      f.stop();
      f.onFrame = null;
      f.leave();
      gsap.killTweensOf([s, cam]);
      Object.assign(s, PALETTE, { build: 1.2, ink: 1, beat: 0, morph: 0 });
      f.set(0, "flower");
    });
    f.shape("heart", () => heart(1.35, f.words.a, f.aspects));
    const key = `made-${site.a}-${site.b}`;
    const seat = (name: string, wide: number) => {
      const b = f.bounds(name);
      const [top, low] = [f.h * 0.1, f.h * 0.7];
      const p = Math.min((Math.min(f.w, 1100) * wide) / (2 * b.r), ((low - top) * 0.96) / (b.top - b.low));
      return { dist: f.h / p / (2 * T), y: (b.top + b.low) / 2, sy: 1 - (top + low) / f.h };
    };
    const H = seat("heart", 0.86);
    f.hot = -1;
    f.lang = -1;
    f.leave();
    f.set(0, "heart");
    Object.assign(s, PALETTE, { build: 0, ink: 1, beat: 0, hop: 1, lit: 0, lookX: 0, lookY: 0, air: 0, warm: 0, sun: 0, glow: 1.4, shiftX: 0, shiftY: H.sy, morph: 0 });
    Object.assign(cam, { x: 0, y: H.y, z: 0, fov: 30, yaw: -1.5, pitch: 0.12, dist: H.dist * 1.3 });
    const tl = gsap.timeline({ defaults: { ease: "power2.inOut" } });
    const D = 4.4;
    tl.to(s, { build: 1.06, duration: D, ease: "sine.inOut" }, 0.05)
      .to(s, { warm: 0.9, sun: 0.9, duration: D }, 0.05)
      .to(cam, { yaw: 0, pitch: 0.06, dist: H.dist, duration: D + 0.3, ease: "sine.inOut" }, 0.05);
    for (const at of [D + 0.4, D + 1.35])
      tl.call(() => void (!quiet && buzz([16, 110, 10])), undefined, at)
        .fromTo(s, { beat: 0.8 }, { beat: 0, duration: 0.8, ease: "power2.out", immediateRender: false }, at)
        .to(cam, { dist: H.dist * 0.93, duration: 0.1, ease: "power2.out" }, at)
        .to(cam, { dist: H.dist, duration: 0.6, ease: "power2.out" }, at + 0.12);
    const M = D + 2.3;
    tl.call(
      () => {
        if (dead) return;
        namesShape(f, site.a, site.b, cssFont("--f-serif", "Georgia, serif"), key);
        const N = seat(key, 0.84);
        f.set(1, key, { tint: "white" });
        gsap.to(s, { glow: 1.15, duration: 2 });
        gsap.fromTo(s, { morph: 0 }, { morph: 1, duration: 2.2, ease: "sine.inOut" });
        gsap.to(s, { shiftY: N.sy, duration: 2 });
        gsap.to(cam, { dist: N.dist, y: N.y, pitch: 0.03, duration: 2.2, ease: "power2.inOut" });
        gsap.to(cam, { yaw: 0.2, duration: 5, delay: 2.2, ease: "sine.inOut", yoyo: true, repeat: -1 });
      },
      undefined,
      M
    ).call(shown, undefined, M + 1.9);
    f.draw();
    f.start();
    // off the screen it stands still
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? f.start() : f.stop()), { threshold: 0.02 });
    io.observe(box);
    return () => {
      dead = true;
      io.disconnect();
      tl.kill();
      gsap.killTweensOf([s, cam]);
      back();
      f.forget(key);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase === "gate"]);
  return (
    <div className="hz">
      <div className="hz-words" ref={host} aria-hidden>
        <canvas className="hz-still" ref={still} />
      </div>
      {phase === "gate" && (
        <button className="hz-gate" onClick={tap}>
          <Heart className="hz-heart" />
          <span className="md-for hand">for {callName(site)}</span>
          <small>{INFO.hearts.open}</small>
        </button>
      )}
      <Title site={site} className="low" />
    </div>
  );
}

/* ── 2. a letter ── */

export function Letter({ site, phase, tap, shown }: HeroProps) {
  const root = useRef<HTMLDivElement>(null);
  useShow(phase, () => {
    const q = gsap.utils.selector(root.current!);
    if (reduced()) {
      gsap.set(q(".lt-env"), { display: "none" });
      return shown();
    }
    sfx.crack(true);
    buzz([10, 30, 14]);
    const tl = gsap.timeline();
    tl.to(q(".lt-seal .l"), { x: -26, y: 60, rotate: -40, opacity: 0, duration: 0.7, ease: "power2.in" }, 0.1)
      .to(q(".lt-seal .r"), { x: 28, y: 66, rotate: 46, opacity: 0, duration: 0.7, ease: "power2.in" }, 0.1)
      .to(q(".lt-for"), { opacity: 0, duration: 0.3 }, 0.1)
      .to(q(".lt-flap"), { rotateX: 180, duration: 0.75, ease: "power2.inOut" }, 0.55)
      .set(q(".lt-flap"), { zIndex: 0 }, 0.95)
      .to(q(".lt-small"), { yPercent: -72, duration: 0.85, ease: "power3.out" }, 1.15)
      .to(q(".lt-env"), { y: "46cqh", opacity: 0, scale: 0.86, duration: 0.8, ease: "power2.in" }, 1.75)
      .set(q(".lt-env"), { display: "none" })
      .call(shown, undefined, 2.15);
    return () => void tl.kill();
  });
  return (
    <div className={`lt is-${phase}`} ref={root}>
      <button className="lt-env" onClick={tap} disabled={phase !== "gate"} aria-label={`A letter for ${callName(site)}. ${INFO.letter.open}`}>
        <span className="lt-back" />
        <span className="lt-small">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="lt-front" />
        <span className="lt-flap" />
        <span className="lt-seal">
          {["l", "r"].map((s) => (
            <span key={s} className={s}>
              <svg viewBox="0 0 80 80" aria-hidden>
                <path d="M40 4c7 0 9 5 15 7s12 2 15 8 0 11 2 17-1 13-6 17-6 11-12 14-10 3-15 8-13-2-19-4-10-7-12-13-5-9-5-16 4-10 6-16 3-13 9-16S33 4 40 4z" fill="var(--main)" />
                <circle cx="40" cy="40" r="25" fill="none" stroke="rgba(0,0,0,.18)" strokeWidth="3" />
                <circle cx="40" cy="39" r="25" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="1.500" />
                <path d="M40 54s-13-8-13-17.300A7.500 7.500 0 0 1 40 32.500a7.500 7.500 0 0 1 13 4.200C53 46 40 54 40 54z" fill="rgba(255,255,255,.92)" />
              </svg>
            </span>
          ))}
        </span>
        <span className="lt-for hand">for {callName(site)}</span>
      </button>
      {phase === "gate" && <p className="lt-hint">{INFO.letter.open}</p>}
      <article className="lt-paper">
        {site.pic && (
          <figure className="lt-pic">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={picUrl(site.pic)} alt={`${site.a} and ${site.b}`} />
          </figure>
        )}
        <h1 className="hand">My {callName(site)},</h1>
        <Lines text={[site.head, site.text].filter(Boolean).join("\n\n") || "I made you something."} className="hand" />
        <p className="lt-end hand">
          yours, always
          <br />
          <b>{site.a}</b>
        </p>
      </article>
    </div>
  );
}

/** a text that arrives line by line */
export function Lines({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div className={`md-lines ${className}`}>
      {text.split(/\n+/).map((t, i) => (
        <p key={i} style={{ "--i": i } as React.CSSProperties}>
          {t}
        </p>
      ))}
    </div>
  );
}

/* ── 3. our sky ── */

type Dot = { x: number; y: number; fx: number; fy: number; r: number; t: number; w: number; red: boolean };

export function Stars({ site, phase, tap, shown, still }: HeroProps) {
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const show = useRef(0);
  const life = useRef({ go: 0, lines: 0, dim: 0.55 });
  useShow(phase, () => {
    show.current = 1;
    const l = life.current;
    if (reduced()) {
      Object.assign(l, { go: 1, lines: 1, dim: 1 });
      return shown();
    }
    const tl = gsap.timeline();
    tl.to(l, { dim: 1, duration: 1 }, 0)
      .to(l, { go: 1, duration: 3, ease: "none" }, 0.15)
      .to(l, { lines: 1, duration: 1.7, ease: "sine.inOut" }, 2.1)
      .call(shown, undefined, 3.3);
    return () => void tl.kill();
  });
  useEffect(() => {
    const el = box.current!;
    const c = cv.current!;
    const g = c.getContext("2d")!;
    const col = COLOR[site.color];
    let [w, h, k] = [0, 0, 1];
    let sky: { x: number; y: number; r: number; t: number; w: number }[] = [];
    let dots: Dot[] = [];
    let ties: [number, number, number][] = [];
    let dust: HTMLCanvasElement | null = null;
    let raf = 0;
    let on = true;
    let last = 0;
    let fall = 3;
    const serif = cssFont("--f-serif", "Georgia, serif");

    /* the names, turned into stars: points along the edge of the letters, never too close together */
    const chart = () => {
      const r = dice(11);
      const t = document.createElement("canvas");
      [t.width, t.height] = [Math.round(w), Math.round(h)];
      const q = t.getContext("2d", { willReadFrequently: true })!;
      const tall = w / h < 1.05;
      q.textAlign = "center";
      q.textBaseline = "middle";
      q.fillStyle = "#fff";
      const area = { x: w * 0.5, y: h * (tall ? 0.36 : 0.4), w: Math.min(w * 0.88, 1100), h: h * (tall ? 0.44 : 0.36) };
      const parts: { t: string; x: number; y: number; s: number }[] = [];
      const size = (s: string, mw: number, mh: number) => {
        q.font = `600 100px ${serif}`;
        return Math.min(mh, (100 * mw) / Math.max(1, q.measureText(s).width));
      };
      let hs: number;
      let hx = area.x;
      let hy = area.y;
      if (tall) {
        const s = Math.min(size(site.a, area.w, area.h * 0.46), size(site.b, area.w, area.h * 0.46));
        parts.push({ t: site.a, x: area.x, y: area.y - area.h * 0.3, s }, { t: site.b, x: area.x, y: area.y + area.h * 0.32, s });
        hs = Math.min(s * 0.34, 34);
      } else {
        q.font = `600 100px ${serif}`;
        const [wa, wb] = [q.measureText(site.a).width, q.measureText(site.b).width];
        const s = Math.min(area.h * 0.8, (100 * area.w) / (wa + wb + 110));
        const all = ((wa + wb + 110) * s) / 100;
        parts.push({ t: site.a, x: area.x - all / 2 + (wa * s) / 200, y: area.y, s }, { t: site.b, x: area.x + all / 2 - (wb * s) / 200, y: area.y, s });
        hx = area.x - all / 2 + ((wa + 55) * s) / 100;
        hs = Math.min(s * 0.24, 46);
      }
      // between the big stars the letters are full of small ones, so the names can be read
      dust = document.createElement("canvas");
      [dust.width, dust.height] = [Math.round(w * k), Math.round(h * k)];
      const u = dust.getContext("2d")!;
      u.scale(k, k);
      const haze = (d: Uint8ClampedArray, tint: string, many: number) => {
        u.fillStyle = tint;
        for (let i = 0; i < many; i++) {
          const [x, y] = [r() * w, r() * h];
          if (d[(Math.floor(y) * t.width + Math.floor(x)) * 4 + 3] < 128) continue;
          u.globalAlpha = 0.25 + r() * 0.75;
          const z = 0.35 + r() ** 4 * 0.9;
          u.fillRect(x - z / 2, y - z / 2, z, z);
        }
        u.globalAlpha = 1;
      };
      const pts: { x: number; y: number; red: boolean; s: number }[] = [];
      const grab = (red: boolean, gap: number) => {
        const d = q.getImageData(0, 0, t.width, t.height).data;
        haze(d, red ? col.light : "#e8efff", w * h * 0.16);
        const edge: [number, number][] = [];
        for (let y = 1; y < t.height - 1; y++)
          for (let x = 1; x < t.width - 1; x++) {
            const a = d[(y * t.width + x) * 4 + 3] > 127;
            if (a && (d[(y * t.width + x - 1) * 4 + 3] < 128 || d[(y * t.width + x + 1) * 4 + 3] < 128 || d[((y - 1) * t.width + x) * 4 + 3] < 128 || d[((y + 1) * t.width + x) * 4 + 3] < 128)) edge.push([x, y]);
          }
        for (let i = edge.length - 1; i > 0; i--) {
          const j = Math.floor(r() * (i + 1));
          [edge[i], edge[j]] = [edge[j], edge[i]];
        }
        const mine: typeof pts = [];
        for (const [x, y] of edge) if (!mine.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 < gap * gap)) mine.push({ x, y, red, s: gap });
        pts.push(...mine);
        q.clearRect(0, 0, t.width, t.height);
      };
      for (const p of parts) {
        u.font = `600 ${p.s}px ${serif}`;
        u.textAlign = "center";
        u.textBaseline = "middle";
        u.shadowColor = "rgba(150,185,255,.75)";
        u.shadowBlur = p.s * 0.22 * k;
        u.fillStyle = "rgba(176,200,255,.3)";
        u.fillText(p.t, p.x, p.y);
        u.shadowBlur = 0;
        q.font = `600 ${p.s}px ${serif}`;
        q.fillText(p.t, p.x, p.y);
        grab(false, Math.max(7, p.s * 0.085));
      }
      // a heart between them, always a little red
      q.beginPath();
      q.moveTo(hx, hy + hs * 0.95);
      q.bezierCurveTo(hx - hs * 2, hy - hs * 0.2, hx - hs * 1.05, hy - hs * 1.35, hx, hy - hs * 0.42);
      q.bezierCurveTo(hx + hs * 1.05, hy - hs * 1.35, hx + hs * 2, hy - hs * 0.2, hx, hy + hs * 0.95);
      q.fill();
      grab(true, Math.max(6, hs * 0.3));
      dots = pts.map((p, i) => ({ x: p.x, y: p.y, fx: r() * w, fy: r() * h * 0.8, r: 0.8 + r() * 1.1, t: r() * 6.28, w: 1 + r() * 2.4, red: p.red, i }));
      ties = [];
      const had = new Set<string>();
      pts.forEach((p, i) => {
        pts
          .map((q2, j) => ({ j, d: Math.hypot(q2.x - p.x, q2.y - p.y) }))
          .filter((o) => o.j !== i && o.d < p.s * 1.95 && pts[o.j].red === p.red)
          .sort((a, b) => a.d - b.d)
          .slice(0, 2)
          .forEach((o) => {
            const id = i < o.j ? `${i}-${o.j}` : `${o.j}-${i}`;
            if (!had.has(id)) had.add(id), ties.push([i, o.j, p.x / w]);
          });
      });
    };
    const size = () => {
      k = Math.min(2, window.devicePixelRatio || 1);
      [w, h] = [el.clientWidth, el.clientHeight];
      if (!w || !h) return;
      [c.width, c.height] = [Math.round(w * k), Math.round(h * k)];
      const r = dice(5);
      sky = Array.from({ length: Math.round(Math.min(420, (w * h) / 2400)) }, () => ({ x: r() * w, y: r() ** 1.25 * h * 0.94, r: 0.35 + r() ** 3 * 1.5, t: r() * 6.28, w: 0.5 + r() * 2 }));
      chart();
      draw(performance.now());
    };
    const draw = (now: number) => {
      const t = now / 1000;
      const l = life.current;
      g.setTransform(k, 0, 0, k, 0, 0);
      g.clearRect(0, 0, w, h);
      for (const s of sky) {
        g.globalAlpha = (0.35 + 0.5 * (0.5 + 0.5 * Math.sin(t * s.w + s.t))) * l.dim;
        g.fillStyle = "#fff";
        g.beginPath();
        g.arc(s.x, s.y, s.r, 0, 6.283);
        g.fill();
      }
      if (l.go > 0) {
        // each star leaves its own place at its own moment
        const at = dots.map((d, i) => {
          const u = Math.min(1, Math.max(0, l.go * 1.6 - (i / dots.length) * 0.6));
          const e = 1 - (1 - u) ** 3;
          return [d.fx + (d.x - d.fx) * e, d.fy + (d.y - d.fy) * e - Math.sin(e * Math.PI) * 40, e] as const;
        });
        if (l.lines > 0) {
          if (dust) {
            g.globalAlpha = l.lines * (0.86 + 0.14 * Math.sin(t * 0.9));
            g.drawImage(dust, 0, 0, w, h);
          }
          g.lineWidth = 1;
          for (const [i, j, u] of ties) {
            const a = Math.min(1, Math.max(0, l.lines * 1.5 - u * 0.5));
            if (a <= 0) continue;
            g.globalAlpha = 0.34 * a;
            g.strokeStyle = dots[i].red ? col.light : "#dfe8ff";
            g.beginPath();
            g.moveTo(at[i][0], at[i][1]);
            g.lineTo(at[i][0] + (at[j][0] - at[i][0]) * a, at[i][1] + (at[j][1] - at[i][1]) * a);
            g.stroke();
          }
        }
        dots.forEach((d, i) => {
          const [x, y, e] = at[i];
          const tw = 0.72 + 0.28 * Math.sin(t * d.w + d.t);
          g.globalAlpha = Math.min(1, e * 1.5) * tw;
          const R = d.r * 5.5;
          const glow = g.createRadialGradient(x, y, 0, x, y, R);
          glow.addColorStop(0, d.red ? col.light : "#ffffff");
          glow.addColorStop(0.22, d.red ? `${col.light}aa` : "rgba(214,228,255,.62)");
          glow.addColorStop(1, "rgba(160,190,255,0)");
          g.fillStyle = glow;
          g.beginPath();
          g.arc(x, y, R, 0, 6.283);
          g.fill();
        });
      }
      // a shooting star, now and then
      if (!reduced() && !still) {
        const p = (t - fall) / 0.9;
        if (p > 1) fall = t + 4 + Math.random() * 6;
        if (p > 0 && p < 1) {
          const [x, y] = [w * (0.12 + ((fall * 37) % 50) / 100) + p * w * 0.32, h * (0.06 + ((fall * 53) % 22) / 100) + p * h * 0.13];
          const tail = g.createLinearGradient(x, y, x - w * 0.13, y - h * 0.053);
          tail.addColorStop(0, "#fff");
          tail.addColorStop(1, "rgba(255,255,255,0)");
          g.globalAlpha = Math.sin(p * Math.PI);
          g.strokeStyle = tail;
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x - w * 0.13, y - h * 0.053);
          g.stroke();
        }
      }
      g.globalAlpha = 1;
    };
    const loop = (now: number) => {
      raf = 0;
      if (!on) return;
      if (now - last > 30) {
        last = now;
        draw(now);
      }
      raf = requestAnimationFrame(loop);
    };
    let dead = false;
    void loadFont(`600 100px ${serif}`, site.a + site.b).then(() => {
      if (dead) return;
      size();
      if (!reduced() && !still) raf = requestAnimationFrame(loop);
      else window.setTimeout(() => draw(performance.now()), 60);
    });
    const ro = new ResizeObserver(size);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on && !raf && !still && !reduced()) raf = requestAnimationFrame(loop);
    });
    io.observe(el);
    return () => {
      dead = true;
      on = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [site.a, site.b, site.color]);
  return (
    <div className="sk" ref={box}>
      <span className="sk-moon" aria-hidden />
      <canvas ref={cv} role="img" aria-label={`${site.a} and ${site.b}, written in stars`} />
      <svg className="sk-hill" viewBox="0 0 800 260" preserveAspectRatio="none" aria-hidden>
        <path d="M0 132C120 70 240 74 350 112s230 62 450-14v162H0z" fill="color-mix(in srgb, var(--n0) 74%, var(--n1))" />
      </svg>
      {/* two people on the hill, one head on the other's shoulder */}
      <svg className="sk-two" viewBox="0 0 200 152" aria-hidden>
        <linearGradient id="sk-rim" x1="0" y1="0" x2="1" y2=".9">
          <stop offset="0" stopColor="#ffeec4" stopOpacity=".7" />
          <stop offset=".55" stopColor="#ffeec4" stopOpacity=".14" />
          <stop offset="1" stopColor="#ffeec4" stopOpacity="0" />
        </linearGradient>
        <g fill="color-mix(in srgb, var(--n1) 22%, var(--n2))" stroke="url(#sk-rim)" strokeWidth="1.500" strokeLinejoin="round" strokeLinecap="round">
          <path d="M28 153c-1-22 3-42 13-53 6-7 17-9 24-13 3-2 4-5 4-10h20c0 5 2 8 6 10 9 4 18 9 22 20 5 13 6 30 5 46z" />
          <path d="M61.500 60c-3-1-4 2-3 5s2 6 4.500 5M96.500 60c3-1 4 2 3 5s-2 6-4.500 5" />
          <path d="M61 58c-1.500-15 6-25 18-25s19.500 10 18 25c-1 16-8 27-18 27s-17-11-18-27z" />
          <path d="M93 153c-2-20 0-34 8-43 6-7 14-9 20-10l17 1c9 3 17 10 21 22 3 9 4 21 3 30z" />
          <path stroke="none" d="M96 101c15 5 30 7 42 5 8-1 14-1 17 4 3 6 0 12-7 13-16 3-38-2-52-10z" />
          <path fill="none" d="M108 104.500c11 2.300 21 3 30 1.500 8-1 14-1 17 4 3 6 0 12-7 13-13 2.400-29-.4-42-5.600M147.500 107.500c2.500.6 4 2 4.700 4M144.500 111.500c2.700.3 4.500 1.600 5.400 3.700M142 115.800c2.500 0 4.200 1 5.200 2.900" />
          <path d="M95.500 73c0-14 10-22 21.500-20.500 13 1.700 19.500 13 18.500 27-.8 11 4 19 3.500 30-.4 8-8 12.500-17 12.500-11 0-18-6-17.500-16 .5-9-9-18-9-33z" />
        </g>
      </svg>
      <svg className="sk-hill" viewBox="0 0 800 260" preserveAspectRatio="none" aria-hidden>
        <path d="M0 214c150-66 300-86 430-66s250 58 370 30v82H0z" fill="color-mix(in srgb, var(--n1) 55%, var(--n2))" />
      </svg>
      {phase === "gate" && (
        <button className="md-gate" onClick={tap}>
          <span className="md-for hand">for {callName(site)}</span>
          <b className="md-pill">{INFO.stars.open}</b>
        </button>
      )}
      <Title site={site} className="low" />
    </div>
  );
}

/* ── 4. the question ── */

function Bear({ x, y, flip, fur, light, id }: { x: number; y: number; flip?: boolean; fur: string; light: string; id: string }) {
  return (
    <g transform={`translate(${x} ${y})${flip ? " scale(-1 1)" : ""}`}>
      <g className="ak-bob">
        <defs>
          <radialGradient id={id} cx=".4" cy=".3" r=".9">
            <stop offset="0" stopColor={light} />
            <stop offset=".75" stopColor={fur} />
          </radialGradient>
        </defs>
        <path d="M-52 150c-8-54 14-92 52-92s60 38 52 92z" fill={`url(#${id})`} />
        <ellipse cx="4" cy="128" rx="28" ry="34" fill="#fff" opacity=".34" />
        <circle cx="-42" cy="-36" r="21" fill={fur} />
        <circle cx="42" cy="-36" r="21" fill={fur} />
        <circle cx="-42" cy="-34" r="11.500" fill="#ffb3bd" opacity=".75" />
        <circle cx="42" cy="-34" r="11.500" fill="#ffb3bd" opacity=".75" />
        <path d="M0-56c40 0 64 26 64 60S38 64 0 64s-64-26-64-60 24-60 64-60z" fill={`url(#${id})`} />
        <ellipse cx="6" cy="26" rx="27" ry="21" fill="#fff" opacity=".82" />
        <g className="ak-blink" fill="#33201c">
          <ellipse cx="-20" cy="2" rx="5.200" ry="6.600" />
          <ellipse cx="30" cy="2" rx="5.200" ry="6.600" />
        </g>
        <circle cx="-18" cy="-.6" r="1.800" fill="#fff" />
        <circle cx="32" cy="-.6" r="1.800" fill="#fff" />
        <path d="M-1 16.500c0-3.500 14-3.500 14 0 0 3.800-5 7-7 7s-7-3.200-7-7z" fill="#33201c" />
        <path d="M6 24v5m0 0c-2 5-9 6-12 2m12-2c2 5 9 6 12 2" fill="none" stroke="#33201c" strokeWidth="2.600" strokeLinecap="round" />
        <ellipse cx="-34" cy="20" rx="9" ry="6" fill="#ff8a9b" opacity=".55" />
        <ellipse cx="46" cy="20" rx="8" ry="6" fill="#ff8a9b" opacity=".55" />
        {/* the paw that holds the heart */}
        <path d="M18 92c14-10 34-12 42-4 6 7 1 17-9 19-12 2-27 2-36-3z" fill={fur} />
      </g>
    </g>
  );
}

export function Ask({ site, phase, tap, shown, quiet }: HeroProps) {
  const root = useRef<HTMLDivElement>(null);
  const id = useId().replace(/:/g, "");
  useShow(phase, () => {
    const q = gsap.utils.selector(root.current!);
    if (reduced()) {
      gsap.set(q(".ak-lid"), { opacity: 0 });
      gsap.set(q(".ak-pair"), { y: 0 });
      return shown();
    }
    sfx.pop();
    const tl = gsap.timeline();
    tl.to(q(".ak-box"), { keyframes: { scaleY: [1, 0.9, 1.04, 1], scaleX: [1, 1.05, 0.98, 1] }, duration: 0.5, ease: "sine.inOut", transformOrigin: "50% 100%" }, 0)
      .to(q(".ak-lid"), { y: -250, x: 90, rotate: 38, opacity: 0, duration: 0.95, ease: "power2.out", transformOrigin: "50% 50%" }, 0.24)
      .fromTo(q(".ak-pair"), { y: 230 }, { y: 0, duration: 1.05, ease: "elastic.out(1, .62)" }, 0.34)
      .fromTo(q(".ak-heart"), { scale: 0, transformOrigin: "50% 60%" }, { scale: 1, duration: 0.8, ease: "back.out(2.4)" }, 0.85)
      .call(
        () => {
          const r = root.current?.querySelector(".ak-art")?.getBoundingClientRect();
          if (r && !quiet) burst(r.left + r.width / 2, r.top + r.height * 0.45, { n: 26, speed: [220, 520], size: [12, 24] });
        },
        undefined,
        0.5
      )
      .call(shown, undefined, 1.3);
    return () => void tl.kill();
  });
  return (
    <div className="ak" ref={root}>
      <Title site={site} className="top" />
      <button className="ak-art" onClick={tap} disabled={phase !== "gate"} aria-label={phase === "gate" ? `A present for ${callName(site)}. ${INFO.ask.open}` : "Two bears holding a heart"}>
        <svg viewBox="0 0 400 420" aria-hidden>
          <defs>
            <clipPath id={`${id}c`}>
              <rect x="-60" y="-160" width="520" height="430" />
            </clipPath>
            <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="var(--light)" />
              <stop offset="1" stopColor="var(--main)" />
            </linearGradient>
          </defs>
          <ellipse cx="200" cy="404" rx="168" ry="14" fill="var(--deep)" opacity=".16" />
          <g className="ak-box">
            <path d="M62 262h276v14H62z" fill="var(--deep)" opacity=".55" />
          </g>
          <g clipPath={`url(#${id}c)`}>
            <g className="ak-pair">
              <Bear id={`${id}1`} x={138} y={150} fur="#b98660" light="#dcb08b" />
              <Bear id={`${id}2`} x={262} y={152} flip fur="#efd9bd" light="#fff3e2" />
              <g className="ak-heart">
                <path className="ak-beat" d="M200 292s-46-28-46-62a26 26 0 0 1 46-16 26 26 0 0 1 46 16c0 34-46 62-46 62z" fill="var(--main)" />
                <path d="M170 224c1-8 6-14 13-15" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="5" strokeLinecap="round" />
              </g>
            </g>
          </g>
          <g className="ak-box">
            <path d="M66 268h268v118a14 14 0 0 1-14 14H80a14 14 0 0 1-14-14z" fill={`url(#${id}b)`} />
            <path d="M182 268h36v132h-36z" fill="#fff" opacity=".85" />
            <path d="M66 268h268v12H66z" fill="var(--deep)" opacity=".18" />
          </g>
          <g className="ak-lid">
            <path d="M52 226a10 10 0 0 1 10-10h276a10 10 0 0 1 10 10v36a8 8 0 0 1-8 8H60a8 8 0 0 1-8-8z" fill={`url(#${id}b)`} />
            <path d="M180 216h40v54h-40z" fill="#fff" opacity=".92" />
            <path d="M200 216c-14-34-62-44-70-22-6 18 28 28 70 22zm0 0c14-34 62-44 70-22 6 18-28 28-70 22z" fill="#fff" />
            <path d="M200 214c-14-18-42-26-50-17-5 8 18 16 50 17zm0 0c14-18 42-26 50-17 5 8-18 16-50 17z" fill="var(--main)" opacity=".22" />
            <circle cx="200" cy="211" r="11" fill="#fff" />
          </g>
        </svg>
      </button>
      {phase === "gate" && (
        <p className="ak-hint">
          <span className="md-for hand">for {callName(site)}</span>
          <b className="md-pill">{INFO.ask.open}</b>
        </p>
      )}
    </div>
  );
}

/* ── 5. now showing ── */

export function Movie({ site, phase, tap, shown, quiet }: HeroProps) {
  const root = useRef<HTMLDivElement>(null);
  const bars = useRef<{ x: number; w: number }[]>([]);
  if (!bars.current.length) {
    const r = dice(site.a.length * 31 + site.b.length);
    let x = 0;
    while (x < 100) {
      const w = 1 + Math.floor(r() * 3);
      bars.current.push({ x, w });
      x += w + 1 + Math.floor(r() * 3);
    }
  }
  useShow(phase, () => {
    const q = gsap.utils.selector(root.current!);
    if (reduced()) {
      gsap.set(q(".mv-ticket, .mv-lead"), { display: "none" });
      gsap.set(q(".mv-cur"), { scaleX: 0.17 });
      return shown();
    }
    sfx.page();
    buzz([8, 24, 12]);
    const tl = gsap.timeline();
    tl.to(q(".mv-stub"), { x: 70, y: 40, rotate: 16, duration: 0.6, ease: "power2.out" }, 0)
      .to(q(".mv-main"), { x: -14, rotate: -3, duration: 0.5, ease: "power2.out" }, 0)
      .to(q(".mv-ticket"), { opacity: 0, y: -40, duration: 0.45, ease: "power1.in" }, 0.62)
      .set(q(".mv-ticket"), { display: "none" })
      .to(q(".mv-cur"), { scaleX: 0.17, duration: 1.15, ease: "power2.inOut" }, 0.5)
      .to(q(".mv-lead"), { opacity: 1, duration: 0.15 }, 1.05);
    const n = q(".mv-num")[0];
    [3, 2, 1].forEach((v, i) => {
      const at = 1.1 + i * 0.72;
      tl.call(() => {
        if (n) n.textContent = String(v);
        if (!quiet) sfx.beep(v === 1);
      }, undefined, at).fromTo(q(".mv-lead"), { "--sweep": "0deg" }, { "--sweep": "360deg", duration: 0.7, ease: "none", immediateRender: false }, at);
    });
    tl.to(q(".mv-lead"), { opacity: 0, duration: 0.1 }, 3.28)
      .set(q(".mv-lead"), { display: "none" })
      .fromTo(q(".mv-card > *"), { opacity: 0, letterSpacing: "0.12em" }, { opacity: 1, letterSpacing: "0em", duration: 1.5, stagger: 0.38, ease: "power2.out", clearProps: "letterSpacing" }, 3.45)
      .call(shown, undefined, 4.7);
    return () => void tl.kill();
  });
  return (
    <div className={`mv is-${phase}`} ref={root}>
      <span className="mv-beam" aria-hidden />
      <div className="mv-card">
        <small>{site.a} presents</small>
        <h1>{callName(site)}</h1>
        <em>in</em>
        <h2>{site.head || "The best part of my life"}</h2>
        <p>
          starring {site.b} &amp; {site.a}
        </p>
      </div>
      <div className="mv-lead" aria-hidden>
        <b className="mv-num">3</b>
      </div>
      <span className="mv-cur l" aria-hidden />
      <span className="mv-cur r" aria-hidden />
      <button className="mv-ticket" onClick={tap} disabled={phase !== "gate"} aria-label={`A ticket for ${site.b} and ${site.a}. ${INFO.movie.open}`}>
        <span className="mv-main">
          <small>tonight, and every night</small>
          <b>Admit two</b>
          <span className="mv-names">
            {site.b} <Heart /> {site.a}
          </span>
          <span className="mv-row">
            <i>
              Screen<b>∞</b>
            </i>
            <i>
              Row<b>♥</b>
            </i>
            <i>
              Seats<b>1 &amp; 2</b>
            </i>
          </span>
        </span>
        <span className="mv-stub">
          <svg viewBox="0 0 102 30" preserveAspectRatio="none" aria-hidden>
            {bars.current.map((b) => (
              <rect key={b.x} x={b.x} width={b.w} height="30" fill="currentColor" />
            ))}
          </svg>
          <small>{INFO.movie.open}</small>
        </span>
      </button>
    </div>
  );
}

/* ── 6. a mixtape ── */

export function Tape({ site, phase, tap, shown }: HeroProps) {
  const id = useId().replace(/:/g, "");
  useShow(phase, () => {
    sfx.tick();
    const t = window.setTimeout(shown, reduced() ? 0 : 1100);
    return () => clearTimeout(t);
  });
  const reel = (x: number) => (
    <g transform={`translate(${x} 142)`}>
      <circle r="31" fill="#fbf7f0" />
      <circle r="31" fill="none" stroke="#1b1418" strokeOpacity=".25" strokeWidth="2" />
      <g className="tp-reel">
        <circle r="15" fill="#2a2026" />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <rect key={a} x="-3" y="-24" width="6" height="12" rx="2" fill="#2a2026" transform={`rotate(${a})`} />
        ))}
        <path d="M0 6s-6-3.600-6-7.600A3.300 3.300 0 0 1 0-3.400 3.300 3.300 0 0 1 6-1.600C6 2.400 0 6 0 6z" fill="#fff" />
      </g>
    </g>
  );
  return (
    <div className={`tp is-${phase}`}>
      <span className="tp-sun" aria-hidden />
      <svg className="tp-tape" viewBox="0 0 480 304" role="img" aria-label={`A cassette for ${callName(site)}, from ${site.a}`}>
        <defs>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3b2f36" />
            <stop offset="1" stopColor="#1f171c" />
          </linearGradient>
          <clipPath id={`${id}w`}>
            <rect x="150" y="104" width="180" height="76" rx="12" />
          </clipPath>
        </defs>
        <rect x="6" y="6" width="468" height="292" rx="24" fill={`url(#${id}s)`} />
        <rect x="6.750" y="6.750" width="466.500" height="290.500" rx="23.500" fill="none" stroke="#fff" strokeOpacity=".14" strokeWidth="1.500" />
        {[26, 454].flatMap((x) => [26, 278].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="5.500" fill="#0f0a0d" stroke="#fff" strokeOpacity=".18" />))}
        <rect x="38" y="28" width="404" height="186" rx="13" fill="#fdf8ef" />
        <path d="M38 118h404v24H38z" fill="var(--pop)" />
        <path d="M38 142h404v24H38z" fill="var(--light)" />
        <path d="M38 166h404v24H38z" fill="var(--main)" />
        <path d="M58 62h364M58 92h364" stroke="#d9cbbb" strokeWidth="1.500" />
        <text x="62" y="56" className="tp-hand" fontSize="25" fill="#33262d">
          for {callName(site)} ♥
        </text>
        <text x="62" y="86" className="tp-hand" fontSize="19" fill="#6d5a62">
          mixed by {site.a}
        </text>
        <text x="420" y="56" textAnchor="end" className="tp-ui" fontSize="15" fill="var(--main)">
          SIDE A
        </text>
        <rect x="146" y="100" width="188" height="84" rx="16" fill="#1c1418" />
        <g clipPath={`url(#${id}w)`}>
          <rect x="150" y="104" width="180" height="76" fill="#574850" />
          <circle cx="190" cy="142" r="52" fill="#2b1f1c" />
          <circle cx="290" cy="142" r="40" fill="#2b1f1c" />
          <rect x="150" y="104" width="180" height="76" fill="#fff" opacity=".05" />
        </g>
        {reel(190)}
        {reel(290)}
        <path d="M112 298l16-60h224l16 60z" fill="#2c2229" stroke="#fff" strokeOpacity=".1" />
        <circle cx="168" cy="272" r="7" fill="#0f0a0d" />
        <circle cx="312" cy="272" r="7" fill="#0f0a0d" />
        <rect x="222" y="264" width="36" height="13" rx="3" fill="#0f0a0d" />
      </svg>
      {phase === "gate" ? (
        <button className="tp-play" onClick={tap}>
          <span>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M8 5.500v13a1 1 0 0 0 1.500.9l10.400-6.500a1 1 0 0 0 0-1.800L9.500 4.600A1 1 0 0 0 8 5.500z" fill="currentColor" />
            </svg>
          </span>
          {INFO.tape.open}
        </button>
      ) : (
        <span className="tp-eq" aria-hidden>
          {Array.from({ length: 21 }, (_, i) => (
            <i key={i} style={{ "--i": i } as React.CSSProperties} />
          ))}
        </span>
      )}
      <Title site={site} />
    </div>
  );
}
