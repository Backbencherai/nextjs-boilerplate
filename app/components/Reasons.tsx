"use client";

import { content } from "../content";
import Photo from "./Photo";

/* Pinned: each scroll step reveals one reason with its photo */
export default function Reasons() {
  const n = content.reasons.length;
  return (
    <section className="reasons wine" id="reasons">
      <div className="reasons-pin">
        <div className="reasons-stage">
          {content.reasons.map((r, i) => (
            <div className="reason" key={i}>
              <div className="reason-photo">
                <Photo src={r.photo} alt="" />
              </div>
              <div className="reason-copy">
                <p className="kicker">
                  Reason {i + 1} of {n}
                </p>
                <p className="reason-text">{r.text}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="reasons-bar" aria-hidden>
          <i />
        </div>
      </div>
    </section>
  );
}
