"use client";

import { useEffect, useRef, useState } from "react";
import { full, hero, loaderFlicker, site, thumb } from "../content";
import { assetNow, loadImage } from "../lib/asset";
import { enter, reveal } from "../lib/events";
import { gsap, reduced } from "../lib/gsap";

/* A dark room with a small window of flickering photos and a counter.
   On "Enter" the window opens until it becomes the hero photograph. */
export default function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const win = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);
  const [gone, setGone] = useState(false);
  const flick = useRef(0);
  const heroSrc = useRef("");

  // load the first photos, count to 100, flicker the window
  useEffect(() => {
    const tall = window.matchMedia("(max-aspect-ratio: 1/1)").matches;
    heroSrc.current = full(tall ? hero.tall : hero.wide);
    const list = [heroSrc.current, ...loaderFlicker.map(thumb)];
    let loaded = 0;
    const state = { p: 0 };
    const target = { v: 0 };
    list.forEach((u) =>
      loadImage(u)
        .catch(() => null)
        .then(() => {
          loaded += 1;
          target.v = loaded / list.length;
        })
    );

    const minTime = reduced() ? 0.6 : 2.4;
    const t0 = performance.now();
    let raf = 0;
    const step = () => {
      const time = (performance.now() - t0) / 1000;
      const goal = Math.min(target.v, time / minTime);
      state.p += (goal - state.p) * 0.08 + 0.0015;
      state.p = Math.min(state.p, goal);
      if (count.current) count.current.textContent = String(Math.round(state.p * 100)).padStart(3, "0");
      if (state.p >= 0.999) {
        if (count.current) count.current.textContent = "100";
        setReady(true);
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);

    let i = 0;
    flick.current = window.setInterval(() => {
      i = (i + 1) % loaderFlicker.length;
      if (img.current) img.current.src = assetNow(thumb(loaderFlicker[i]));
    }, 150);

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(flick.current);
    };
  }, []);

  // buttons in
  useEffect(() => {
    if (!ready || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(".ld-enter > *", { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, stagger: 0.08, ease: "expo.out" });
    }, root);
    return () => ctx.revert();
  }, [ready]);

  const go = (quiet: boolean) => {
    if (!root.current || !win.current) return;
    enter(quiet); // in the tap, so the song is allowed to start
    clearInterval(flick.current);
    if (img.current) img.current.src = assetNow(heroSrc.current);
    const fast = reduced();
    const tl = gsap.timeline({
      onComplete: () => {
        reveal();
        setGone(true);
      },
    });
    tl.to(".ld-enter, .ld-meta, .ld-count, .ld-mark", { opacity: 0, y: -12, duration: 0.45, ease: "power2.in" }, 0)
      .to(
        win.current,
        {
          width: window.innerWidth,
          height: window.innerHeight,
          borderRadius: 0,
          duration: fast ? 0.5 : 1.45,
          ease: "expo.inOut",
        },
        fast ? 0.1 : 0.35
      )
      .fromTo(img.current, { scale: 1.25 }, { scale: 1.04, duration: fast ? 0.5 : 1.45, ease: "expo.inOut" }, "<");
  };

  if (gone) return null;

  return (
    <div className="loader" ref={root} aria-label="Loading">
      <p className="ld-mark">
        {site.name}
        <sup>©</sup>
      </p>
      <p className="ld-meta">
        <span>(A love story, in motion)</span>
        <span>
          {site.total.toLocaleString("en-US")} times · {site.languages} languages · 71 photographs
        </span>
      </p>
      <div className="ld-win" ref={win}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={img} src={thumb(loaderFlicker[0])} alt="" />
      </div>
      <p className="ld-count">
        <span ref={count}>000</span>
      </p>
      <div className={`ld-enter ${ready ? "on" : ""}`} aria-hidden={!ready}>
        <button className="pill pill-light" onClick={() => go(false)} data-cursor="Enter" disabled={!ready}>
          <span className="dot" /> Enter with sound
        </button>
        <button className="ld-quiet" onClick={() => go(true)} disabled={!ready}>
          or enter quietly
        </button>
      </div>
    </div>
  );
}
