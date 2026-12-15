"use client";

import { useState } from "react";
import { LANGUAGES } from "../data/languages";
import Reveal from "./Reveal";
import { content } from "../content";

export default function LanguageWall() {
  const [picked, setPicked] = useState<number | null>(null);
  const rows = [0, 1, 2].map((r) => LANGUAGES.filter((_, i) => i % 3 === r));
  return (
    <section className="section langs" id="languages">
      <Reveal>
        <p className="eyebrow">all 117 of them</p>
        <h2 className="title">Every way the world says it</h2>
        <p className="lede">Tap any language. Each one is written about {Math.round(content.total / LANGUAGES.length)} times inside the flower.</p>
      </Reveal>

      <div className="marquees" aria-hidden>
        {rows.map((row, r) => (
          <div key={r} className={`marquee ${r % 2 ? "rev" : ""}`} style={{ animationDuration: `${70 + r * 15}s` }}>
            {[...row, ...row].map((l, i) => (
              <span key={i}>{l.text}</span>
            ))}
          </div>
        ))}
      </div>

      <div className="lang-grid">
        {LANGUAGES.map((l, i) => (
          <button
            key={l.lang}
            className={`lang-chip ${picked === i ? "on" : ""}`}
            onClick={() => setPicked(picked === i ? null : i)}
            style={{ animationDelay: `${(i % 20) * 40}ms` }}
          >
            <span className="lc-text">{l.text}</span>
            <span className="lc-lang">{l.lang}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
