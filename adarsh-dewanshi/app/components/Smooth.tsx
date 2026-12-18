"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger, reduced } from "../lib/gsap";
import { isRevealed, setScroller } from "../lib/events";

/* Lenis drives the page and ScrollTrigger listens to it. The page stays
   still until the loader has opened onto the hero. */
export default function Smooth() {
  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    const lenis = new Lenis({ duration: 1.2, smoothWheel: !reduced(), wheelMultiplier: 0.95 });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    setScroller(lenis);
    if (!isRevealed()) lenis.stop();

    // fonts change line breaks; measure again once they are in
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    let rt = 0;
    const onResize = () => {
      clearTimeout(rt);
      rt = window.setTimeout(() => ScrollTrigger.refresh(), 250);
    };
    // phones resize on every toolbar show/hide; only width changes matter
    let w = window.innerWidth;
    const onWin = () => {
      if (window.innerWidth !== w) {
        w = window.innerWidth;
        onResize();
      }
    };
    window.addEventListener("resize", onWin);
    ScrollTrigger.config({ ignoreMobileResize: true });

    return () => {
      window.removeEventListener("resize", onWin);
      gsap.ticker.remove(tick);
      setScroller(null);
      lenis.destroy();
    };
  }, []);
  return null;
}
