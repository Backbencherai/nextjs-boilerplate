"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, reduced } from "../lib/gsap";
import { load, save } from "../lib/store";
import { buzz } from "../lib/haptic";
import { sfx } from "../lib/sfx";
import { burst, rain } from "../lib/burst";
import { createScore, type Score } from "../lib/score";
import { borrow, getFlower, type Flower } from "../lib/flower";
import { heart, infinity } from "../lib/flower/shapes";
import { COLS, LINES, heartCells } from "../lib/heartgrid";
import { Certificate, ON, PAD, SIGN, drawInk, handName, signed, type Ink, type Signed } from "../lib/certificate";
import { canSendPictures, download, sendPicture } from "../lib/savepic";
import { captions, facePos, forever as T, thumb, us } from "../content";
import { pushChat } from "../apps/chatlog";
import { useEsc } from "../apps/ui";
import { G } from "./icons";
import { useOS } from "./store";
import { endFinale, useFinale, type Finale } from "./finale";
import { audible, pause, play, useMusic } from "./music";
import { PALETTE, homeShape } from "./stage";

/* ──────────────────────────────────────────────────────────────
   The ending. The phone goes dark to install Forever 1.0: all the
   22,000 words come back and write a heart, it beats, it becomes a
   road without an end, and the road becomes every photo of them.
   Then she signs for it.
   ────────────────────────────────────────────────────────────── */

type Part = "film" | "photos" | "sign";

export default function Forever() {
  const how = useFinale();
  return how === "off" ? null : <Ending key={how} how={how} />;
}

