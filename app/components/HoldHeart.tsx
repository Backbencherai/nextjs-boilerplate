"use client";

import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { LANGUAGES } from "../data/languages";
import { content } from "../content";
import Title from "./Title";

const HOLD_MS = 1300;
const KEY = "said-it-back";

type Pop = { id: number; text: string; lang: string; x: number };

/* Press and hold the heart: it fills up, beats, and says "I love you" back in a random language */
export default function HoldHeart() {
  const [fill, setFill] = useState(0);
  const [count, setCount] = useState(0);
  const [pops, setPops] = useState<Pop[]>([]);
  const raf = useRef(0);
  const start = useRef(0);
  const heart = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setCount(Number(localStorage.getItem(KEY) || 0));
  }, []);

  const finish = () => {
    const l = LANGUAGES[Math.floor(Math.random() * LANGUAGES.length)];
    const id = Date.now();
    setPops((p) => [...p.slice(-6), { id, text: l.text, lang: l.lang, x: Math.random() * 60 - 30 }]);
    setTimeout(() => setPops((p) => p.filter((q) => q.id !== id)), 2600);
    setCount((c) => {
      const n = c + 1;
      localStorage.setItem(KEY, String(n));
      return n;
    });
    const r = heart.current?.getBoundingClientRect();
    if (r) {
      confetti({
        particleCount: 40,
        spread: 80,
        startVelocity: 30,
        origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight },
        colors: ["#f24d72", "#fbe4e7", "#b11f43"],
        shapes: [confetti.shapeFromText({ text: "♥", scalar: 2 })],
        scalar: 2,
      });
    }
    navigator.vibrate?.(40);
    heart.current?.classList.remove("beat");
    void heart.current?.offsetWidth;
    heart.current?.classList.add("beat");
  };

  const tick = () => {
    const k = Math.min(1, (performance.now() - start.current) / HOLD_MS);
    setFill(k);
    if (k >= 1) {
      finish();
      start.current = performance.now() + 250; // brief pause, then keeps filling while held
      setFill(0);
    }
    raf.current = requestAnimationFrame(tick);
  };
  const down = (e: React.PointerEvent) => {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    start.current = performance.now();
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(tick);
  };
  const up = () => {
    cancelAnimationFrame(raf.current);
    const from = fill;
    const t0 = performance.now();
    const drain = () => {
      const k = Math.max(0, from - (performance.now() - t0) / 400);
      setFill(k);
      if (k > 0) raf.current = requestAnimationFrame(drain);
    };
    drain();
  };

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  return (
    <section className="band paper say" id="say-it-back">
      <div className="wrap say-grid">
        <header className="sec-head">
          <p className="kicker">Your turn</p>
          <Title text="Say it" accent="back" />
          <p className="lede">{content.sayItBack}</p>
        </header>
        <div className="say-stage">
          <div className="pops" aria-live="polite">
            {pops.map((p) => (
              <span key={p.id} className="pop" style={{ ["--px" as string]: `${p.x}px` }}>
                <b>{p.text}</b>
                <small>{p.lang}</small>
              </span>
            ))}
          </div>
          <button
            ref={heart}
            className="hold"
            data-cursor="Hold"
            onPointerDown={down}
            onPointerUp={up}
            onPointerCancel={up}
            onContextMenu={(e) => e.preventDefault()}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && !e.repeat) finish();
            }}
            aria-label="Hold to say I love you back"
            style={{ ["--fill" as string]: fill }}
          >
            <svg viewBox="0 0 32 29" aria-hidden>
              <defs>
                <clipPath id="heartClip">
                  <path d="M16 28.5S1 19.3 1 9.2C1 4.6 4.6 1 9 1c3 0 5.6 1.7 7 4.2C17.4 2.7 20 1 23 1c4.4 0 8 3.6 8 8.2 0 10.1-15 19.3-15 19.3z" />
                </clipPath>
              </defs>
              <path className="hold-bg" d="M16 28.5S1 19.3 1 9.2C1 4.6 4.6 1 9 1c3 0 5.6 1.7 7 4.2C17.4 2.7 20 1 23 1c4.4 0 8 3.6 8 8.2 0 10.1-15 19.3-15 19.3z" />
              <g clipPath="url(#heartClip)">
                <rect className="hold-fill" x="0" y={29 - 29 * fill} width="32" height="29" />
              </g>
              <path className="hold-line" d="M16 28.5S1 19.3 1 9.2C1 4.6 4.6 1 9 1c3 0 5.6 1.7 7 4.2C17.4 2.7 20 1 23 1c4.4 0 8 3.6 8 8.2 0 10.1-15 19.3-15 19.3z" />
            </svg>
          </button>
          <p className="say-count">
            {count === 0 ? "Press and hold" : `You've said it back ${count.toLocaleString("en-US")} ${count === 1 ? "time" : "times"}`}
            {count > 0 && <small> · {Math.max(0, 22000 - count).toLocaleString("en-US")} to go to catch up</small>}
          </p>
        </div>
      </div>
    </section>
  );
}
