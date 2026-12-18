"use client";

import { useEffect, useRef, useState } from "react";
import { LANGUAGES } from "../data/languages";
import { gsap } from "../lib/gsap";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz♡*+";

/* Tap anywhere: the words scramble into the next language. */
export default function SayIt() {
  const root = useRef<HTMLElement>(null);
  const word = useRef<HTMLParagraphElement>(null);
  const [i, setI] = useState(0);
  const [taps, setTaps] = useState(0);
  const anim = useRef(0);

  const scrambleTo = (text: string) => {
    const el = word.current;
    if (!el) return;
    cancelAnimationFrame(anim.current);
    const chars = Array.from(text);
    const from = Array.from(el.textContent || "");
    const len = Math.max(chars.length, from.length);
    const startAt = Array.from({ length: len }, (_, k) => k * 1.2);
    const settle = startAt.map((s) => s + 8 + Math.random() * 8);
    let f = 0;
    const tick = () => {
      f += 1;
      let out = "";
      let done = true;
      for (let k = 0; k < len; k++) {
        if (f >= settle[k]) out += chars[k] ?? "";
        else {
          done = false;
          out += f < startAt[k] ? from[k] ?? "" : chars[k] === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
      }
      el.textContent = out;
      if (!done) anim.current = requestAnimationFrame(tick);
    };
    tick();
  };

  const next = () => {
    const n = (i + 1) % LANGUAGES.length;
    setI(n);
    setTaps((t) => t + 1);
    scrambleTo(LANGUAGES[n].text);
    gsap.fromTo(".si-heart", { scale: 0.6 }, { scale: 1, duration: 0.8, ease: "elastic.out(1, 0.4)" });
  };

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(".si-marq-row.a .si-marq-inner", { xPercent: -50, ease: "none", duration: 60, repeat: -1 });
      gsap.fromTo(".si-marq-row.b .si-marq-inner", { xPercent: -50 }, { xPercent: 0, ease: "none", duration: 70, repeat: -1 });
      gsap.from(".si-word, .si-lang, .si-hint", { y: 50, opacity: 0, stagger: 0.1, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: root.current, start: "top 60%" } });
    }, root);
    return () => {
      ctx.revert();
      cancelAnimationFrame(anim.current);
    };
  }, []);

  const rowA = LANGUAGES.slice(0, 58).map((l) => l.text).join("  ·  ");
  const rowB = LANGUAGES.slice(58).map((l) => l.text).join("  ·  ");
  const l = LANGUAGES[i];
  return (
    <section className="sayit" id="sayit" ref={root} onClick={next} data-cursor="Tap">
      <div className="si-marq" aria-hidden>
        <div className="si-marq-row a">
          <div className="si-marq-inner">
            <span>{rowA}  ·  </span>
            <span>{rowA}  ·  </span>
          </div>
        </div>
        <div className="si-marq-row b">
          <div className="si-marq-inner">
            <span>{rowB}  ·  </span>
            <span>{rowB}  ·  </span>
          </div>
        </div>
      </div>
      <div className="row si-top">
        <p className="label">(09) Say it back</p>
        <p className="label right">
          {String(i + 1).padStart(3, "0")} / {LANGUAGES.length}
        </p>
      </div>
      <div className="si-center">
        <p className="si-lang">
          <span className="si-heart">♥</span> in {l.lang}
        </p>
        <p className="si-word" ref={word} lang="" aria-live="polite">
          {LANGUAGES[0].text}
        </p>
        <button
          className="si-hint"
          onClick={(e) => {
            e.stopPropagation();
            next();
          }}
        >
          {taps === 0 ? "Tap anywhere for the next language" : taps < LANGUAGES.length - 1 ? `${LANGUAGES.length - 1 - taps} more ways to say it` : "…and again, forever"}
        </button>
      </div>
    </section>
  );
}
