"use client";

import { useState } from "react";
import { content } from "../content";
import Reveal from "./Reveal";
import Photo from "./Photo";

export default function Gallery() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section className="section gallery" id="memories">
      <Reveal>
        <p className="eyebrow">our memories</p>
        <h2 className="title">Pages of us</h2>
      </Reveal>
      <div className="polaroids">
        {content.photos.map((p, i) => (
          <Reveal key={i} delay={i * 80}>
            <button
              className="polaroid"
              style={{ ["--r" as string]: `${[-6, 4, -3, 7, -5, 3, -7, 5][i % 8]}deg` }}
              onClick={() => setOpen(i)}
            >
              <span className="tape" />
              <Photo src={p.src} alt={p.caption} className="pol-img" />
              <span className="pol-cap">{p.caption}</span>
            </button>
          </Reveal>
        ))}
      </div>
      {open !== null && (
        <div className="lightbox" onClick={() => setOpen(null)}>
          <div className="lb-inner" onClick={(e) => e.stopPropagation()}>
            <Photo src={content.photos[open].src} alt={content.photos[open].caption} className="lb-img" />
            <p>{content.photos[open].caption}</p>
            <div className="lb-nav">
              <button onClick={() => setOpen((open - 1 + content.photos.length) % content.photos.length)}>‹</button>
              <button onClick={() => setOpen(null)}>close</button>
              <button onClick={() => setOpen((open + 1) % content.photos.length)}>›</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
