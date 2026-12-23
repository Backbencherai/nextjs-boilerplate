"use client";

import { useEffect, useRef, useState } from "react";
import { calm, curtain, gsap } from "../lib/gsap";
import { buzz } from "../lib/haptic";
import { createScore, type Score } from "../lib/score";
import { getFlower, TOTAL, type Flower } from "../lib/flower";
import { Heaven } from "../lib/heaven";
import { loadImage } from "../lib/asset";
import { LANGUAGES } from "../data/languages";
import { cropFor, full, us, opening as T } from "../content";
import { useOS } from "./store";
import { G } from "./icons";
import { play } from "./music";
import Seed from "./Seed";
import { descend, gather } from "./heavens";
import { PALETTE, between, filmPose, photoPage, restPose, tally } from "./stage";

/* ──────────────────────────────────────────────────────────────
   The opening. The gods are written with "I love you"; their tears
   become one and fall to the Earth: the seed. She taps it; "I love you" gets written 22,000
   times in 117 languages; the words grow into a flower, the flower
   opens, the camera falls in until you can read it, the words turn
   into the two of them, and then the phone builds itself.
   ────────────────────────────────────────────────────────────── */

type Stage = "wait" | "heaven" | "seed" | "fall" | "film" | "quick";

/** everyone sees the whole film, every time the site opens. Only the tests go straight to the phone. */
const straight = () => {
  try {
    return sessionStorage.getItem("dos-open") === "short";
  } catch {
    return false;
  }
};

const fmt = (n: number) => n.toLocaleString("en-US");

