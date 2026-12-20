"use client";

import { useEffect, useRef, useState } from "react";
import { booth, captions, thumb } from "../content";
import { assetNow } from "../lib/asset";
import { openPhoto } from "../lib/events";
import { gsap, reduced } from "../lib/gsap";
import { buzz } from "../lib/haptic";
import { sfx } from "../lib/sfx";
import { Kicker } from "./ui";

/* Our burst of selfies, played back like a live photo. Press the big button and
   the booth flashes and prints a fresh strip. */

const pick = (n: number) => [0, 1, 2, 3].map((k) => booth[(n * 3 + k * 2) % booth.length]);

export default function Booth() {
  const root = useRef<HTMLElement>(null);
  const [frame, setFrame] = useState(0);
  const [strips, setStrips] = useState<number[]>([0]);
  const count = useRef(0);
  const busy = useRef(false);
  const [cd, setCd] = useState(0);

  // stop-motion while it's on screen
  useEffect(() => {
    let id = 0;
    let dir = 1;
    let f = 0;
    const io = new IntersectionObserver(([e]) => {
      clearInterval(id);
      if (!e.isIntersecting) return;
      id = window.setInterval(() => {
        f += dir;
        if (f >= booth.length - 1 || f <= 0) dir *= -1;
        setFrame(f);
      }, 150);
    });
    io.observe(root.current!);
    const ctx = gsap.context(() => {
      gsap.from(".bo-head > *", { y: 40, opacity: 0, stagger: 0.1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: root.current, start: "top 70%" } });
      gsap.from(".bo-live", { rotation: -12, y: 80, opacity: 0, duration: 1.2, ease: "back.out(1.4)", scrollTrigger: { trigger: ".bo-live", start: "top 85%" } });
      gsap.from(".bo-machine", { rotation: 8, y: 80, opacity: 0, duration: 1.2, ease: "back.out(1.4)", scrollTrigger: { trigger: ".bo-machine", start: "top 85%" } });
    }, root);
    return () => {
      clearInterval(id);
      io.disconnect();
      ctx.revert();
    };
  }, []);

  // a new strip slides out of the slot
  useEffect(() => {
    if (strips.length < 2) return;
    const el = root.current!.querySelector<HTMLElement>(".bo-strip:last-child .bo-strip-in");
    if (el) gsap.fromTo(el, { yPercent: -100 }, { yPercent: 0, duration: 1.6, ease: "power1.inOut" });
  }, [strips]);

  const fire = () => {
    if (!root.current) return;
    const flash = root.current.querySelector(".bo-flash");
    gsap.fromTo(flash, { opacity: 1 }, { opacity: 0, duration: 0.7, ease: "power2.out" });
    sfx.shutter();
    buzz(18);
    count.current += 1;
    const n = count.current;
    setStrips((s) => [...s.slice(-3), n]);
  };

  // 3, 2, 1, flash
  const snap = () => {
    if (busy.current) return;
    busy.current = true;
    gsap.fromTo(".bo-button", { scale: 0.88 }, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.4)" });
    const step = reduced() ? 0.35 : 0.62;
    const tl = gsap.timeline({ onComplete: () => void (busy.current = false) });
    [3, 2, 1].forEach((k, j) =>
      tl.call(
        () => {
          setCd(k);
          sfx.beep();
        },
        [],
        j * step
      )
    );
    tl.call(
      () => {
        setCd(0);
        fire();
      },
      [],
      3 * step
    ).to({}, { duration: 0.4 });
  };

  const id = booth[frame];
  return (
    <section className="booth" id="booth" ref={root}>
      <div className="bo-head">
        <Kicker>chapter two</Kicker>
        <h2 className="display">
          the photo <em>booth</em>
        </h2>
        <p className="bo-sub">nine photos in four seconds. our favourite kind of chaos.</p>
      </div>
      <div className="bo-stage">
        <button className="bo-live" onClick={() => openPhoto(id, booth)} data-cursor="open">
          <span className="tape tape-dots" aria-hidden />
          <span className="bo-frame">
            {booth.map((b, k) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={b} src={thumb(b)} alt="" className={k === frame ? "on" : ""} draggable={false} />
            ))}
            <span className="bo-rec">● live</span>
            {cd > 0 && (
              <span className="bo-count" key={cd} aria-live="polite">
                {cd}
              </span>
            )}
          </span>
          <span className="bo-cap hand">{captions[id]}</span>
        </button>
        <div className="bo-machine">
          <div className="bo-body">
            <div className="bo-sign">
              <span>photo</span>
              <span>booth</span>
            </div>
            <button className="bo-button" onClick={snap} data-cursor="say cheese">
              <span>📸</span>
              {cd > 0 ? "smile!" : "take our photo"}
            </button>
            <div className="bo-slot" aria-hidden />
          </div>
          <div className="bo-tray">
            {strips.map((s, k) => (
              <div className="bo-strip" key={s} style={{ "--k": strips.length - 1 - k } as React.CSSProperties}>
                <div className="bo-strip-in">
                  {pick(s).map((p, j) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={j} src={s === 0 ? thumb(p) : assetNow(thumb(p))} alt="" draggable={false} />
                  ))}
                  <span className="hand">A ♥ D</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="bo-flash" aria-hidden />
    </section>
  );
}
