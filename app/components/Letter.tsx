"use client";

import { useState } from "react";
import { content } from "../content";
import Reveal from "./Reveal";

export default function Letter() {
  const [open, setOpen] = useState(false);
  return (
    <section className="section letter" id="letter">
      <Reveal>
        <p className="eyebrow">one more thing</p>
        <h2 className="title">A letter for {content.to}</h2>
      </Reveal>
      <div className={`envelope-wrap ${open ? "open" : ""}`}>
        <button className="envelope" onClick={() => setOpen(true)} aria-label="Open the letter">
          <span className="env-back" />
          <span className="env-paper">
            {content.letter.map((p, i) => (
              <span key={i} className="env-p">
                {p}
              </span>
            ))}
            <span className="env-sign">
              {content.signoff},
              <br />
              {content.from} ♡
            </span>
          </span>
          <span className="env-front" />
          <span className="env-flap" />
          <span className="env-seal">♥</span>
        </button>
        {!open && <p className="env-hint">tap the seal to open</p>}
      </div>
    </section>
  );
}
