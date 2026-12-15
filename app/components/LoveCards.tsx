"use client";

import { useState } from "react";
import { content } from "../content";
import Photo from "./Photo";
import Title from "./Title";

export default function LoveCards() {
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});
  return (
    <section className="band paper cards" id="cards">
      <div className="wrap">
        <header className="sec-head">
          <p className="kicker">Six cards, six languages</p>
          <Title text="Turn each one" accent="over" />
          <p className="lede">Every card says it differently. The back says it in my words.</p>
        </header>
        <div className="card-grid">
          {content.cards.map((c, i) => (
            <button
              key={i}
              className={`love-card ${flipped[i] ? "flipped" : ""}`}
              data-cursor={flipped[i] ? "Turn back" : "Flip"}
              onClick={() => setFlipped((f) => ({ ...f, [i]: !f[i] }))}
              aria-pressed={!!flipped[i]}
              style={{ ["--tilt" as string]: `${[-2.5, 1.5, -1, 2, -1.8, 1][i % 6]}deg` }}
            >
              <span className="lc-inner">
                <span className="lc-front">
                  <span className="lc-lang">{c.lang}</span>
                  <span className="lc-big">{c.text}</span>
                  <span className="lc-foot">
                    <span>I love you</span>
                    <svg viewBox="0 0 24 24" aria-hidden>
                      <path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" />
                    </svg>
                  </span>
                </span>
                <span className="lc-back">
                  {c.photo && <Photo src={c.photo} alt="" className="lc-photo" />}
                  <span className="lc-msg">{c.message}</span>
                  <span className="lc-from">{content.from}</span>
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
