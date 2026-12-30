"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const what = "main h2, .stages li, .clients li, .play figure, .sizes tbody tr";

/** Newer browsers tie these entrances to the scroll in CSS alone. For the rest, each piece moves in once, as it is reached. */
export function Reveal() {
  const path = usePathname();
  useEffect(() => {
    if (!("IntersectionObserver" in window) || !Element.prototype.animate || CSS.supports("animation-timeline: view()") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      e.target.animate([{ opacity: 0, transform: "translateY(3rem)" }, { opacity: 1, transform: "none" }], { duration: 750, easing: "cubic-bezier(.2,.8,.2,1)" });
    }));
    document.querySelectorAll(what).forEach((e) => { if (e.getBoundingClientRect().top > innerHeight && !e.closest(".hero, .build")) io.observe(e); });
    return () => io.disconnect();
  }, [path]);
  return null;
}
