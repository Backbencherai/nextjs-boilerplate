"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, reduced } from "../lib/gsap";
import { load, save } from "../lib/store";
import { useOS } from "./store";

const LINES = ["loading 30 photos of us", "teaching it 117 languages", "writing 22,000 I love yous", "tuning jiya dhadak dhadak", "made for Dewanshi only"];
const HEART = "M60 101C34 84 10 66 10 39 10 22 23 11 37 11c10 0 18 5 23 14 5-9 13-14 23-14 14 0 27 11 27 28 0 27-24 45-50 62z";

/* The OS builds itself: a heart draws itself, the name appears, a bar loads everything we are */
export default function Boot() {
  const os = useOS();
  const root = useRef<HTMLDivElement>(null);
  const [line, setLine] = useState(0);

  useEffect(() => {
    const el = root.current!;
    const boots = load<number>("dos-boots", 0);
    save("dos-boots", boots + 1);
    const done = () => os.setStage("lock");
    const ctx = gsap.context(() => {
      if (reduced()) {
        gsap.set([".bt-fill", ".bt-mono", ".bt-word", ".bt-bottom"], { opacity: 1 });
        gsap.to(".bt-bar i", { scaleX: 1, duration: 1.2, ease: "none", onUpdate() { setLine(Math.min(LINES.length - 1, Math.floor(this.progress() * LINES.length))); } });
        gsap.to(el, { opacity: 0, duration: 0.3, delay: 1.5, onComplete: done });
        return;
      }
      const tl = gsap.timeline({ onComplete: done });
      tl.fromTo(".bt-line-heart", { drawSVG: "0% 0%" }, { drawSVG: "0% 100%", duration: 1.3, ease: "power2.inOut" })
        .fromTo([".bt-fill", ".bt-mono"], { opacity: 0, scale: 0.6, transformOrigin: "50% 55%" }, { opacity: 1, scale: 1, duration: 0.55, ease: "back.out(2.2)" }, "-=0.25")
        .to(".bt-logo", { scale: 1.08, duration: 0.16, yoyo: true, repeat: 3, ease: "power1.inOut", transformOrigin: "50% 55%" }, "-=0.05")
        .fromTo(".bt-word", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, "<")
        .fromTo(".bt-bottom", { opacity: 0 }, { opacity: 1, duration: 0.4 }, "<0.2")
        .to(
          ".bt-bar i",
          {
            scaleX: 1,
            duration: 2.6,
            ease: "power1.inOut",
            onUpdate() {
              setLine(Math.min(LINES.length - 1, Math.floor(this.progress() * LINES.length)));
            },
          },
          "<"
        )
        .to(el, { opacity: 0, duration: 0.45, ease: "power2.in" }, "+=0.3");
      if (boots > 0) tl.timeScale(1.7);
      // a tap or a key skips ahead
      const skip = () => tl.progress() > 0.15 && tl.progress(1);
      el.addEventListener("pointerdown", skip);
      window.addEventListener("keydown", skip);
      return () => {
        el.removeEventListener("pointerdown", skip);
        window.removeEventListener("keydown", skip);
      };
    }, el);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="boot" ref={root} role="status" aria-label="DewanshiOS is starting">
      <div className="bt-mid">
        <svg className="bt-logo" viewBox="0 0 120 110" aria-hidden>
          <defs>
            <linearGradient id="bt-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ff7a93" />
              <stop offset="1" stopColor="#e8325a" />
            </linearGradient>
          </defs>
          <path className="bt-fill" d={HEART} fill="url(#bt-g)" />
          <path className="bt-line-heart" d={HEART} fill="none" stroke="#ff8aa2" strokeWidth="3" strokeLinecap="round" />
          <text className="bt-mono" x="60" y="63" textAnchor="middle">
            A♥D
          </text>
        </svg>
        <p className="bt-word">
          Dewanshi<b>OS</b>
        </p>
      </div>
      <div className="bt-bottom">
        <div className="bt-bar">
          <i />
        </div>
        <p className="bt-line">{LINES[line]}</p>
        <p className="bt-ver">version 22.117 · made by Adarsh</p>
      </div>
    </div>
  );
}
