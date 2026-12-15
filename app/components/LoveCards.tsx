"use client";

import { useState } from "react";
import { content } from "../content";
import Reveal from "./Reveal";
import Photo from "./Photo";

export default function LoveCards() {
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});
  return (
    <section className="section cards" id="cards">
      <Reveal>
        <p className="eyebrow">love cards</p>
        <h2 className="title">Open each one</h2>
        <p className="lede">Tap a card to turn it over.</p>
      </Reveal>
      <div className="card-grid">
        {content.cards.map((c, i) => (
          <Reveal key={i} delay={i * 90}>
            <button
              className={`love-card ${flipped[i] ? "flipped" : ""}`}
              onClick={() => setFlipped((f) => ({ ...f, [i]: !f[i] }))}
              style={{ ["--tilt" as string]: `${(i % 2 ? 1 : -1) * (1.5 + (i % 3))}deg` }}
            >
              <span className="lc-inner">
                <span className="lc-front">
                  <span className="lc-corner">♡ {String(i + 1).padStart(2, "0")}</span>
                  <span className="lc-big">{c.text}</span>
                  <span className="lc-small">{c.lang} · “I love you”</span>
                  <span className="lc-seal">tap to open</span>
                </span>
                <span className="lc-back">
                  {c.photo && <Photo src={c.photo} alt="" className="lc-photo" />}
                  <span className="lc-msg">{c.message}</span>
                  <span className="lc-from">— {content.from}</span>
                </span>
              </span>
            </button>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
