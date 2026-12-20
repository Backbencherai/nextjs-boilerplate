"use client";

import { useEffect, useRef, useState } from "react";
import { us } from "../content";
import { LANGUAGES } from "../data/languages";
import { gsap, seeded } from "../lib/gsap";
import { buzz } from "../lib/haptic";
import { sfx } from "../lib/sfx";
import { Kicker } from "./ui";

/* A glass jar full of folded paper hearts. Tap it and one flies out and unfolds
   into "I love you" in one of 117 languages. */

const rnd = seeded(117);
const HEARTS = Array.from({ length: 30 }, (_, i) => ({
  x: 8 + rnd() * 74,
  y: 6 + (i / 30) * 70 + rnd() * 8, // from the bottom up
  r: Math.round((rnd() - 0.5) * 70),
  c: i % 4,
  s: 0.8 + rnd() * 0.45,
}));
const HEART = "M50 86C28 70 8 55 10 33 12 17 31 10 43 21c3 3 6 6 7 9 1-3 4-6 7-9 12-11 31-4 33 12 2 22-18 37-40 53z";

export default function Jar() {
  const root = useRef<HTMLElement>(null);
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(HEARTS.length);
  const [pulled, setPulled] = useState(1);
  const busy = useRef(false);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".jr-head > *", { y: 40, opacity: 0, stagger: 0.1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: root.current, start: "top 70%" } });
      gsap.from(".jr-heart", { y: -260, opacity: 0, stagger: 0.03, duration: 0.9, ease: "bounce.out", scrollTrigger: { trigger: ".jar", start: "top 75%" } });
      gsap.to(".jr-tag", { rotation: 6, duration: 1.8, ease: "sine.inOut", yoyo: true, repeat: -1 });
    }, root);
    return () => ctx.revert();
  }, []);

  const pull = () => {
    if (busy.current) return;
    busy.current = true;
    const el = root.current!;
    const jar = el.querySelector<HTMLElement>(".jar")!;
    const fly = el.querySelector<HTMLElement>(".jr-fly")!;
    const note = el.querySelector<HTMLElement>(".jr-note")!;
    const hearts = gsap.utils.toArray<HTMLElement>(".jr-heart", el);
    const next = (i + 1) % LANGUAGES.length;

    const refill = left <= 1;
    const out = hearts[left - 1];
    const jr = jar.getBoundingClientRect();
    const nr = note.getBoundingClientRect();
    const dx = nr.left + nr.width / 2 - (jr.left + jr.width / 2);
    const dy = nr.top + nr.height / 2 - jr.top;

    const tl = gsap.timeline({ onComplete: () => void (busy.current = false) });
    tl.to(jar, { keyframes: { rotation: [0, -5, 5, -3, 2, 0] }, duration: 0.5, ease: "none" })
      .call(() => sfx.whoosh(), [], 0.3)
      .to(out, { y: -40, opacity: 0, duration: 0.25 }, 0.15)
      .to(note, { rotationY: 90, opacity: 0, duration: 0.25, ease: "power2.in" }, 0.1)
      .fromTo(
        fly,
        { x: 0, y: 0, scale: 0.6, rotation: 0, opacity: 1 },
        {
          motionPath: { path: [{ x: dx * 0.25, y: -150 }, { x: dx * 0.8, y: dy - 80 }, { x: dx, y: dy }], curviness: 1.2 },
          scale: 1.5,
          rotation: 360,
          duration: 0.85,
          ease: "power2.inOut",
        },
        0.3
      )
      .add(() => {
        sfx.pop();
        buzz(12);
        setI(next);
        setPulled((p) => p + 1);
        setLeft((l) => (refill ? HEARTS.length : l - 1));
      })
      .set(fly, { opacity: 0 })
      .fromTo(note, { rotationY: -90, opacity: 0, scale: 0.8 }, { rotationY: 0, opacity: 1, scale: 1, duration: 0.7, ease: "back.out(1.7)" });
    if (refill) tl.fromTo(hearts, { y: -300, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.025, duration: 0.8, ease: "bounce.out" }, "-=0.3");
  };

  const l = LANGUAGES[i];
  return (
    <section className="jarwrap" id="jar" ref={root}>
      <div className="jr-head">
        <Kicker>chapter seven</Kicker>
        <h2 className="display">
          the jar of <em>{us.languages}</em>
        </h2>
        <p className="jr-sub">{us.total.toLocaleString("en-US")} i love yous won’t fit in a jar. {us.languages} just about do. tap it.</p>
      </div>
      <div className="jr-stage">
        <div className="jr-left">
          <button className="jar" onClick={pull} aria-label="Pull a heart out of the jar" data-cursor="pull one out">
            <span className="jr-lid" />
            <span className="jr-tag hand">
              {us.languages}
              <small>ways</small>
            </span>
            <span className="jr-glass">
              {HEARTS.map((h, k) => (
                <svg
                  key={k}
                  className={`jr-heart c${h.c}`}
                  viewBox="0 0 100 100"
                  style={{ left: `${h.x}%`, bottom: `${h.y}%`, transform: `rotate(${h.r}deg) scale(${h.s})`, opacity: k < left ? 1 : 0 }}
                  aria-hidden
                >
                  <path d={HEART} />
                </svg>
              ))}
              <span className="jr-shine" />
            </span>
            <svg className="jr-fly" viewBox="0 0 100 100" aria-hidden>
              <path d={HEART} />
            </svg>
          </button>
          <span className="jr-shelf" aria-hidden />
        </div>
        <div className="jr-right">
          <div className="jr-note">
            <span className="tape tape-pink" aria-hidden />
            <p className="jr-say" lang="">
              {l.text}
            </p>
            <p className="jr-lang hand">in {l.lang}</p>
            <p className="jr-count">
              #{i + 1} of {LANGUAGES.length}
            </p>
          </div>
          <button className="jr-btn hand" onClick={pull} data-cursor="another">
            {pulled === 1 ? "pull one out ♡" : left === HEARTS.length && pulled > 1 ? "the jar refilled itself. it always will ♡" : "another one ♡"}
          </button>
        </div>
      </div>
    </section>
  );
}
