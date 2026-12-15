"use client";

import { useState } from "react";
import { content } from "../content";
import { LANGUAGES } from "../data/languages";
import Reveal from "./Reveal";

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
    setTimeout(() => setBursts([]), 4200);
  };
  return (
    <section className="section finale" id="end">
      <Reveal>
        <p className="finale-num">{content.total.toLocaleString("en-US")}</p>
        <p className="finale-sub">times · {LANGUAGES.length} languages · 1 person</p>
        <blockquote className="finale-quote">
          {content.quote[0]}
          <br />
          {content.quote[1]}
        </blockquote>
        <div className="finale-actions">
          <button className="btn-love" onClick={fire}>
            send {LANGUAGES.length} hearts
          </button>
          <a className="btn-ghost" href="#flower">
            watch it bloom again ↑
          </a>
        </div>
        <p className="finale-sign">
          made with every word I know, for {content.to} — {content.from}
        </p>
      </Reveal>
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