export default function Opening({ ready }: { ready: "no" | "yes" | "still" }) {
  const os = useOS();
  const osRef = useRef(os);
  osRef.current = os;
  const root = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage>("wait");
  const [muted, setMuted] = useState(false);
  const [silent, setSilent] = useState(false);
  // whoever opens the site gets to see all of it
  useState(() => curtain(true));
  const heaven = useRef<Heaven | null>(null);
  const act = useRef<gsap.core.Timeline | null>(null);
  const [going, setGoing] = useState(false);
  const [loud, setLoud] = useState(false);
  const seated = useRef(false);
  const asked = useRef(false);
  const score = useRef<Score>(null);
  const mutedRef = useRef(false);
  const film = useRef<gsap.core.Timeline | null>(null);
  const [tries, setTries] = useState(0);
  const done = useRef(false);
  const num = useRef<HTMLSpanElement>(null);
  const lan = useRef<HTMLSpanElement>(null);
  const nowL = useRef<HTMLElement>(null);
  const nowT = useRef<HTMLSpanElement>(null);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    score.current?.end(1.4);
    osRef.current.setStage("lock");
  };

  // decide which opening this is once the flower is ready
  useEffect(() => {
    if (ready === "no" || stage !== "wait") return;
    setStage(straight() ? "quick" : ready === "still" ? "seed" : "heaven");
  }, [ready, stage]);

  /** from the gods to the seed */
  const landed = () => {
    setStage((x) => (x === "heaven" ? "seed" : x));
  };
  const fall = () => {
    const h = heaven.current;
    const f = getFlower();
    if (!h || !f || !seated.current || act.current) return;
    setGoing(true);
    act.current = descend(h, f, { score: () => score.current as Score, say: (i) => root.current?.querySelectorAll<HTMLElement>(".hv-line")[i] ?? null, done: landed });
    if (process.env.NODE_ENV !== "production") (window as unknown as { __act?: unknown }).__act = act.current;
  };
  useEffect(() => {
    if (stage !== "heaven") return;
    const f = getFlower();
    if (!f) return landed();
    const h = new Heaven(f);
    heaven.current = h;
    if (process.env.NODE_ENV !== "production") (window as unknown as { __heaven?: unknown }).__heaven = h;
    f.scenes.push(h);
    f.start();
    let up: gsap.core.Timeline | null = null;
    let t = 0;
    let dead = false;
    const step = (_: number, ms: number) => h.step(Math.min(ms, 60) / 1000, 0, 0);
    gsap.ticker.add(step);
    // the photo that is in their eyes
    void loadImage(full("014"))
      .then((img) => h.more({ img, crop: [0, 0.115, 1, 0.563] }))
      .catch(() => h.more(null));
    // too slow a connection: the seed is always there
    const late = window.setTimeout(() => !seated.current && !up && landed(), 15000);
    void h
      .load()
      .catch(() => false)
      .then((ok) => {
        if (dead) return;
        if (!ok) return landed();
        up = gather(h, () => {
          seated.current = true;
          if (asked.current) fall();
          else if (!calm()) t = window.setTimeout(fall, 2600);
        });
      });
    const hid = () => {
      const x = act.current ?? up;
      if (document.hidden) x?.pause();
      else x?.play();
    };
    document.addEventListener("visibilitychange", hid);
    return () => {
      dead = true;
      clearTimeout(t);
      clearTimeout(late);
      document.removeEventListener("visibilitychange", hid);
      up?.kill();
      gsap.ticker.remove(step);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);
  // the sky goes when the flower comes
  const leaveSky = () => {
    act.current?.kill();
    act.current = null;
    heaven.current?.end();
    heaven.current = null;
  };
  useEffect(() => leaveSky, []);
  const bless = () => {
    if (!score.current) {
      score.current = createScore();
      score.current?.resume();
      score.current?.temple(1);
      score.current?.drone(16);
      window.setTimeout(() => score.current?.conch(3.2, 0.8), 900);
      setSilent(false);
      setLoud(true);
    }
    buzz(12);
    asked.current = true;
    fall();
  };

  // she doesn't have to tap: after a while it starts by itself, quietly
  useEffect(() => {
    if (stage !== "seed" || calm()) return;
    const t = window.setTimeout(() => begin(!!score.current), 9000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  const begin = (sound: boolean) => {
    if (stage !== "seed") return;
    if (sound) {
      score.current ??= createScore();
      score.current?.calm();
      score.current?.resume();
      score.current?.spark(3);
      // the moment it lands
      window.setTimeout(() => score.current?.beat(1.25), 740);
    } else setSilent(true);
    buzz(12);
    setStage("fall");
  };
  useEffect(() => {
    if (stage !== "quick") return;
    const f = getFlower();
    if (f) {
      const p = restPose(osRef.current.mode, f.w, f.h);
      f.set(0, "flower");
      Object.assign(f.cam, p.cam);
      Object.assign(f.s, PALETTE, p.s, { build: 1.1 });
    }
    finish();
  }, [stage]);

  useEffect(() => {
    if (stage !== "film") return;
    leaveSky();
    const el = root.current;
    const f = getFlower();
    if (!f || !el) {
      // the phone took the drawing away for a moment: give it time to come back
      if (tries < 12) {
        const t = window.setTimeout(() => setTries((n) => n + 1), 250);
        return () => clearTimeout(t);
      }
      return finish();
    }
    f.start();
    const tl = shoot(f, el, {
      score: score.current,
      num: num.current!,
      lan: lan.current!,
      nowL: nowL.current!,
      nowT: nowT.current!,
      mode: osRef.current.mode,
      song: () => score.current && !mutedRef.current && play(),
      done: finish,
    });
    film.current = tl;
    if (process.env.NODE_ENV !== "production") (window as unknown as { __film?: unknown }).__film = tl;
    const hid = () => (document.hidden ? tl.pause() : tl.play());
    document.addEventListener("visibilitychange", hid);
    return () => {
      document.removeEventListener("visibilitychange", hid);
      tl.kill();
      f.hot = -1;
      f.leave();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, tries]);

  // leaving early puts the flower straight where the lock screen wants it
  const skip = () => {
    // from the gods to the seed, from the film to the phone
    if (stage === "heaven") {
      score.current?.calm();
      return landed();
    }
    const f = getFlower();
    film.current?.kill();
    score.current?.calm();
    if (f) {
      f.hot = -1;
      const p = restPose(os.mode, f.w, f.h);
      const bare = f.s.build < 0.95;
      if (f.now !== "flower" || f.s.morph > 0) {
        f.set(0, "flower");
        f.s.morph = 0;
      }
      gsap.to(f.s, { ...PALETTE, ...p.s, ink: 1, beat: 0, lookX: 0, lookY: 0, build: 1.1, duration: bare ? 1.5 : 0.9, ease: "power2.inOut", overwrite: true });
      gsap.to(f.cam, { ...p.cam, duration: 1.2, ease: "power3.inOut", overwrite: true });
    }
    gsap.to(root.current, { opacity: 0, duration: 0.35, onComplete: finish });
  };

  const mute = () => {
    const on = !muted;
    // it started by itself, so this is the first tap we are allowed to make a sound with
    if (!score.current) {
      score.current = createScore();
      score.current?.resume();
      score.current?.heart(() => {});
      setSilent(false);
      return;
    }
    mutedRef.current = on;
    setMuted(on);
    score.current.mute(on);
  };

  return (
    <div className={`opening st-${stage}`} ref={root} role="status" aria-label={T.aria}>
      {stage === "heaven" && (
        <div className="op-heaven">
          <button className="hv-all" onClick={bless} aria-label={T.bless} />
          <div className="op-bar">
            <button className="op-ic" onClick={() => (score.current ? mute() : bless())} aria-label={muted || !loud ? "Turn the sound on" : "Mute"}>
              <G n={muted || !loud ? "mute" : "speaker"} />
            </button>
            <button className="op-ic op-skip" onClick={skip}>
              <span>Skip</span>
              <G n="next" />
            </button>
          </div>
          {!going && !loud && (
            <p className="hv-tap" aria-hidden>
              {T.bless}
            </p>
          )}
          {T.heaven.map((x) => (
            <p key={x} className="hv-line hand">
              {x}
            </p>
          ))}
        </div>
      )}
      {(stage === "seed" || stage === "fall") && <Seed go={stage === "fall"} onPlant={() => begin(true)} onDown={() => setStage("film")} />}

      <div className="op-film" hidden={stage !== "film"}>
        <div className="op-bar">
          <button className="op-ic" onClick={mute} aria-label={muted || silent ? "Turn the sound on" : "Mute"} aria-pressed={muted || silent}>
            <G n={muted || silent ? "mute" : "speaker"} />
            {silent && <span>tap for sound</span>}
          </button>
          <button className="op-ic op-skip" onClick={skip}>
            <span>Skip</span>
            <G n="next" />
          </button>
        </div>

        <div className="op-type" aria-hidden>
          <p className="op-first">
            {Array.from(T.first).map((c, i) => (
              <span key={i}>{c === " " ? "\u00a0" : c}</span>
            ))}
            <i className="op-caret" />
          </p>
          <p className="op-second">{T.second}</p>
        </div>

        <div className="op-count" aria-hidden>
          <span className="op-num" ref={num}>
            0
          </span>
          <span className="op-lab">{T.times}</span>
          <span className="op-langs">
            in <b ref={lan}>0</b> languages
          </span>
        </div>

        <div className="op-now" aria-hidden>
          <small ref={nowL} />
          <span ref={nowT} />
        </div>

        <p className="op-line op-l1">{T.bloom}</p>
        <p className="op-line op-l2">{T.dive}</p>
        <p className="op-line op-l3 hand">{T.photo}</p>
      </div>
      <span className="sr-only">{`${T.first}, ${fmt(TOTAL)} times, in ${us.languages} languages.`}</span>
    </div>
  );
}

type Ctx = {
  score: Score;
  num: HTMLElement;
  lan: HTMLElement;
  nowL: HTMLElement;
  nowT: HTMLElement;
  mode: "phone" | "desktop";
  song: () => void;
  done: () => void;
};

/* one timeline, every shot */
function shoot(f: Flower, el: HTMLElement, c: Ctx) {
  const q = gsap.utils.selector(el);
  const s = f.s;
  const cam = f.cam;
  const wide = f.w / f.h > 1;
  const rest = restPose(c.mode, f.w, f.h);
  const count = tally(f);

  // the words fly around the counter and the name of the language, never through them
  const top = q(".op-num, .op-lab, .op-langs");
  const bar = q(".op-bar");
  const say = [c.nowL, c.nowT];
  let widest = 0;
  const room = () => {
    const w = Math.max(...say.map((x) => x.offsetWidth));
    if (w <= widest) return;
    widest = w;
    f.leave(top, say, bar);
  };
  c.num.textContent = fmt(TOTAL);
  c.lan.textContent = String(us.languages);
  c.nowL.textContent = LANGUAGES[0].lang;
  f.leave(top, bar);
  // and the flower stands between the two
  const screen = f.canvas.getBoundingClientRect();
  const at = (y: number) => (y - screen.top) / (screen.height || 1);
  const pose = wide ? filmPose(f.w, f.h) : between(filmPose(f.w, f.h), at(top[2].getBoundingClientRect().bottom) + 0.035, at(c.nowL.getBoundingClientRect().top) - 0.02);
  c.num.textContent = c.lan.textContent = "0";
  c.nowL.textContent = "";

  f.hot = -1;
  f.set(0, "flower");
  Object.assign(s, PALETTE, pose.s, { build: 0, open: 0, grow: 0.62, tilt: 0.34, warm: 0, sun: 0, air: 0, page: 0, ink: 1, focus: 0, morph: 0 });
  Object.assign(cam, pose.cam, { yaw: -0.9, pitch: 0.02, dist: (pose.cam.dist ?? 12) * 0.58, y: -3.1 });

  // their photo, ready long before it is needed: the tall one on a phone, the wide one on a computer
  const pic = wide ? { id: "038", ratio: 1.4 } : { id: "014", ratio: 0.74 };
  const pg = photoPage(f, pic.id, pic.ratio, f.w, f.h);
  const got = f.setPhoto(full(pic.id), `/photos/depth/${pic.id}.jpg`, [pg.w, pg.h], cropFor(pic.id, pic.ratio)).then(
    () => true,
    () => false
  );
  // the line under the photo sits right under it, whatever the screen
  gsap.set(q(".op-l3"), { top: `calc(${(pg.bottom * 100).toFixed(2)}% + 26px)`, bottom: "auto" });
  let photo = false;
  void got.then((ok) => (photo = ok));

  let langs = 0;
  let shown = -1;
  const beat = () => gsap.fromTo(s, { beat: 1 }, { beat: 0, duration: 0.55, ease: "power2.out", overwrite: "auto" });
  const tick = () => {
    const w = count.words(s.build);
    if (w !== shown) {
      shown = w;
      c.num.textContent = fmt(w);
    }
    const k = count.languages(s.build);
    if (k > langs) {
      const l = LANGUAGES[count.langs[k - 1].p];
      c.score?.word(k, us.languages);
      c.nowL.textContent = l.lang;
      c.nowT.textContent = l.text;
      c.lan.textContent = String(k);
      langs = k;
      room();
    }
  };

  const tl = gsap.timeline({ defaults: { ease: "power2.inOut" } });
  gsap.set(q(".op-count, .op-now, .op-line, .op-second"), { opacity: 0 });
  gsap.set(q(".op-first span"), { opacity: 0 });

  /* 1. it is written once */
  tl.call(() => c.score?.heart(beat), undefined, 0.1)
    .fromTo(q(".op-bar"), { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0.2)
    .to(q(".op-first span"), { opacity: 1, duration: 0.01, stagger: 0.12, ease: "none" }, 0.5)
    .fromTo(q(".op-second"), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.7, ease: "power2.out" }, 2.1)
    .to(q(".op-first .op-caret"), { opacity: 0, duration: 0.2 }, 2.1)
    .to(q(".op-type"), { opacity: 0, y: 26, scale: 0.96, duration: 0.6, ease: "power2.in" }, 3.9);

  /* 2. then again, and again: the stem, the leaves, the bud */
  const W = 4.0;
  const D = 10.2;
  tl.fromTo(q(".op-count"), { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" }, W + 0.35)
    .to(q(".op-now"), { opacity: 1, duration: 0.6 }, W + 0.8)
    .to(s, { build: 1.06, duration: D, ease: "sine.inOut", onUpdate: tick }, W)
    .to(s, { warm: 0.55, sun: 0.7, duration: D * 0.8 }, W + 0.6)
    .to(s, { air: 0.8, duration: 3 }, W + D * 0.6)
    .to(s, { grow: 0.86, duration: D * 0.55, ease: "power1.inOut" }, W + D * 0.4)
    // on a phone the counter is above the flower, so the camera is back in time for the bud to stay under it
    .to(cam, { dist: pose.cam.dist, y: pose.cam.y, pitch: 0.1, duration: D * (wide ? 0.62 : 0.46), ease: "sine.inOut" }, W + 0.2)
    .to(cam, { yaw: 0.35, duration: D + 1.2, ease: "sine.inOut" }, W)
    .call(() => c.score?.swell(4.4), undefined, W + D - 4)
    .to(q(".op-now"), { opacity: 0, duration: 0.4 }, W + D - 0.7);

  /* 3. and it blooms */
  const B = W + D - 0.35;
  tl.to(q(".op-num"), { scale: 1.06, duration: 0.16, yoyo: true, repeat: 1, ease: "power1.out" }, B)
    .call(
      () => {
        c.score?.bloom();
        buzz([14, 60, 22]);
      },
      undefined,
      B + 0.25
    )
    .to(s, { open: 1, duration: 3.1, ease: "power2.inOut" }, B)
    .to(s, { grow: 1, tilt: 0.62, duration: 3.1, ease: "power2.inOut" }, B)
    .to(s, { warm: 1, sun: 1.25, halo: 0.75, duration: 1.7 }, B)
    .to(s, { sun: 1, halo: PALETTE.halo, duration: 1.7 }, B + 1.9)
    .to(cam, { dist: (pose.cam.dist ?? 12) * 0.68, y: -0.5, pitch: 0.3, yaw: 0.12, duration: 3.4, ease: "power2.inOut" }, B + 0.1)
    .to(q(".op-count"), { opacity: 0, y: -8, duration: 0.5 }, B + 1.05)
    .call(() => f.leave(q(".op-l1"), bar), undefined, B + 1.6)
    .fromTo(q(".op-l1"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" }, B + 1.9)
    .to(q(".op-l1"), { opacity: 0, duration: 0.5 }, B + 3.7)
    .call(() => f.leave(), undefined, B + 3.8);

  /* 4. fall into it until it can be read */
  const V = B + 3.5;
  let hero = -1;
  tl.call(
    () => {
      const fill = wide ? 0.34 : 0.62;
      hero = f.find(LANGUAGES.findIndex((l) => l.lang === T.hero), fill);
      if (hero < 0) hero = f.find(0, fill);
      f.aim(hero, fill);
      c.score?.rush(2.6);
    },
    undefined,
    V
  )
    .to(s, { focus: 1, duration: 3.2, ease: "power3.inOut" }, V + 0.02)
    .to(s, { split: 0.1, duration: 1.4, ease: "power2.in" }, V + 0.2)
    .to(s, { split: 0, duration: 1.2, ease: "power2.out" }, V + 1.7)
    .call(() => void (f.hot = hero), undefined, V + 2.7)
    .call(() => c.score?.spark(), undefined, V + 2.8)
    .fromTo(q(".op-l2"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.7, ease: "power2.out" }, V + 2.5)
    .to(q(".op-l2"), { opacity: 0, duration: 0.4 }, V + 5.0);

  /* 5. every word lets go, and together they are the two of them */
  const P = V + 5.0;
  tl.call(
    () => {
      f.hot = -1;
      if (!photo) return;
      f.set(1, pg.name, { tint: "photo", y: pg.y });
      c.score?.rush(1.8, false);
    },
    undefined,
    P
  )
    .to(s, { morph: 1, duration: 3.0, ease: "sine.inOut" }, P + 0.02)
    .to(s, { focus: 0, duration: 1.9, ease: "power2.inOut" }, P)
    .set(cam, { yaw: 0.25, pitch: 0.05 }, P)
    .to(cam, { yaw: 0, pitch: 0, dist: pg.dist, x: 0, y: 0, duration: 2.4, ease: "power2.out" }, P)
    .to(s, { air: 0, sun: 0.7, duration: 1.4 }, P)
    .to(s, { page: 0.35, duration: 1.0, ease: "power1.in" }, P + 1.7)
    .call(() => c.score?.bloom(), undefined, P + 2.5)
    .to(s, { page: 1, duration: 1.3 }, P + 3.0)
    .to(s, { ink: 0, duration: 1.3 }, P + 3.1)
    .call(c.song, undefined, P + 3.0)
    .fromTo(q(".op-l3"), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" }, P + 3.3)
    .to(s, { lookX: 0.022, lookY: 0.008, duration: 1.5, ease: "sine.inOut" }, P + 2.6)
    .to(s, { lookX: -0.022, lookY: -0.006, duration: 2.2, ease: "sine.inOut" }, P + 4.1)
    .to(cam, { yaw: -0.07, duration: 1.6, ease: "sine.inOut" }, P + 2.7)
    .to(cam, { yaw: 0.07, duration: 2.2, ease: "sine.inOut" }, P + 4.2);

  /* 6. then the words go home, and the phone builds itself around them */
  const E = P + 6.6;
  tl.to(q(".op-l3"), { opacity: 0, duration: 0.4 }, E - 0.3)
    .to(s, { ink: 1, duration: 0.4 }, E - 0.2)
    .to(s, { page: 0, duration: 0.6 }, E)
    .call(
      () => {
        if (f.s.morph < 0.5 || !photo) return;
        f.settle();
        f.set(1, "flower");
        c.score?.rush(2.2);
      },
      undefined,
      E + 0.1
    )
    .fromTo(s, { morph: 0 }, { morph: 1, duration: 2.6, ease: "sine.inOut", immediateRender: false }, E + 0.12)
    .to(cam, { ...rest.cam, duration: 2.6, ease: "power2.inOut" }, E + 0.1)
    .to(s, { shiftX: rest.s.shiftX, shiftY: rest.s.shiftY, air: PALETTE.air, sun: 1, lookX: 0, lookY: 0, duration: 2.4 }, E + 0.1)
    .set(s, { foot: rest.s.foot }, E + 0.12)
    .to(q(".op-bar"), { opacity: 0, duration: 0.4 }, E + 1.2)
    .call(
      () => {
        f.set(0, "flower");
        s.morph = 0;
      },
      undefined,
      E + 2.8
    )
    .call(c.done, undefined, E + 2.1);

  return tl;
}
