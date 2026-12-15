"use client";

import { useState } from "react";
import { content } from "../content";
import { LANGUAGES } from "../data/languages";
import confetti from "canvas-confetti";
import { glideTo } from "./events";

type Burst = { id: number; x: number; y: number; r: number; d: number; s: number; t: string };

export default function Finale() {
  const [bursts, setBursts] = useState<Burst[]>([]);
  const fire = () => {
    const now = Date.now();
    const b: Burst[] = Array.from({ length: LANGUAGES.length }, (_, i) => ({
      id: now + i,
      x: (Math.random() - 0.5) * 120,
      y: -40 - Math.random() * 80,
      r: (Math.random() - 0.5) * 80,
      d: Math.random() * 600,
      s: 0.7 + Math.random() * 1.2,
      t: Math.random() < 0.6 ? "♥" : LANGUAGES[i].text,
    }));
    setBursts(b);
    const shapes = ["💖", "💕", "🌸", "❤️"].map((t) => confetti.shapeFromText({ text: t, scalar: 2.2 }));
    const shoot = (x: number, angle: number) =>
      confetti({ particleCount: 60, angle, spread: 70, origin: { x, y: 0.9 }, shapes, scalar: 2.2, ticks: 260, gravity: 0.8 });
    shoot(0.1, 60);
    shoot(0.9, 120);
    setTimeout(() => confetti({ particleCount: 90, spread: 160, origin: { x: 0.5, y: 0.4 }, shapes, scalar: 2, ticks: 300 }), 500);
    setTimeout(() => setBursts([]), 4200);
  };
  return (
    <section className="finale wine" id="end">
      <div className="wrap finale-inner">
        <p className="finale-num">{content.total.toLocaleString("en-US")}</p>
        <p className="finale-sub">
          times, in {LANGUAGES.length} languages, for one person.
        </p>
        <blockquote className="finale-quote">
          {content.quote[0]} {content.quote[1]}
        </blockquote>
        <div className="finale-actions">
          <button className="btn magnet" onClick={fire} data-cursor="Send">
            Send {LANGUAGES.length} hearts
          </button>
          <a className="btn ghost magnet" href="#flower" onClick={(e) => { e.preventDefault(); glideTo("#flower"); }}>
            Watch it bloom again
          </a>
        </div>
      </div>
      <footer className="wrap foot">
        <span>
          Made with every word I know, for {content.to}.
        </span>
        <span>{content.from}</span>
      </footer>
      <div className="burst" aria-hidden>
        {bursts.map((b) => (
          <span
            key={b.id}
            style={{
              ["--x" as string]: `${b.x}vw`,
              ["--y" as string]: `${b.y}vh`,
              ["--r" as string]: `${b.r}deg`,
              ["--s" as string]: b.s,
              animationDelay: `${b.d}ms`,
            }}
          >
            {b.t}
          </span>
        ))}
      </div>
    </section>
  );
}
