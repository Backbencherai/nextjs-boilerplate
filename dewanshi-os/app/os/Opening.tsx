"use client";

import { useEffect, useRef, useState } from "react";
import { calm, canTilt, curtain, gsap, setCalm } from "../lib/gsap";
import { buzz } from "../lib/haptic";
import { createScore, type Score } from "../lib/score";
import { getFlower, TOTAL, type Flower } from "../lib/flower";
import { Heaven } from "../lib/heaven";
import { Ground } from "../lib/heaven/ground";
import { loadImage } from "../lib/asset";
import { LANGUAGES } from "../data/languages";
import { cropFor, full, us, opening as T } from "../content";
import { useOS } from "./store";
import { G } from "./icons";
import { play } from "./music";
import { dawn, gateOnPage, wordsOnPage } from "./dawn";
import Seed from "./Seed";
import { descend, plant, skipTo } from "./heavens";
import { PALETTE, between, filmPose, photoPage, restPose, tally } from "./stage";

/* ──────────────────────────────────────────────────────────────
   The opening, in one take. A golden gate opens, and 22,000 "I
   love you"s become the gods; their tears become one and fall
   through the universe into a garden: the seed. She touches it, the
   same words grow out of the ground, the flower opens, the camera
   falls in until you can read it, the words turn into the two of
   them, and then the phone builds itself.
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
const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

export default function Opening({ ready }: { ready: "no" | "yes" | "still" }) {
  const os = useOS();
  const osRef = useRef(os);
  osRef.current = os;
  const root = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage>("wait");
  const [muted, setMuted] = useState(false);
  /** there is sound (she has touched the screen) */
  const [loud, setLoud] = useState(false);
  /** everything is ready: only a tap is missing, or a moment */
  const [set, setSet] = useState(false);
  const [going, setGoing] = useState(false);
  // whoever opens the site gets to see all of it
  useState(() => curtain(true));
  const heaven = useRef<Heaven | null>(null);
  const ground = useRef<Ground | null>(null);
  const act = useRef<gsap.core.Timeline | null>(null);
  const score = useRef<Score>(null);
  const mutedRef = useRef(false);
  const film = useRef<gsap.core.Timeline | null>(null);
  /** how sharp this phone can draw the flower */
  const sharp = useRef(1);
  const [tries, setTries] = useState(0);
  const done = useRef(false);
  /** her finger, or the way she holds her phone: the gate and the heavens turn a little with it */
  const hold = useRef({ x: 0, y: 0 });
  const num = useRef<HTMLSpanElement>(null);
  const lan = useRef<HTMLSpanElement>(null);
  const nowL = useRef<HTMLElement>(null);
  const nowT = useRef<HTMLSpanElement>(null);

  // the first light stays until something else is there
  useEffect(() => {
    dawn("on");
    // a phone that needs a moment plays on from where it was, it doesn't jump
    gsap.ticker.lagSmoothing(260, 40);
    return () => {
      dawn("off");
      gsap.ticker.lagSmoothing(500, 33);
    };
  }, []);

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

  useEffect(() => {
    if (stage === "seed" && !heaven.current) dawn("off");
  }, [stage]);

  /** she tapped while it was still being made ready: it opens as soon as it can */
  const early = useRef(false);
  const woken = useRef(false);
  /** sound needs a tap: the first one, wherever it is */
  const unlock = () => {
    if (score.current) return;
    score.current = createScore();
    score.current?.resume();
    setLoud(true);
  };
  const wake = () => {
    if (woken.current) return;
    woken.current = true;
    unlock();
    score.current?.temple(1);
    score.current?.drone(30);
    window.setTimeout(() => score.current?.conch(3.2, 0.8), 3300);
  };

  /** it hangs above the garden now */
  const landed = () => setStage((x) => (x === "heaven" ? "seed" : x));

  /* everything is fetched, put on the graphics card and tried once while the first light beats */
  useEffect(() => {
    if (stage !== "heaven") return;
    const f = getFlower();
    if (!f) return landed();
    const h = new Heaven(f);
    const g = new Ground(f);
    h.ground = g;
    heaven.current = h;
    ground.current = g;
    if (process.env.NODE_ENV !== "production") (window as unknown as { __heaven?: unknown }).__heaven = h;
    let dead = false;
    let size = "";
    const step = (_: number, ms: number) => {
      h.step(Math.min(ms, 60) / 1000, hold.current.x, hold.current.y);
      // she may turn her phone in front of the gate
      if (h.s.gate > 0 && size !== `${f.w} ${f.h}`) {
        size = `${f.w} ${f.h}`;
        h.gate.stand(gateOnPage(), f.canvas, wordsOnPage());
      }
    };
    void (async () => {
      // the flower stands where the film will find it, so the garden knows where it has to be
      await document.fonts?.ready.catch(() => {});
      sharp.current = rehearse(f, root.current!, osRef.current.mode);
      await sleep(0);
      if (dead) return;
      f.scenes.push(h);
      f.start();
      gsap.ticker.add(step);
      const [ok] = await Promise.all([
        Promise.race([h.load().catch(() => false), sleep(26000).then(() => false)]),
        // the photo that is in their eyes; without it, or without the rest of the sky, it still works
        Promise.race([
          loadImage(full("014"))
            .then((img) => h.more({ img, crop: [0, 0.115, 1, 0.563] }))
            .catch(() => h.more(null)),
          sleep(20000),
        ]),
      ]);
      if (dead) return;
      if (!ok) {
        leaveSky();
        return landed();
      }
      const ms = await h.prime();
      if (dead) return;
      if (process.env.NODE_ENV !== "production") console.info("one picture takes", ms, "ms, drawn at", f.pixels);
      // the drawing takes the gate over from the page, and the night around it wakes up
      h.gate.stand(gateOnPage(), f.canvas, wordsOnPage());
      Object.assign(h.s, { gate: 1, rise: 0, heaven: 1 });
      f.draw();
      dawn("live");
      gsap.to(h.s, { world: 1, live: 1, duration: 2.6, ease: "sine.inOut" });
      setSet(true);
    })();
    return () => {
      dead = true;
      gsap.ticker.remove(step);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage === "heaven" || stage === "seed" || stage === "fall"]);

  const start = () => {
    const h = heaven.current;
    const f = getFlower();
    if (!h || !f || act.current || !set) return;
    setGoing(true);
    dawn("go");
    // its place on the page is needed until we are through
    window.setTimeout(() => dawn("off"), 4600);
    act.current = descend(h, f, { score: () => score.current, say: (i) => root.current?.querySelectorAll<HTMLElement>(".hv-line")[i] ?? null, done: landed });
    if (process.env.NODE_ENV !== "production") (window as unknown as { __act?: unknown }).__act = act.current;
  };
  // she doesn't have to tap: after a moment it starts by itself, quietly
  useEffect(() => {
    if (!set || going) return;
    if (early.current) return tapped();
    if (calm()) return;
    const t = window.setTimeout(start, 7500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set, going]);
  const tapped = (less = false) => {
    if (!set && !going) {
      // a bell answers right away
      if (!early.current) unlock();
      score.current?.temple(0.6);
      buzz(8);
      early.current = true;
      return;
    }
    // "Tap to open" is the whole film, and the whole site
    if (!going && calm() && !less) setCalm(false);
    wake();
    buzz(12);
    start();
  };
  useEffect(() => {
    const hid = () => {
      if (document.hidden) act.current?.pause();
      else act.current?.play();
    };
    document.addEventListener("visibilitychange", hid);
    return () => document.removeEventListener("visibilitychange", hid);
  }, []);

  useEffect(() => {
    if (stage !== "heaven") return;
    const by = (e: PointerEvent) => (hold.current = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 });
    // compared to how she held it at first
    let first: [number, number] | null = null;
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      first ??= [e.gamma, e.beta];
      const to = (v: number) => Math.max(-1, Math.min(1, v / 24));
      hold.current = { x: to(e.gamma - first[0]), y: to(e.beta - first[1]) };
    };
    if (!calm()) {
      window.addEventListener("pointermove", by);
      if (canTilt()) window.addEventListener("deviceorientation", tilt);
    }
    return () => {
      window.removeEventListener("pointermove", by);
      window.removeEventListener("deviceorientation", tilt);
    };
  }, [stage]);

  // the sky goes when the flower comes; the garden stays a little longer
  const leaveSky = () => {
    act.current?.kill();
    act.current = null;
    heaven.current?.end();
    heaven.current = null;
  };
  useEffect(
    () => () => {
      leaveSky();
      ground.current?.end();
      ground.current = null;
    },
    []
  );

  // the seed doesn't wait for ever either
  useEffect(() => {
    if (stage !== "seed" || calm()) return;
    const t = window.setTimeout(() => begin(!!score.current), 7000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  /** without 3D the picture of the flower comes out of the dark, and the phone is there */
  const grown = () => {
    if (ready !== "still") return setStage("film");
    gsap.to(root.current, { opacity: 0, duration: 1, ease: "sine.inOut", onComplete: finish });
  };

  // Enter and Space work on both first pages
  useEffect(() => {
    if (stage === "seed" || (stage === "heaven" && set && !going)) root.current?.querySelector<HTMLElement>(".op-plot, .hv-all")?.focus({ preventScroll: true });
  }, [stage, set, going]);

  const begin = (sound: boolean) => {
    if (stage !== "seed") return;
    if (sound) {
      if (!score.current) {
        score.current = createScore();
        setLoud(true);
      }
      score.current?.calm();
      score.current?.resume();
      score.current?.spark(3);
    }
    buzz(12);
    setStage("fall");
    const h = heaven.current;
    if (!h) {
      // the drawn seed does it by itself (Seed.tsx)
      window.setTimeout(() => score.current?.beat(1.25), 740);
      return;
    }
    act.current?.kill();
    gsap.to(root.current!.querySelectorAll(".op-for, .op-tap"), { opacity: 0, duration: 0.3, overwrite: true });
    act.current = plant(h, {
      touch: () => {
        score.current?.beat(1.25);
        score.current?.drip(1);
        buzz([18, 50, 10]);
      },
      done: () => setStage("film"),
    });
    if (process.env.NODE_ENV !== "production") (window as unknown as { __act?: unknown }).__act = act.current;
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
    dawn("off");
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
    const g = ground.current;
    if (g && !f.scenes.includes(g)) f.scenes.push(g);
    f.quality(sharp.current);
    f.steady = true;
    f.start();
    const tl = shoot(f, el, {
      score: score.current,
      num: num.current!,
      lan: lan.current!,
      nowL: nowL.current!,
      nowT: nowT.current!,
      mode: () => osRef.current.mode,
      ground: g,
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
      f.steady = false;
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
      const h = heaven.current;
      act.current?.kill();
      if (!h) return landed();
      setGoing(true);
      dawn("off");
      gsap.set(root.current!.querySelectorAll(".hv-line"), { opacity: 0 });
      act.current = skipTo(h, landed);
      return;
    }
    const f = getFlower();
    film.current?.kill();
    score.current?.calm();
    if (f) {
      ground.current?.end();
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
    // it started by itself, so this is the first tap we are allowed to make a sound with
    if (!score.current) {
      if (stage === "heaven") return wake();
      score.current = createScore();
      score.current?.resume();
      score.current?.heart(() => {});
      setLoud(true);
      return;
    }
    const on = !muted;
    mutedRef.current = on;
    setMuted(on);
    score.current.mute(on);
  };

  const quiet = muted || !loud;
  const bar = (
    <div className="op-bar">
      <button className="op-ic" onClick={mute} aria-label={quiet ? "Turn the sound on" : "Mute"} aria-pressed={quiet}>
        <G n={quiet ? "mute" : "speaker"} />
        {!loud && <span>tap for sound</span>}
      </button>
      <button className="op-ic op-skip" onClick={skip}>
        <span>Skip</span>
        <G n="next" />
      </button>
    </div>
  );
  const drawn = !heaven.current;

  return (
    <div className={`opening st-${stage}`} ref={root} role="status" aria-label={T.aria}>
      {stage === "heaven" && (
        <div className={`op-heaven ${going ? "on" : ""}`}>
          <button className="hv-all" onClick={() => tapped()} aria-label={T.begin} />
          {going && bar}
          {set && !going && (
            <div className="op-tap hv-begin">
              <b>{T.begin}</b>
              {calm() && (
                <button className="hv-less" onClick={() => tapped(true)}>
                  with less movement
                </button>
              )}
            </div>
          )}
          {T.heaven.map((x) => (
            <p key={x} className="hv-line hand">
              {x}
            </p>
          ))}
        </div>
      )}
      {(stage === "seed" || stage === "fall") &&
        (drawn ? (
          <Seed go={stage === "fall"} onPlant={() => begin(true)} onDown={grown} />
        ) : (
          <button className="op-seed op-plot" onClick={() => begin(true)} disabled={stage === "fall"}>
            <span className="op-for hand">{T.mine}</span>
            <span className="op-tap">
              <b>{T.tap}</b>
            </span>
          </button>
        ))}

      <div className={`op-film ${stage === "film" ? "" : "off"} ${set ? "garden" : ""}`}>
        {bar}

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

/** Where the flower stands in the film: between the counter and the name of the language. */
function standing(f: Flower, el: HTMLElement, mode: "phone" | "desktop") {
  const wide = f.w / f.h > 1;
  if (wide) return filmPose(f.w, f.h);
  const [num, langs, now] = [".op-num", ".op-langs", ".op-now small"].map((x) => el.querySelector<HTMLElement>(x)!);
  // measured with the largest number it will ever show
  const was = [num.textContent, now.textContent];
  num.textContent = fmt(TOTAL);
  now.textContent = LANGUAGES[0].lang;
  const screen = f.canvas.getBoundingClientRect();
  const at = (y: number) => (y - screen.top) / (screen.height || 1);
  const pose = between(filmPose(f.w, f.h), at(langs.getBoundingClientRect().bottom) + 0.035, at(now.getBoundingClientRect().top) - 0.02);
  [num.textContent, now.textContent] = was;
  void mode;
  return pose;
}
/** the first picture of the film: close to the ground, where the stem will come out */
const firstShot = (pose: ReturnType<typeof filmPose>) => ({ ...pose.cam, yaw: -0.9, pitch: 0.02, dist: (pose.cam.dist ?? 12) * 0.58, y: -3.1 });

/** Draw the open flower once, out of sight: how sharp can this phone draw it and still keep up? Then stand where the film begins. */
function rehearse(f: Flower, el: HTMLElement, mode: "phone" | "desktop") {
  const pose = standing(f, el, mode);
  f.set(0, "flower");
  f.quality(1);
  Object.assign(f.s, PALETTE, pose.s, { build: 1.06, open: 1, grow: 1, morph: 0, focus: 0, page: 0, ink: 1 });
  Object.assign(f.cam, pose.cam, { dist: (pose.cam.dist ?? 12) * 0.68, y: -0.5, pitch: 0.3, yaw: 0.12 });
  // a phone's graphics chip needs a moment to wake up: its best time is the true one
  let ms = f.cost();
  for (let i = 0; i < 4 && ms > 9 && ms < 90; i++) ms = Math.min(ms, f.cost());
  Object.assign(f.s, { build: 0, open: 0, warm: 0, sun: 0, air: 0 });
  Object.assign(f.cam, firstShot(pose));
  return ms > 14 ? Math.max(0.5, Math.sqrt(14 / ms)) : 1;
}

type Ctx = {
  score: Score;
  num: HTMLElement;
  lan: HTMLElement;
  nowL: HTMLElement;
  nowT: HTMLElement;
  /** asked again whenever it matters: she may turn the phone while it plays */
  mode: () => "phone" | "desktop";
  ground: Ground | null;
  song: () => void;
  done: () => void;
};

/* one timeline, every shot */
function shoot(f: Flower, el: HTMLElement, c: Ctx) {
  const q = gsap.utils.selector(el);
  const s = f.s;
  const cam = f.cam;
  const wide = f.w / f.h > 1;
  // where the flower ends up, looked up the moment it goes there
  const rest = () => restPose(c.mode(), f.w, f.h);
  const rc = (k: keyof Flower["cam"]) => () => rest().cam[k] ?? 0;
  const rs = (k: "shiftX" | "shiftY" | "foot") => () => rest().s[k] ?? 0;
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
  c.num.textContent = c.lan.textContent = "0";
  c.nowL.textContent = "";
  // and the flower stands between the two
  const pose = standing(f, el, c.mode());

  f.hot = -1;
  f.set(0, "flower");
  Object.assign(s, PALETTE, pose.s, { build: 0, open: 0, grow: 0.62, tilt: 0.34, warm: 0, sun: 0, air: 0, page: 0, ink: 1, focus: 0, morph: 0 });
  Object.assign(cam, firstShot(pose));

  // their photo, ready long before it is needed: the tall one on a phone, the wide one on a computer
  let photo = false;
  let shape = 0;
  let pg: ReturnType<typeof photoPage>;
  const mount = () => {
    if (Math.abs(f.w / f.h - shape) < 0.08) return;
    shape = f.w / f.h;
    photo = false;
    const pic = shape > 1 ? { id: "038", ratio: 1.4 } : { id: "014", ratio: 0.74 };
    const mine = (pg = photoPage(f, pic.id, pic.ratio, f.w, f.h));
    f.setPhoto(full(pic.id), `/photos/depth/${pic.id}.jpg`, [mine.w, mine.h], cropFor(pic.id, pic.ratio)).then(
      () => void (photo ||= pg === mine),
      () => {}
    );
    // the line under the photo sits right under it, whatever the screen
    gsap.set(q(".op-l3"), { top: `calc(${(mine.bottom * 100).toFixed(2)}% + 26px)`, bottom: "auto" });
  };
  mount();

  let langs = 0;
  let shown = -1;
  const soil = c.ground?.s;
  const beat = () => gsap.fromTo(soil ? [s, soil] : s, { beat: 1 }, { beat: 0, duration: 0.55, ease: "power2.out", overwrite: "auto" });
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

  /* 1. it is written once; the cursor stands right after the last letter */
  const letters = q(".op-first span");
  const caret = q(".op-first .op-caret");
  const end = letters[letters.length - 1];
  const from = (x: HTMLElement, w = x.offsetWidth) => x.offsetLeft + w - end.offsetLeft - end.offsetWidth;
  gsap.set(caret, { x: from(letters[0], 0) });
  letters.forEach((x, i) => void tl.set(caret, { x: from(x) }, 0.5 + i * 0.12));
  tl.call(() => c.score?.heart(beat), undefined, 0.1)
    .fromTo(q(".op-bar"), { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0.2)
    .to(letters, { opacity: 1, duration: 0.01, stagger: 0.12, ease: "none" }, 0.5)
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
    // the light in the ground becomes the stem, and the garden stays behind in the dark
    .to(soil ?? {}, { seed: 1.1, duration: 0.9, ease: "power2.out" }, W - 0.3)
    .to(soil ?? {}, { seed: 0, lit: 0, duration: 3.2, ease: "sine.inOut" }, W + 1.2)
    .to(soil ?? {}, { seen: 0, duration: 3.6, ease: "sine.inOut" }, W + 1.6)
    .call(() => c.ground?.end(), undefined, W + 5.4)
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
      mount();
      const fill = f.w > f.h ? 0.34 : 0.62;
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
    .to(cam, { yaw: 0, pitch: 0, dist: () => pg.dist, x: 0, y: 0, duration: 2.4, ease: "power2.out" }, P)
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
    .to(cam, { yaw: rc("yaw"), pitch: rc("pitch"), dist: rc("dist"), x: rc("x"), y: rc("y"), z: rc("z"), fov: rc("fov"), duration: 2.6, ease: "power2.inOut" }, E + 0.1)
    .to(s, { shiftX: rs("shiftX"), shiftY: rs("shiftY"), air: PALETTE.air, sun: 1, lookX: 0, lookY: 0, duration: 2.4 }, E + 0.1)
    .set(s, { foot: rs("foot") }, E + 0.12)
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
