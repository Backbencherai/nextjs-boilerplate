"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { captions, openWhen, us } from "../content";
import { lockScroll } from "../lib/events";
import { gsap, reduced } from "../lib/gsap";
import { buzz } from "../lib/haptic";
import { sfx } from "../lib/sfx";
import { load, save } from "../lib/store";
import { Kicker, Polaroid } from "./ui";

/* Six sealed airmail envelopes for six kinds of days. Opening one cracks the
   seal, the letter slides out and its photo develops while she reads. The
   envelopes she has opened stay opened on this device. */

const KEY = "us-openwhen";

function Letter({ i, onClose }: { i: number; onClose: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [dev, setDev] = useState(false);
  const closing = useRef(false);
  const w = openWhen[i];

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    const el = root.current;
    if (!el || reduced()) return onClose();
    gsap.to(el.querySelector(".ow-letter"), { y: 50, rotation: 3, opacity: 0, duration: 0.35, ease: "power2.in" });
    gsap.to(el, { opacity: 0, duration: 0.4, delay: 0.1, onComplete: onClose });
  }, [onClose]);

  useLayoutEffect(() => {
    const el = root.current!;
    const q = gsap.utils.selector(el);
    lockScroll(true);
    document.documentElement.classList.add("modal");
    el.querySelector<HTMLButtonElement>(".ow-close")?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", key);
    let tl: gsap.core.Timeline | null = null;
    let t = 0;
    if (reduced()) {
      gsap.set(q(".ow-big"), { display: "none" });
      gsap.set(q(".ow-letter"), { opacity: 1 });
      t = window.setTimeout(() => setDev(true), 50);
    } else {
      tl = gsap.timeline();
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.3 })
        .fromTo(q(".ow-big"), { y: 80, scale: 0.85, rotation: -4, opacity: 0 }, { y: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.55, ease: "back.out(1.6)" }, 0.05)
        .to(q(".ow-big-seal"), { scale: 1.25, duration: 0.14, ease: "power1.out" })
        .call(() => {
          sfx.crack();
          buzz(14);
        })
        .to(q(".ow-big-seal"), { scale: 0.3, rotation: 40, opacity: 0, duration: 0.3, ease: "power2.in" })
        .to(q(".ow-big-flap"), { rotationX: 180, duration: 0.55, ease: "power2.inOut" }, "<0.05")
        .set(q(".ow-big-flap"), { zIndex: 0 }, ">-0.25")
        .to(q(".ow-big-paper"), { yPercent: -62, duration: 0.6, ease: "power3.out" }, ">-0.05")
        .to(q(".ow-big"), { y: "75vh", rotation: 5, opacity: 0, duration: 0.6, ease: "power3.in" }, ">0.1")
        .set(q(".ow-big"), { display: "none" })
        .fromTo(q(".ow-letter"), { y: 90, scale: 0.94, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.8, ease: "expo.out" }, "<-0.3")
        .fromTo(q(".ow-letter-in > *"), { y: 16, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.5, ease: "power2.out" }, "<0.1")
        .call(() => setDev(true), [], "<0.25");
    }
    return () => {
      window.removeEventListener("keydown", key);
      clearTimeout(t);
      tl?.kill();
      lockScroll(false);
      document.documentElement.classList.remove("modal");
    };
  }, [close]);

  return (
    <div className="ow-modal" ref={root} role="dialog" aria-modal="true" aria-label={`a letter: open when ${w.when}`} data-lenis-prevent>
      <div className="ow-scroll" onClick={(e) => e.target === e.currentTarget && close()}>
        <article className="ow-letter">
          <span className="tape tape-sky" aria-hidden />
          <div className="ow-letter-in">
            <p className="ow-l-kicker hand">open when…</p>
            <h3 className="ow-l-title display">{w.when}</h3>
            <div className="ow-l-body">
              <Polaroid id={w.photo} caption={captions[w.photo]} size="full" tape={2} className={`ow-l-photo ${dev ? "dev" : ""}`} />
              <div className="ow-l-text">
                {w.note.map((p, k) => (
                  <p key={k} className="hand">
                    {p}
                  </p>
                ))}
                <p className="ow-l-sign hand">— your {us.him} ♡</p>
              </div>
            </div>
          </div>
        </article>
      </div>
      <div className="ow-big" aria-hidden>
        <span className="ow-big-back" />
        <span className="ow-big-paper" />
        <span className="ow-big-pocket" />
        <span className="ow-big-flap" />
        <span className="ow-big-seal hand">A♥D</span>
      </div>
      <button className="lb-close ow-close hand" onClick={close} aria-label="Close the letter" data-cursor="close">
        close ×
      </button>
    </div>
  );
}

export default function OpenWhen() {
  const root = useRef<HTMLElement>(null);
  const last = useRef<HTMLButtonElement | null>(null);
  const [opened, setOpened] = useState<number[]>([]);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    const o = load<number[]>(KEY, []);
    if (Array.isArray(o)) setOpened(o.filter((i) => Number.isInteger(i) && i >= 0 && i < openWhen.length));
    const ctx = gsap.context(() => {
      gsap.from(".ow-head > *", { y: 40, opacity: 0, stagger: 0.1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: root.current, start: "top 70%" } });
      gsap.from(".ow-env", {
        y: 70,
        rotation: () => gsap.utils.random(-12, 12),
        opacity: 0,
        stagger: 0.08,
        duration: 0.9,
        ease: "back.out(1.4)",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: ".ow-grid", start: "top 80%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const choose = (i: number, el: HTMLButtonElement) => {
    last.current = el;
    sfx.page();
    setOpen(i);
    setOpened((o) => {
      if (o.includes(i)) return o;
      const next = [...o, i];
      save(KEY, next);
      return next;
    });
  };

  const onClose = useCallback(() => {
    setOpen(null);
    last.current?.focus({ preventScroll: true });
  }, []);

  const n = opened.length;
  return (
    <section className="openwhen" id="openwhen" ref={root}>
      <div className="ow-head">
        <Kicker>chapter twelve</Kicker>
        <h2 className="display">
          open <em>when…</em>
        </h2>
        <p className="ow-sub">six letters for six kinds of days. open the one you need, whenever you need it. they’ll be here.</p>
      </div>
      <ul className="ow-grid">
        {openWhen.map((w, i) => {
          const done = opened.includes(i);
          return (
            <li key={w.when}>
              <button className={`ow-env ${done ? "is-opened" : ""}`} onClick={(e) => choose(i, e.currentTarget)} data-cursor="open it" aria-label={`open when ${w.when}`}>
                <span className="ow-body">
                  <span className="ow-flap" aria-hidden />
                  <span className="ow-seal hand" aria-hidden>
                    A♥D
                  </span>
                  <span className="ow-label">
                    <span className="ow-small">open when</span>
                    <span className="ow-when hand">{w.when}</span>
                    <span className="ow-state">{done ? "opened ♡" : "sealed"}</span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="ow-count hand">
        {n === openWhen.length
          ? "all six opened. I’ll write you more ♡"
          : n
            ? `${n} of ${openWhen.length} opened. the others will wait for you.`
            : "no peeking. open one only when you need it. (okay, maybe one.)"}
      </p>
      {open !== null && createPortal(<Letter i={open} onClose={onClose} />, document.body)}
    </section>
  );
}
