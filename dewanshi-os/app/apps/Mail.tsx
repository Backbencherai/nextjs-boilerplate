"use client";

import { useEffect, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { bumpBadges } from "../os/badges";
import { useOS } from "../os/store";
import { G } from "../os/icons";
import { openWhen, thumb, us } from "../content";
import { gsap, reduced } from "../lib/gsap";
import { sfx } from "../lib/sfx";
import { useLocal } from "./ui";

/* Mail: six letters from Adarsh, each one sealed until the moment it is for */
export default function Mail({ params, nonce }: AppProps) {
  const os = useOS();
  const wide = os.mode === "desktop";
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
            <span className="ml-dot" aria-label={read.includes(k) ? undefined : "unopened"} />
            <span className="ml-row">
              <b>{us.from}</b>
              <small>Today</small>
            </span>
            <span className="ml-subj">Open when {l.when}</span>
            <span className="ml-prev">{read.includes(k) ? l.note[0] : "Sealed. Open it when it’s time ♥"}</span>
          </button>
        </li>
      ))}
    </ul>
  );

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
        <main className="ml-main">{reader}</main>
      </div>
    );

  return (
    <div className="app ml-app">
      {sel !== null ? (
        <>
          <header className="app-head small">
            <button className="back" onClick={() => setSel(null)} aria-label="Back to Inbox">
              <G n="back" />
              <span>Inbox</span>
            </button>
          </header>
          <div className="app-body ml-main">{reader}</div>
        </>
      ) : (
        <>
          <header className="app-head">
            <div className="head-txt">
              <h1 className="app-title">Inbox</h1>
              <p className="app-sub">{unread ? `${unread} letters still sealed` : "every letter opened ♥"}</p>
            </div>
          </header>
          <div className="app-body">{list}</div>
        </>
      )}
    </div>
  );
}

function Letter({ k, opened, onOpen }: { k: number; opened: boolean; onOpen: () => void }) {
  const os = useOS();
  const l = openWhen[k];
  const [open, setOpen] = useState(opened);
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
      <figure className="ml-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumb(l.photo)} alt="" />
      </figure>
      {l.note.map((p, j) => (
        <p key={j} className="ml-p hand" style={{ "--k": j } as React.CSSProperties}>
          {p}
        </p>
      ))}
      <p className="ml-sig hand">— {us.from} ♥</p>
      <div className="ml-actions">
        <button className="btn tint" onClick={(e) => os.open("messages", { draft: `just opened your letter for when ${l.when} 🥹 ` }, e.currentTarget)}>
          <G n="send" /> Reply
        </button>
      </div>
    </article>
  );
}
