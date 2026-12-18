"use client";

import { useEffect, useRef } from "react";
import { story } from "../content";
import { openPhoto } from "../lib/events";
import { gsap } from "../lib/gsap";
import { Kicker, Polaroid } from "./ui";

/* Our story, hung on a string of fairy lights that slides past as you scroll.
   The polaroids swing on their pegs, more when you scroll faster. */

const N = story.length;
const ids = story.map((s) => s.id);
const SAG = 46;
const PIN = 18;

// the wire: a gentle sag between every pair of pegs
const wire = (() => {
  let d = `M0 4 Q 25 ${PIN + 14} 50 ${PIN}`;
  for (let i = 0; i < N - 1; i++) d += ` Q ${i * 100 + 100} ${SAG} ${i * 100 + 150} ${PIN}`;
  return d + ` Q ${N * 100 - 25} ${PIN + 14} ${N * 100} 4`;
})();

// little bulbs along each sag
const bulbs = (() => {
  const out: { x: number; y: number; c: number }[] = [];
  const q = (a: number, b: number, c: number, t: number) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
  for (let i = 0; i < N - 1; i++) {
    for (const t of [0.22, 0.5, 0.78]) {
      out.push({ x: q(i * 100 + 50, i * 100 + 100, i * 100 + 150, t), y: q(PIN, SAG, PIN, t), c: out.length % 3 });
    }
  }
  return out;
})();

export default function Story() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const tr = track.current!;
    const ctx = gsap.context(() => {
      const dist = () => Math.max(0, tr.scrollWidth - window.innerWidth);
      const swings = gsap.utils.toArray<HTMLElement>(".st-swing");
      const pushes = swings.map((s) => gsap.quickTo(s, "rotation", { duration: 1.4, ease: "elastic.out(1, 0.3)" }));
      let calm = 0;
      gsap.to(tr, {
        x: () => -dist(),
        ease: "none",
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: () => "+=" + dist(),
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          onUpdate: (s) => {
            const v = gsap.utils.clamp(-9, 9, -s.getVelocity() / 160);
            pushes.forEach((p, i) => p(v * (0.7 + (i % 3) * 0.15)));
            clearTimeout(calm);
            calm = window.setTimeout(() => pushes.forEach((p) => p(0)), 120);
          },
        },
      });
      // idle sway, each at its own pace
      gsap.utils.toArray<HTMLElement>(".st-sway").forEach((s, i) => {
        gsap.fromTo(s, { rotation: -2 - (i % 3) }, { rotation: 2 + (i % 2), duration: 2.2 + (i % 4) * 0.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
      });
      gsap.from(".st-intro > *", { y: 40, opacity: 0, stagger: 0.12, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 70%" } });
      // the string of lights unrolls from the left
      gsap.fromTo(".st-wire", { clipPath: "inset(-50% 100% -50% 0%)" }, { clipPath: "inset(-50% 0% -50% 0%)", duration: 2.4, ease: "power2.inOut", scrollTrigger: { trigger: el, start: "top 60%" } });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section className="story" id="story" ref={root}>
      <div className="st-stars" aria-hidden />
      <div className="st-track" ref={track}>
        <div className="st-intro">
          <Kicker>chapter three</Kicker>
          <h2 className="display">
            our story,
            <br />
            <em>so far</em>
          </h2>
          <p className="hand st-aside">(hung up like fairy lights, so they never go dark)</p>
          <p className="st-hint">keep scrolling →</p>
        </div>
        <div className="st-line" style={{ "--n": N } as React.CSSProperties}>
          <svg className="st-wire" viewBox={`0 0 ${N * 100} 100`} preserveAspectRatio="none" aria-hidden>
            <path d={wire} vectorEffect="non-scaling-stroke" />
          </svg>
          {bulbs.map((b, i) => (
            <span
              key={i}
              className={`bulb b${b.c}`}
              style={{ left: `${(b.x / (N * 100)) * 100}%`, top: `${b.y}px`, animationDelay: `${(i * 0.37) % 2.4}s` }}
              aria-hidden
            />
          ))}
          {story.map((s, i) => (
            <div className="st-item" key={s.id} style={{ left: `${((i + 0.5) / N) * 100}%` }}>
              <span className="peg" aria-hidden />
              <div className="st-swing">
                <div className="st-sway">
                  <button className="st-pol" onClick={() => openPhoto(s.id, ids)} data-cursor="look closer">
                    <Polaroid id={s.id} caption={s.note} />
                    <span className="st-no hand">{String(i + 1).padStart(2, "0")}</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="st-end">
          <p className="hand">…and the string keeps getting longer</p>
        </div>
      </div>
    </section>
  );
}
