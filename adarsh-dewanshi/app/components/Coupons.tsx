"use client";

import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { coupons, us } from "../content";
import { burst } from "../lib/burst";
import { gsap, reduced } from "../lib/gsap";
import { buzz } from "../lib/haptic";
import { sfx } from "../lib/sfx";
import { shareText } from "../lib/share";
import { load, save } from "../lib/store";
import { Kicker } from "./ui";

/* A scratch card. Scratch the silver off and she wins a little book of love
   coupons, each one redeemable (once) by tapping it. What she has scratched and
   redeemed is kept on this device. */

type State = { scratched: boolean; used: Record<number, number> };
const KEY = "us-coupons";
const EMPTY: State = { scratched: false, used: {} };
const day = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export default function Coupons() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [st, setSt] = useState<State>(EMPTY);
  const [ready, setReady] = useState(false);
  const [sure, setSure] = useState<number | null>(null);
  const [told, setTold] = useState<{ i: number; how: "shared" | "copied" } | null>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const moves = useRef(0);

  const commit = (next: State) => {
    setSt(next);
    save(KEY, next);
  };

  useEffect(() => {
    const s = load<State>(KEY, EMPTY);
    if (s && typeof s.scratched === "boolean" && s.used && typeof s.used === "object") setSt(s);
    setReady(true);
    const ctx = gsap.context(() => {
      gsap.from(".cp-head > *", { y: 40, opacity: 0, stagger: 0.1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: root.current, start: "top 70%" } });
      gsap.from(".cp-scratch", { y: 60, rotation: -6, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: ".cp-scratch", start: "top 82%" } });
    }, root);
    return () => ctx.revert();
  }, []);

  // paint the silver foil once we know whether it has already been scratched
  useEffect(() => {
    if (!ready || st.scratched) return;
    const c = canvas.current;
    if (!c) return;
    const paint = () => {
      const r = c.getBoundingClientRect();
      if (!r.width) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      const g = c.getContext("2d", { willReadFrequently: true })!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.globalCompositeOperation = "source-over";
      const grad = g.createLinearGradient(0, 0, r.width, r.height);
      grad.addColorStop(0, "#c9c9cf");
      grad.addColorStop(0.35, "#eeeef2");
      grad.addColorStop(0.55, "#b4b4bc");
      grad.addColorStop(1, "#dcdce2");
      g.fillStyle = grad;
      g.fillRect(0, 0, r.width, r.height);
      // a little sparkle and some glitter
      for (let i = 0; i < 260; i++) {
        g.fillStyle = `rgba(255,255,255,${Math.random() * 0.5})`;
        g.fillRect(Math.random() * r.width, Math.random() * r.height, 1.5, 1.5);
      }
      g.fillStyle = "rgba(60,60,70,.55)";
      g.font = `700 ${Math.round(Math.min(30, r.width / 11))}px ${getComputedStyle(document.body).getPropertyValue("--f-hand") || "cursive"}, cursive`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("scratch me ✦", r.width / 2, r.height / 2 - 8);
      g.font = `600 13px system-ui, sans-serif`;
      g.fillText("(with a finger or the mouse)", r.width / 2, r.height / 2 + 22);
    };
    paint();
    // the canvas is only measured once fonts are in and the layout has settled
    document.fonts?.ready.then(paint);
    let w = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth === w) return;
      w = window.innerWidth;
      paint();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [ready, st.scratched]);

  const reveal = () => {
    if (st.scratched) return;
    const c = canvas.current;
    const r = c?.getBoundingClientRect();
    sfx.chime();
    buzz([20, 40, 20]);
    if (r)
      burst(r.left + r.width / 2, r.top + r.height / 2, { n: 60, chars: ["✦", "♥", "★"], colors: ["#ffd37a", "#c8243a", "#ffffff", "#f4a6b7"], speed: [300, 800], duration: 2 });
    const finish = () => commit({ ...st, scratched: true });
    if (c && !reduced()) gsap.to(c, { opacity: 0, scale: 1.04, duration: 0.6, ease: "power2.out", onComplete: finish });
    else finish();
    if (reduced()) return;
    window.setTimeout(() => {
      const t = root.current?.querySelectorAll(".cp-ticket");
      if (t?.length)
        gsap.fromTo(t, { y: 40, opacity: 0, rotation: () => gsap.utils.random(-6, 6) }, { y: 0, opacity: 1, rotation: 0, duration: 0.8, stagger: 0.07, ease: "back.out(1.5)" });
    }, 700);
  };

  // how much of the foil is gone, sampled now and then
  const cleared = () => {
    const c = canvas.current!;
    const g = c.getContext("2d", { willReadFrequently: true })!;
    const { data } = g.getImageData(0, 0, c.width, c.height);
    let clear = 0;
    let n = 0;
    for (let i = 3; i < data.length; i += 4 * 24) {
      n++;
      if (data[i] < 40) clear++;
    }
    return clear / n;
  };

  const scratch = (x: number, y: number) => {
    const c = canvas.current!;
    const r = c.getBoundingClientRect();
    const g = c.getContext("2d", { willReadFrequently: true })!;
    const p = { x: x - r.left, y: y - r.top };
    g.globalCompositeOperation = "destination-out";
    g.lineCap = "round";
    g.lineJoin = "round";
    g.lineWidth = Math.max(34, r.width / 9);
    g.beginPath();
    const from = last.current ?? p;
    g.moveTo(from.x, from.y);
    g.lineTo(p.x + 0.01, p.y);
    g.stroke();
    last.current = p;
    if (++moves.current % 8 === 0) {
      if (moves.current % 24 === 0) buzz(6);
      if (cleared() > 0.5) {
        drawing.current = false;
        reveal();
      }
    }
  };

  const down = (e: RPointerEvent<HTMLCanvasElement>) => {
    drawing.current = true;
    last.current = null;
    e.currentTarget.setPointerCapture(e.pointerId);
    scratch(e.clientX, e.clientY);
  };
  const move = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (drawing.current) scratch(e.clientX, e.clientY);
  };
  const up = () => {
    drawing.current = false;
    last.current = null;
  };

  const redeem = (i: number) => {
    if (st.used[i]) return;
    if (sure !== i) {
      setSure(i);
      return;
    }
    setSure(null);
    commit({ ...st, used: { ...st.used, [i]: Date.now() } });
    sfx.pop();
    buzz([12, 30, 12]);
    const t = root.current?.querySelectorAll<HTMLElement>(".cp-ticket")[i];
    const r = t?.getBoundingClientRect();
    if (r) burst(r.left + r.width * 0.7, r.top + r.height / 2, { n: 22, speed: [180, 420], size: [12, 22] });
    window.setTimeout(() => {
      const stamp = root.current?.querySelectorAll<HTMLElement>(".cp-ticket")[i]?.querySelector(".cp-stamp");
      if (stamp) gsap.fromTo(stamp, { scale: 2.2, rotation: -30, opacity: 0 }, { scale: 1, rotation: -8, opacity: 1, duration: 0.4, ease: "power4.in" });
    }, 0);
  };

  const tell = async (i: number) => {
    const c = coupons[i];
    const r = await shareText(`${us.him}! I’m using my love coupon: “${c.title}” ${c.icon} no take-backs ♡`);
    if (r !== "none") {
      setTold({ i, how: r });
      window.setTimeout(() => setTold((t) => (t?.i === i ? null : t)), 2600);
    }
  };

  const reset = () => {
    commit(EMPTY);
    setSure(null);
  };

  const used = Object.keys(st.used).length;
  return (
    <section className="coupons" id="coupons" ref={root}>
      <div className="cp-head">
        <Kicker>chapter eleven</Kicker>
        <h2 className="display">
          love <em>coupons</em>
        </h2>
        <p className="cp-sub">
          {st.scratched
            ? "you won all of them. tap one to use it: I have to honour it. those are the rules."
            : "a little scratch card, just for you. scratch off the silver and see what you won."}
        </p>
      </div>

      <div className={`cp-scratch ${st.scratched ? "is-done" : ""}`}>
        <div className="cp-card">
          <div className="cp-prize">
            <span className="cp-prize-small hand">you won</span>
            <b className="display">
              {coupons.length} love <em>coupons</em>
            </b>
            <span className="cp-prize-small">valid forever · no expiry · no take-backs</span>
          </div>
          {ready && !st.scratched && (
            <canvas
              ref={canvas}
              className="cp-foil"
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              data-cursor="scratch"
              aria-label="scratch card: scratch to reveal your prize"
              role="img"
            />
          )}
        </div>
        {ready && !st.scratched && (
          <button className="cp-skip hand" onClick={reveal}>
            or tap here to reveal it
          </button>
        )}
      </div>

      {st.scratched && (
        <>
          <ol className="cp-book">
            {coupons.map((c, i) => {
              const at = st.used[i];
              return (
                <li key={c.title} className={`cp-ticket ${at ? "is-used" : ""}`}>
                  <div className="cp-in">
                    <div className="cp-stub" aria-hidden>
                      <span className="cp-icon">{c.icon}</span>
                      <span className="cp-num">no. {String(i + 1).padStart(2, "0")}</span>
                    </div>
                    <div className="cp-main">
                      <p className="cp-good">good for</p>
                      <h3 className="cp-title hand">{c.title}</h3>
                      <p className="cp-small">{c.small}</p>
                      <div className="cp-act">
                        {at ? (
                          <>
                            <span className="cp-stamp">redeemed ♡ {day(at)}</span>
                            <button className="cp-tell" onClick={() => tell(i)}>
                              {told?.i === i ? (told.how === "shared" ? "sent ♡" : "copied ♡") : `tell ${us.him} ↗`}
                            </button>
                          </>
                        ) : (
                          <button className={`cp-use ${sure === i ? "is-sure" : ""}`} onClick={() => redeem(i)} onBlur={() => setSure((s) => (s === i ? null : s))}>
                            {sure === i ? "sure? tap again ✓" : "use this coupon"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="cp-fine">
            {used ? `${used} of ${coupons.length} used. ` : ""}fine print: coupons cannot be refused, exchanged for money or used against {us.him} in an argument.{" "}
            <button className="cp-reset" onClick={reset}>
              start again
            </button>
          </p>
        </>
      )}
    </section>
  );
}
