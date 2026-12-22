"use client";

import { useEffect, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { bumpBadges } from "../os/badges";
import { useOS } from "../os/store";
import { useWide } from "../os/size";
import { G } from "../os/icons";
import { openWhen, us } from "../content";
import { gsap, reduced } from "../lib/gsap";
import { sfx } from "../lib/sfx";
import { Sheet } from "./Sheet";
import { useLocal } from "./ui";

/* Mail: six letters from Adarsh, each one sealed until the moment it is for */
export default function Mail({ params, nonce }: AppProps) {
  const wide = useWide();
  const [read, setRead] = useLocal<number[]>("dos-mail-read", []);
  const [sel, setSel] = useState<number | null>(wide ? 0 : null);

  useEffect(() => {
    if (typeof params?.letter === "number" && openWhen[params.letter]) setSel(params.letter);
  }, [nonce, params?.letter]);

  const markRead = (k: number) => {
    if (read.includes(k)) return;
    setRead([...read, k]);
    window.setTimeout(bumpBadges, 0);
  };
  const unread = openWhen.length - read.length;

  const list = (
    <ul className="ml-list" role="list">
      {openWhen.map((l, k) => (
        <li key={l.when}>
          <button className={`ml-item ${sel === k ? "on" : ""} ${read.includes(k) ? "" : "new"}`} onClick={() => (sfx.tap(), setSel(k))} aria-current={sel === k}>
            <Envelope k={k} open={read.includes(k)} />
            <span className="ml-row">
              <b>{us.from}</b>
              <small>Today</small>
            </span>
            <span className="ml-subj">Open when {l.when}</span>
            <span className="ml-prev">{read.includes(k) ? l.note[0] : "Sealed until it’s time ♥"}</span>
          </button>
        </li>
      ))}
    </ul>
  );

  // the page takes a breath of colour from the letter's own paper
  const tint = { "--e1": PAPER[(sel ?? 0) % PAPER.length][0], "--e2": PAPER[(sel ?? 0) % PAPER.length][1], "--e3": PAPER[(sel ?? 0) % PAPER.length][2] } as React.CSSProperties;
  const reader = sel !== null && <Letter k={sel} key={sel} opened={read.includes(sel)} onOpen={() => markRead(sel)} />;

  if (wide)
    return (
      <div className="app ml-app wide">
        <aside className="ml-side">
          <div className="ml-side-head">
            <h1>Inbox</h1>
            <small>{unread ? `${unread} unopened` : "all opened ♥"}</small>
          </div>
          {list}
        </aside>
        <main className="ml-main" style={tint}>
          {reader}
        </main>
      </div>
    );

  return (
    <div className={`app ml-app ${sel !== null ? "reading" : ""}`} style={tint}>
      {sel !== null ? (
        <>
          <header className="app-head small">
            <button className="back" onClick={() => setSel(null)} aria-label="Back to Inbox">
              <G n="back" />
              <span>Inbox</span>
            </button>
          </header>
          <div className="app-body ml-main" key="letter">
            {reader}
          </div>
        </>
      ) : (
        <>
          <header className="app-head">
            <div className="head-txt">
              <h1 className="app-title">Inbox</h1>
              <p className="app-sub">{unread ? `${unread} letters still sealed` : "every letter opened ♥"}</p>
            </div>
          </header>
          <div className="app-body" key="list">
            {list}
          </div>
        </>
      )}
    </div>
  );
}

/* pale paper, a different colour for every letter: body, flap, folds */
const PAPER = [
  ["#ffd9e2", "#ffc6d3", "#eda3b6"],
  ["#ddd9ff", "#ccc6ff", "#a9a0ea"],
  ["#d5e8ff", "#bedbff", "#92b9ea"],
  ["#ffe2cd", "#ffd1b0", "#eaa97c"],
  ["#fff0bf", "#ffe59a", "#e2bd57"],
  ["#d3f2e2", "#bbe8d1", "#8bcbac"],
];
const HEART = "M0 4.3S-4.4 1.6-4.4-1.5A2.5 2.5 0 0 1 0-2.7 2.5 2.5 0 0 1 4.4-1.5C4.4 1.6 0 4.3 0 4.3z";

function Envelope({ k, open }: { k: number; open: boolean }) {
  const [body, flap, fold] = PAPER[k % PAPER.length];
  return (
    <svg className={`ml-ic ${open ? "open" : ""}`} viewBox="0 0 56 48" role={open ? undefined : "img"} aria-label={open ? undefined : "still sealed"} aria-hidden={open || undefined}>
      {open ? (
        <>
          <path d="M3 21 26 3.5q2-1.5 4 0L53 21z" fill={fold} />
          <rect x="8" y="8" width="40" height="30" rx="2.5" fill="#fffdf9" />
          <path d="M14 15h28M14 20h22" stroke="#efc3cd" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M2 20 28 35 54 20v21a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5z" fill={body} />
          <path d="M3.5 44.5 23 32M52.5 44.5 33 32" stroke={fold} strokeWidth="1" />
        </>
      ) : (
        <>
          <rect x="2" y="9" width="52" height="37" rx="5" fill={body} />
          <path d="M3.5 44.5 23 28M52.5 44.5 33 28" stroke={fold} strokeWidth="1" />
          <path d="M3 11.5 25.5 29q2.5 2 5 0L53 11.5Q51.5 9 49 9H7q-2.5 0-4 2.5z" fill={flap} stroke={fold} strokeWidth=".8" strokeLinejoin="round" />
          <g transform="translate(28 28)">
            <circle r="7.8" fill="#c61f45" />
            <circle r="6.3" fill="#dd3a5f" />
            <path d={HEART} fill="#ffe3e9" />
          </g>
        </>
      )}
    </svg>
  );
}

function Letter({ k, opened, onOpen }: { k: number; opened: boolean; onOpen: () => void }) {
  const os = useOS();
  const l = openWhen[k];
  const [open, setOpen] = useState(opened);
  // she broke the seal just now: it counts as read at once, but it still has to be written
  const [fresh] = useState(!opened);
  const env = useRef<HTMLDivElement>(null);

  const unseal = () => {
    const el = env.current;
    sfx.crack(true);
    const done = () => {
      setOpen(true);
      onOpen();
    };
    if (!el || reduced()) return done();
    const tl = gsap.timeline({ onComplete: done });
    tl.to(el.querySelector(".ml-seal"), { scale: 1.3, opacity: 0, duration: 0.3, ease: "power2.in" })
      // the words above make room for the flap
      .to(el.parentElement!.querySelectorAll(".ml-for, .ml-when"), { opacity: 0, y: -12, duration: 0.25, ease: "power2.in" }, 0)
      .to(el.querySelector(".ml-flap"), { rotateX: 180, duration: 0.55, ease: "power2.inOut" }, "-=0.05")
      .set(el.querySelector(".ml-flap"), { zIndex: 0 })
      .to(el.querySelector(".ml-paper"), { yPercent: -62, duration: 0.6, ease: "power3.out" })
      .to(el, { opacity: 0, y: 30, duration: 0.35, ease: "power2.in" }, "+=0.15");
  };

  if (!open)
    return (
      <div className="ml-sealed">
        <p className="ml-for">a letter for when</p>
        <h2 className="ml-when hand">{l.when}</h2>
        <div className="ml-env" ref={env}>
          <div className="ml-back" />
          <div className="ml-paper" />
          <div className="ml-front">
            <span className="hand">for {us.her}</span>
          </div>
          <div className="ml-flap" />
          <button className="ml-seal" onClick={unseal} aria-label={`Open the letter for when ${l.when}`}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M12 19s-6.5-4-6.5-8.6A3.7 3.7 0 0 1 12 8.3a3.7 3.7 0 0 1 6.5 2.1C18.5 15 12 19 12 19z" />
            </svg>
          </button>
        </div>
        <button className="btn" onClick={unseal}>
          Break the seal
        </button>
      </div>
    );

  return (
    <article className="ml-letter">
      <header className="ml-head">
        <span className="ml-av">A</span>
        <div>
          <b>{us.from}</b>
          <small>to {us.her} · Today</small>
        </div>
      </header>
      <h2 className="ml-title">Open when {l.when}</h2>
      <Sheet hi="Dewuuu," lines={l.note} from={`${us.from} ♥`} photo={l.photo} fresh={fresh} />
      <div className="ltr-acts">
        <button className="btn tint" onClick={(e) => os.open("messages", { draft: `just opened your letter for when ${l.when} 🥹 ` }, e.currentTarget)}>
          <G n="send" /> Reply
        </button>
      </div>
    </article>
  );
}
