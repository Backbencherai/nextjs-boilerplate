"use client";

import { useState } from "react";
import { content } from "../content";
import Title from "./Title";

export default function Letter() {
  const [open, setOpen] = useState(false);
  return (
    <section className="band wine letter" id="letter">
      <header className="sec-head">
        <p className="kicker">One more thing</p>
        <Title text="A letter for" accent={content.to} />
      </header>
      <div className={`envelope-wrap ${open ? "open" : ""}`}>
        <button className="envelope" data-cursor={open ? "" : "Open"} onClick={() => setOpen(true)} aria-label="Open the letter" aria-expanded={open}>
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
              {content.from}
            </span>
          </span>
          <span className="env-front" />
          <span className="env-flap" />
          <span className="env-seal" aria-hidden>
            <svg viewBox="0 0 32 29">
              <path d="M16 28.5S1 19.3 1 9.2C1 4.6 4.6 1 9 1c3 0 5.6 1.7 7 4.2C17.4 2.7 20 1 23 1c4.4 0 8 3.6 8 8.2 0 10.1-15 19.3-15 19.3z" />
            </svg>
          </span>
        </button>
        <p className="env-hint">{open ? "" : "Tap the wax seal to open it"}</p>
      </div>
    </section>
  );
}
