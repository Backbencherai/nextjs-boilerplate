"use client";

import { useState } from "react";
import { LANGUAGES } from "../data/languages";
import { content } from "../content";
import Title from "./Title";

export default function LanguageWall() {
  const [picked, setPicked] = useState(0);
  const [all, setAll] = useState(false);
  const shown = all ? LANGUAGES : LANGUAGES.slice(0, 24);
  const rows = [0, 1, 2].map((r) => LANGUAGES.filter((_, i) => i % 3 === r));
  const cur = LANGUAGES[picked];
  return (
    <section className="band wine langs" id="languages">
      <div className="marquees" aria-hidden>
        {rows.map((row, r) => (
          <div key={r} className={`marquee m${r}`}>
            {[...row, ...row].map((l, i) => (
              <span key={i}>{l.text}</span>
            ))}
          </div>
        ))}
      </div>

      <div className="wrap langs-grid">
        <div className="langs-feature">
          <p className="kicker">All {LANGUAGES.length} of them</p>
          <Title text="Every way the world" accent="says it" />
          <div className="feature-card" aria-live="polite">
            <p className="feature-text" key={cur.text}>
              {cur.text}
            </p>
            <p className="feature-lang">
              {cur.lang} · written about {Math.round(content.total / LANGUAGES.length)} times in the flower
            </p>
          </div>
        </div>
        <div>
        <ul className="lang-index">
          {shown.map((l, i) => (
            <li key={l.lang}>
              <button className={`lang-row ${picked === i ? "on" : ""}`} data-cursor="Show" onClick={() => setPicked(i)}>
                <span className="lr-lang">{l.lang}</span>
                <span className="lr-text">{l.text}</span>
              </button>
            </li>
          ))}
        </ul>
        {!all && (
          <button className="btn ghost show-all magnet" onClick={() => setAll(true)}>
            Show all {LANGUAGES.length} languages
          </button>
        )}
        </div>
      </div>
    </section>
  );
}
