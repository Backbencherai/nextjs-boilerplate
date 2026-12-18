"use client";

import { useEffect, useRef, useState } from "react";
import { ALL, thumb } from "../content";
import { openPhoto } from "../lib/events";
import { Draggable, gsap, touch } from "../lib/gsap";

/* An endless wall of every photo. Drag it any way (sideways on phones),
   throw it, and it keeps drifting. Tap a photo to open it. */

const COLS = 9;
const ROWS = 8; // 72 tiles for 71 photos: the wall repeats seamlessly

export default function Wall() {
  const root = useRef<HTMLElement>(null);
  const plane = useRef<HTMLDivElement>(null);
  const [hint, setHint] = useState(true);

  useEffect(() => {
    const el = root.current!;
    const tiles = gsap.utils.toArray<HTMLElement>(".wl-tile", el);
    const isTouch = touch();
    let tw = 0,
      th = 0,
      gap = 0,
      W = 0,
      H = 0;
    const measure = () => {
      const vw = window.innerWidth;
      tw = vw < 700 ? 132 : vw < 1200 ? 190 : 230;
      th = Math.round(tw * 1.32);
      gap = vw < 700 ? 12 : 22;
      W = COLS * (tw + gap);
      H = ROWS * (th + gap);
      tiles.forEach((t) => {
        t.style.width = tw + "px";
        t.style.height = th + "px";
      });
    };
    measure();

    const pos = { x: 0, y: 0 };
    const wrapX = (v: number) => gsap.utils.wrap(-(tw + gap), W - (tw + gap), v);
    const wrapY = (v: number) => gsap.utils.wrap(-(th + gap), H - (th + gap), v);
    const setters = tiles.map((t) => ({ x: gsap.quickSetter(t, "x", "px"), y: gsap.quickSetter(t, "y", "px") }));
    const layout = () => {
      for (let k = 0; k < tiles.length; k++) {
        const c = k % COLS;
        const r = Math.floor(k / COLS);
        const stagger = c % 2 ? (th + gap) * 0.5 : 0; // every other column sits half a tile lower
        setters[k].x(wrapX(c * (tw + gap) + pos.x));
        setters[k].y(wrapY(r * (th + gap) + pos.y + stagger));
      }
    };
    layout();

    // the proxy is what Draggable moves; the tiles follow it with wrap-around
    const proxy = document.createElement("div");
    let base = { x: 0, y: 0 };
    let start = { x: 0, y: 0 };
    const [drag] = Draggable.create(proxy, {
      trigger: plane.current,
      type: isTouch ? "x" : "x,y",
      inertia: true,
      allowNativeTouchScrolling: true,
      dragClickables: true,
      minimumMovement: 6,
      onPress() {
        start = { x: this.x, y: this.y };
        base = { x: pos.x, y: pos.y };
        el.classList.add("grabbing");
      },
      onDragStart() {
        setHint(false);
      },
      onDrag() {
        pos.x = base.x + (this.x - start.x);
        pos.y = base.y + (this.y - start.y);
        layout();
      },
      onThrowUpdate() {
        pos.x = base.x + (this.x - start.x);
        pos.y = base.y + (this.y - start.y);
        layout();
      },
      onRelease() {
        el.classList.remove("grabbing");
      },
      onClick(e: PointerEvent) {
        const t = (e.target as Element).closest<HTMLElement>(".wl-tile");
        if (t?.dataset.id) openPhoto(t.dataset.id);
      },
    });

    // gentle drift when nobody is touching it, only while it's on screen
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    const drift = () => {
      if (!visible || drag.isPressed || drag.isThrowing) return;
      pos.x -= 0.35;
      pos.y -= 0.18;
      layout();
    };
    gsap.ticker.add(drift);

    const onResize = () => {
      measure();
      layout();
    };
    window.addEventListener("resize", onResize);

    const ctx = gsap.context(() => {
      gsap.from(".wl-tile", { scale: 0.6, opacity: 0, duration: 1, stagger: { amount: 0.8, from: "center", grid: [ROWS, COLS] }, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 65%" } });
      gsap.from(".wl-card", { scale: 0.7, opacity: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 55%" } });
    }, el);

    return () => {
      ctx.revert();
      gsap.ticker.remove(drift);
      io.disconnect();
      drag.kill();
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const tiles = Array.from({ length: COLS * ROWS }, (_, k) => ALL[k % ALL.length]);
  return (
    <section className="wall" id="wall" ref={root}>
      <div className="wl-plane" ref={plane} data-cursor="Drag">
        {tiles.map((id, k) => (
          <div className="wl-tile" key={k} data-id={id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumb(id)} alt="" loading="lazy" draggable={false} />
          </div>
        ))}
      </div>
      <div className="wl-over">
        <p className="label">(07) The wall</p>
        <div className="wl-card">
          <h2 className="wl-title">
            All <em className="serif">of</em> it
          </h2>
          <p>{ALL.length} photographs · no order · all favourites</p>
        </div>
        <p className={`wl-hint ${hint ? "" : "off"}`}>
          <span className="only-touch">Swipe sideways · tap a photo</span>
          <span className="only-mouse">Drag anywhere · click a photo</span>
        </p>
      </div>
    </section>
  );
}