function Ending({ how }: { how: Exclude<Finale, "off"> }) {
  const os = useOS();
  const osRef = useRef(os);
  osRef.current = os;
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLElement>(null);
  const [part, setPart] = useState<Part>(how === "sign" ? "sign" : "film");
  const [step, setStep] = useState(0);
  const [pop, setPop] = useState(false);
  const [say, setSay] = useState<string | null>(null);
  const [paper, setPaper] = useState<Signed | null>(signed);
  const score = useRef<Score>(null);
  const film = useRef<gsap.core.Timeline | gsap.core.Tween | null>(null);
  const back = useRef<(() => void) | null>(null);
  const once = useRef({ in: false, out: false, signed: false });
  const m = useMusic();
  const mRef = useRef(m);
  mRef.current = m;
  const song = useRef(false);

  /* their song goes quiet when the phone goes dark, and comes back with the photos */
  const songBack = () => {
    if (song.current) play();
    song.current = false;
  };

  const installed = () => {
    if (once.current.in || how !== "install") return;
    once.current.in = true;
    save("dos-update-date", Date.now());
    osRef.current.setUpdate("installed");
  };

  /* the flower goes back to whoever had it before */
  const release = () => {
    back.current?.();
    back.current = null;
  };

  const progress = (p: number) => {
    if (bar.current) bar.current.style.transform = `scaleX(${p})`;
    setStep(Math.min(T.steps.length - 1, Math.floor(p * T.steps.length)));
  };

  const land = () => {
    installed();
    setPart("photos");
    sfx.success();
    songBack();
    const h = root.current?.querySelector(".ev-heart")?.getBoundingClientRect();
    if (h) burst(h.left + h.width / 2, h.top + h.height / 2, { n: 44, speed: [260, 620], size: [12, 26] });
    if (!reduced()) gsap.fromTo(".ev-heart", { scale: 1 }, { keyframes: { scale: [1, 1.05, 1, 1.03, 1] }, duration: 0.7, ease: "sine.inOut" });
    if (host.current) gsap.to(host.current, { opacity: 0, duration: 0.9, delay: 0.2, onComplete: release });
  };

  useEffect(() => {
    if (how === "sign") return;
    const f = reduced() ? null : getFlower();
    let dead = false;
    if (!f) {
      // without the words: the four steps, then the photos
      const k = { p: 0 };
      film.current = gsap.to(k, {
        p: 1,
        duration: 3.2,
        ease: "none",
        onUpdate: () => progress(k.p),
        onComplete: () => {
          setPop(true);
          land();
        },
      });
      return () => void film.current?.kill();
    }
    if (osRef.current.s.prefs.sounds) {
      score.current = createScore();
      score.current?.resume();
      song.current = !!score.current && audible(mRef.current);
      if (song.current) pause();
    }
    // the heavy sums happen in the dark, while nothing moves yet
    const timers = [
      window.setTimeout(() => {
        const el = root.current;
        if (dead || !el || !host.current) return;
        back.current = borrow(host.current, () => () => {
          f.stop();
          f.onFrame = null;
          f.leave();
          gsap.killTweensOf([f.s, f.cam]);
          Object.assign(f.s, PALETTE, { build: 1.2, ink: 1, beat: 0 });
          f.set(0, "flower");
        });
        f.shape("heart", () => heart(1.35, f.words.a, f.aspects));
        timers.push(
          window.setTimeout(() => {
            if (dead) return;
            f.shape("infinity", () => infinity(1.7, f.words.a, f.aspects));
            const tl = shoot(f, el, { score: score.current, progress, installed, land });
            film.current = tl;
            // the last thing on this canvas was the wallpaper: draw over it before anyone sees it
            f.draw();
            f.start();
            gsap.to(host.current, { opacity: 1, duration: 0.8 });
            if (process.env.NODE_ENV !== "production") (window as unknown as { __ever?: unknown }).__ever = tl;
          }, 60)
        );
      }, 560),
    ];
    const hid = () => (document.hidden ? film.current?.pause() : film.current?.play());
    document.addEventListener("visibilitychange", hid);
    return () => {
      dead = true;
      timers.forEach(clearTimeout);
      document.removeEventListener("visibilitychange", hid);
      film.current?.kill();
      release();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(
    () => () => {
      score.current?.end(0.8);
      songBack();
    },
    []
  );

  // nothing behind it can be reached while it is on
  useEffect(() => {
    const el = root.current!;
    const was = document.activeElement as HTMLElement | null;
    const rest = [...(el.parentElement?.children ?? [])].filter((x) => x !== el && !x.classList.contains("yt-card") && !x.hasAttribute("inert"));
    rest.forEach((x) => x.setAttribute("inert", ""));
    el.focus({ preventScroll: true });
    return () => {
      rest.forEach((x) => x.removeAttribute("inert"));
      if (was?.isConnected) was.focus({ preventScroll: true });
    };
  }, []);

  const skip = () => {
    film.current?.kill();
    score.current?.calm();
    // whatever the film had already done to the photos is undone, so they come in their own way
    gsap.set(".ev-tile", { clearProps: "opacity,visibility,transform" });
    setPop(true);
    land();
  };

  const close = () => {
    if (once.current.out) return;
    once.current.out = true;
    installed();
    const o = osRef.current;
    const first = how === "install";
    if (first) {
      pushChat({ from: "him", text: T.chat }, true);
      pushChat({ from: "him", text: T.gift }, true);
      window.setTimeout(() => !o.s.prefs.dnd && o.ping({ app: "messages", title: us.from, body: T.ping, go: { id: "messages" } }), 2400);
      rain(60);
    }
    if (once.current.signed) pushChat({ from: "him", text: T.sign.chat }, true);
    gsap.to(root.current, { opacity: 0, duration: reduced() ? 0.01 : 0.45, ease: "power1.inOut", onComplete: endFinale });
  };

  useEsc(true, () => (part === "film" ? skip() : close()));

  return (
    <div className={`ever is-${part}`} ref={root} role="dialog" aria-modal="true" aria-label={T.name} tabIndex={-1}>
      <div className="ev-stage" ref={host} aria-hidden />

      {part === "film" && (
        <div className="ev-film">
          <div className="ev-prog" role="status">
            <span className="ev-track" aria-hidden>
              <i ref={bar} />
            </span>
            <b>{T.steps[step]}</b>
            <small>{T.warn}</small>
          </div>
          <p className="ev-line ev-l1 hand">{T.beat}</p>
          <p className="ev-line ev-l2">{T.road}</p>
        </div>
      )}

      {part !== "sign" && (
        <div className={`ev-photos ${pop ? "pop" : ""}`} key="photos" inert={part === "film"}>
          <div className="ev-heart" style={{ "--cols": COLS, "--lines": LINES } as React.CSSProperties}>
            {heartCells.map((c) => (
              <button
                key={c.id}
                className={`ev-tile ${say === c.id ? "on" : ""}`}
                style={{ "--x": c.x, "--y": c.y, "--f": c.far } as React.CSSProperties}
                aria-label={captions[c.id]}
                aria-pressed={say === c.id}
                onClick={() => {
                  sfx.tap();
                  buzz(8);
                  setSay((s) => (s === c.id ? null : c.id));
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumb(c.id)} alt="" draggable={false} style={{ objectPosition: facePos(c.id) }} />
              </button>
            ))}
          </div>
          <div className="ev-end">
            <h2>{T.title}</h2>
            <p className={say ? "hand" : ""} key={say ?? "done"} aria-live="polite">
              {say ? captions[say] : T.done}
            </p>
            <button className="btn ev-go" onClick={() => (sfx.tap(), setPart("sign"))}>
              {paper ? "Our certificate" : T.sign.ask}
              <G n="next" />
            </button>
          </div>
        </div>
      )}

      {part === "sign" && (
        <Paper
          was={paper}
          thud={() => score.current?.beat(1.2)}
          onSigned={(s) => {
            once.current.signed = true;
            save(SIGN, s);
            setPaper(s);
          }}
          close={close}
        />
      )}

      <div className="ev-bar">
        {part === "film" ? (
          <button className="op-ic op-skip" onClick={skip}>
            <span>Skip</span>
            <G n="next" />
          </button>
        ) : (
          <button className="op-ic" onClick={close} aria-label="Back to your phone">
            <G n="close" />
          </button>
        )}
      </div>
    </div>
  );
}

/* ── the paper ── */

function Paper({ was, thud, onSigned, close }: { was: Signed | null; thud: () => void; onSigned: (s: Signed) => void; close: () => void }) {
  const os = useOS();
  const sheet = useRef<HTMLCanvasElement>(null);
  const pad = useRef<HTMLCanvasElement>(null);
  const cert = useRef<Certificate | null>(null);
  const ink = useRef<Ink>(was?.ink ?? []);
  const typed = useRef(!!was?.typed);
  const [ready, setReady] = useState(false);
  const [has, setHas] = useState<"nothing" | "some" | "enough">("nothing");
  const [done, setDone] = useState(!!was);
  const [note, setNote] = useState("");
  const raf = useRef(0);
  const at = useRef({ on: false, x: 0, y: 0, t: 0, w: 0 });

  useEffect(() => {
    const c = new Certificate(sheet.current!);
    cert.current = c;
    c.ink = ink.current;
    c.typed = typed.current;
    c.seal = was ? 1 : 0;
    let dead = false;
    void c.load(was?.at ?? (load<number>("dos-update-date", 0) || Date.now())).then(() => !dead && setReady(true));
    return () => {
      dead = true;
      cancelAnimationFrame(raf.current);
      gsap.killTweensOf(c);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* the pad and the paper show the same line at the same moment */
  const draw = () => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const p = pad.current;
      const g = p?.getContext("2d");
      if (p && g) {
        const k = Math.min(3, window.devicePixelRatio || 1);
        const [w, h] = [Math.round(p.clientWidth * k), Math.round(p.clientHeight * k)];
        if (p.width !== w || p.height !== h) [p.width, p.height] = [w, h];
        g.clearRect(0, 0, w, h);
        if (typed.current) handName(g, us.her, 0, 0, w, getComputedStyle(document.documentElement).getPropertyValue("--f-hand") || "cursive");
        else drawInk(g, ink.current, 0, 0, w);
      }
      const c = cert.current;
      if (!c) return;
      c.ink = ink.current;
      c.typed = typed.current;
      c.draw();
    });
  };
  useEffect(() => {
    const p = pad.current;
    if (!p) return;
    const ro = new ResizeObserver(draw);
    ro.observe(p);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const spot = (e: { clientX: number; clientY: number }) => {
    const r = pad.current!.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1 / PAD, Math.max(0, (e.clientY - r.top) / r.width))] as const;
  };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button > 0 || at.current.on) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (typed.current) {
      typed.current = false;
      ink.current = [];
    }
    const [x, y] = spot(e);
    at.current = { on: true, x, y, t: e.timeStamp, w: 0.0105 };
    ink.current = [...ink.current, [x, y, 0.0105]];
    if (has === "nothing") setHas("some");
    draw();
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const a = at.current;
    if (!a.on) return;
    const s = ink.current[ink.current.length - 1];
    const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const q of all.length ? all : [e.nativeEvent]) {
      const [x, y] = spot(q);
      const d = Math.hypot(x - a.x, y - a.y);
      if (d < 0.006 || s.length > 3000) continue;
      // a quick hand draws a thin line, a slow one a thick line, like a real pen
      const v = d / Math.max(4, q.timeStamp - a.t);
      a.w += (Math.min(0.0135, Math.max(0.0048, 0.0145 - v * 4.2)) - a.w) * 0.35;
      s.push(+x.toFixed(4), +y.toFixed(4), +a.w.toFixed(5));
      [a.x, a.y, a.t] = [x, y, q.timeStamp];
    }
    draw();
  };
  const up = () => {
    if (!at.current.on) return;
    at.current.on = false;
    let len = 0;
    for (const s of ink.current) for (let i = 3; i < s.length; i += 3) len += Math.hypot(s[i] - s[i - 3], s[i + 1] - s[i - 2]);
    setHas(len > 0.3 ? "enough" : "some");
  };
  const clear = () => {
    sfx.tap();
    ink.current = [];
    typed.current = false;
    setHas("nothing");
    draw();
  };
  const type = () => {
    sfx.tap();
    ink.current = [];
    typed.current = true;
    setHas("enough");
    draw();
  };

  const finish = () => {
    const c = cert.current;
    if (!c || done) return;
    onSigned({ ink: ink.current, typed: typed.current || undefined, at: Date.now() });
    setDone(true);
    const hit = () => {
      buzz([34, 50, 16]);
      thud();
      const r = sheet.current?.getBoundingClientRect();
      if (r) burst(r.left + r.width / 2, r.top + r.height * 0.84, { n: 26, speed: [160, 420], size: [10, 20] });
      if (!reduced() && sheet.current) gsap.fromTo(sheet.current, { y: 0 }, { keyframes: { y: [0, 5, -3, 0] }, duration: 0.3, ease: "none" });
    };
    if (reduced()) {
      c.seal = 1;
      c.draw();
      return hit();
    }
    // her name dries for a moment, then the seal comes down
    gsap.fromTo(c, { seal: 0.01 }, { seal: 1, duration: 0.36, delay: 0.55, ease: "power3.in", immediateRender: false, onUpdate: () => c.draw(), onComplete: hit });
  };

  const name = "certificate-of-forever.jpg";
  const keep = async () => {
    const b = await cert.current?.blob();
    if (!b) return setNote("Couldn’t save it, sorry");
    download(b, name);
    setNote("Saved ♥");
  };
  const send = async () => {
    const b = await cert.current?.blob();
    if (b && (await sendPicture(b, name)) === "saved") setNote("Saved ♥");
  };

  return (
    <div className={`ev-sign ${done ? "done" : ""}`}>
      <div className={`ev-paper ${ready ? "in" : ""}`}>
        <canvas ref={sheet} role="img" aria-label={`${T.paper.top} ${T.paper.title}: ${us.her} and ${us.from}, signed by ${done ? "both" : us.from}`} />
      </div>
      {done ? (
        <div className="ev-card" key="done">
          <h2>{T.sign.done}</h2>
          <p role="status">{note || T.sign.where}</p>
          <div className="ev-acts">
            <button className="btn" onClick={() => void keep()}>
              <G n="download" /> Save it
            </button>
            {canSendPictures() && (
              <button className="btn soft" onClick={() => void send()}>
                <G n="send" /> Send it
              </button>
            )}
          </div>
          <button className="btn soft block" onClick={close}>
            Back to your {os.mode === "phone" ? "phone" : "desktop"}
          </button>
        </div>
      ) : (
        <div className="ev-card" key="sign">
          <h2>{T.sign.ask}</h2>
          <p>{T.sign.why}</p>
          <div className="ev-pad" style={{ "--on": `${ON * 100}%`, aspectRatio: PAD } as React.CSSProperties}>
            <canvas ref={pad} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} role="img" aria-label={`A place for ${us.her} to sign`} />
            {has === "nothing" && <span aria-hidden>{os.mode === "desktop" ? T.sign.hintDesk : T.sign.hint}</span>}
          </div>
          <div className="ev-acts">
            {has === "nothing" ? (
              <button className="btn soft" onClick={type}>
                Type it for me
              </button>
            ) : (
              <button className="btn soft" onClick={clear}>
                Start over
              </button>
            )}
            <button className="btn" disabled={has !== "enough" || !ready} onClick={finish}>
              Make it official
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── one timeline, every shot ── */

type Ctx = { score: Score; progress: (p: number) => void; installed: () => void; land: () => void };

function shoot(f: Flower, el: HTMLElement, c: Ctx) {
  const q = gsap.utils.selector(el);
  const { s, cam } = f;
  const T15 = Math.tan((30 * Math.PI) / 360);
  const box = el.getBoundingClientRect();
  const low = q(".ev-prog")[0].getBoundingClientRect().top - box.top - 26;
  const top = 62;
  // as big as fits between the button at the top and the words at the bottom
  const seat = (name: string, wide: number) => {
    const b = f.bounds(name);
    const p = Math.min((Math.min(f.w, 1250) * wide) / (2 * b.r), ((low - top) * 0.94) / (b.top - b.low));
    return { dist: f.h / p / (2 * T15), y: (b.top + b.low) / 2, sy: 1 - (top + low) / f.h };
  };
  // a little air around it, for the beats
  const H = seat("heart", 0.85);
  const L = seat("infinity", 0.95);

  // where the thirty photos will be
  let size = "";
  const plan = () => {
    if (size === `${f.w}x${f.h}`) return;
    size = `${f.w}x${f.h}`;
    const r = q(".ev-heart")[0].getBoundingClientRect();
    const [b, u] = [el.getBoundingClientRect(), r.width / COLS];
    homeShape(
      f,
      heartCells.map((k) => ({ x: r.left - b.left + k.x * u + 2, y: r.top - b.top + k.y * u + 2, w: u - 4, h: u - 4, r: u * 0.17 }))
    );
  };
  plan();

  gsap.killTweensOf([s, cam]);
  f.hot = -1;
  f.lang = -1;
  f.leave(q(".ev-prog"), q(".ev-line"));
  f.set(0, "heart");
  Object.assign(s, PALETTE, { build: 0, ink: 1, beat: 0, hop: 1, lit: 0, lookX: 0, lookY: 0, air: 0, warm: 0, sun: 0, glow: 1.45, shiftX: 0, shiftY: H.sy });
  Object.assign(cam, { x: 0, y: H.y, z: 0, fov: 30, yaw: -1.7, pitch: 0.12, dist: H.dist * 1.28 });

  const tl = gsap.timeline({ defaults: { ease: "power2.inOut" } });

  /* 1. installing: every word flies in and takes its place in the heart */
  const D = 6.4;
  tl.to(s, { build: 1.06, duration: D, ease: "sine.inOut", onUpdate: () => c.progress(Math.min(1, s.build / 1.06)) }, 0.1)
    .to(s, { warm: 0.9, sun: 0.9, duration: D }, 0.1)
    .to(cam, { yaw: 0, pitch: 0.06, dist: H.dist, duration: D + 0.5, ease: "sine.inOut" }, 0.1)
    .call(() => c.score?.swell(3), undefined, D - 3)
    .call(c.installed, undefined, D + 0.1)
    .to(q(".ev-prog"), { opacity: 0, duration: 0.45 }, D + 0.3);

  /* 2. dhadak dhadak */
  const B = D + 0.75;
  const dhadak = (at: number, k = 1) =>
    tl
      .call(
        () => {
          c.score?.beat(k);
          buzz([16, 110, 10]);
        },
        undefined,
        at
      )
      .fromTo(s, { beat: 0.8 * k }, { beat: 0, duration: 0.8, ease: "power2.out", immediateRender: false }, at)
      .to(cam, { dist: H.dist * (1 - 0.075 * k), duration: 0.1, ease: "power2.out" }, at)
      .to(cam, { dist: H.dist * (1 - 0.012 * k), duration: 0.14, ease: "power1.in" }, at + 0.1)
      .to(cam, { dist: H.dist * (1 - 0.045 * k), duration: 0.09, ease: "power2.out" }, at + 0.24)
      .to(cam, { dist: H.dist, duration: 0.42, ease: "power2.out" }, at + 0.33);
  dhadak(B);
  dhadak(B + 1.05);
  dhadak(B + 2.1, 1.3);
  tl.fromTo(q(".ev-l1"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }, B + 0.45).to(q(".ev-l1"), { opacity: 0, duration: 0.4 }, B + 3.0);

  /* 3. a road without an end */
  const I = B + 3.1;
  tl.call(
    () => {
      f.set(1, "infinity");
      c.score?.rush(2);
    },
    undefined,
    I
  )
    .fromTo(s, { morph: 0 }, { morph: 1, duration: 2.5, ease: "sine.inOut", immediateRender: false }, I + 0.02)
    .to(s, { shiftY: L.sy, duration: 2.2 }, I)
    .to(cam, { yaw: 0.66, pitch: 0.24, dist: L.dist, y: L.y, duration: 2.3 }, I)
    .to(cam, { yaw: -0.6, pitch: 0.08, duration: 3.7, ease: "sine.inOut" }, I + 2.3)
    .call(() => c.score?.spark(), undefined, I + 2.3)
    .fromTo(q(".ev-l2"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.7, ease: "power2.out" }, I + 1.9)
    .to(q(".ev-l2"), { opacity: 0, duration: 0.4 }, I + 5.2);

  /* 4. and every photo of them on the way */
  const P = I + 5.6;
  tl.call(
    () => {
      plan();
      f.leave();
      f.settle();
      f.set(1, "home", { tint: "white", screen: true, z: 4 });
      c.score?.rush(1.7, false);
    },
    undefined,
    P
  )
    .fromTo(s, { morph: 0 }, { morph: 1, duration: 1.9, ease: "sine.inOut", immediateRender: false }, P + 0.02)
    .to(cam, { yaw: 0, pitch: 0.05, duration: 1.8 }, P)
    .to(s, { sun: 0.6, duration: 1.6 }, P)
    .fromTo(q(".ev-tile"), { opacity: 0, scale: 0.55 }, { opacity: 1, scale: 1, duration: 0.55, ease: "back.out(1.7)", stagger: 0.05 }, P + 1.5)
    .to(s, { ink: 0, duration: 1.1 }, P + 2.4)
    .call(c.land, undefined, P + 3.7);
  return tl;
}
