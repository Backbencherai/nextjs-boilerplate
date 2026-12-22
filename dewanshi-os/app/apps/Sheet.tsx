"use client";

import { Fragment, useState } from "react";
import { thumb } from "../content";
import { reduced } from "../lib/gsap";

/** how long the pen needs for one letter, in ms */
const PEN = 15;

/* a written letter: a ruled sheet of paper with a photo taped to it.
   a fresh one is written while she watches, word by word. a tap on the paper shows all of it */
export function Sheet({ hi, lines, sign, from, photo, fresh }: { hi: string; lines: string[]; sign?: string; from: string; photo: string; fresh: boolean }) {
  const [writing, setWriting] = useState(() => fresh && !reduced());

  let at = 450;
  const ink = (text: string) => {
    const words = text.split(" ").map((w, k) => {
      const style = { "--t": `${at}ms`, "--d": `${(w.length + 2) * PEN}ms` } as React.CSSProperties;
      at += (w.length + 1) * PEN;
      return (
        <Fragment key={k}>
          {k > 0 && " "}
          <span style={style}>{w}</span>
        </Fragment>
      );
    });
    at += 260; // the pen lifts off
    return words;
  };

  return (
    <div className="ltr-on">
      <div
        className={`ltr hand ${writing ? "writing" : ""}`}
        onClick={() => setWriting(false)}
        // the last word has dried
        onAnimationEnd={(e) => e.animationName === "ink" && (e.target as Element).matches(".ltr-from span:last-child") && setWriting(false)}
      >
        <figure className="ltr-pic">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumb(photo)} alt="" />
        </figure>
        <p className="ltr-hi">{ink(hi)}</p>
        {lines.map((l, k) => (
          <p key={k} className="ltr-p">
            {ink(l)}
          </p>
        ))}
        <div className="ltr-end">
          {sign && <p>{ink(sign)}</p>}
          <p className="ltr-from">{ink(from)}</p>
        </div>
      </div>
    </div>
  );
}
