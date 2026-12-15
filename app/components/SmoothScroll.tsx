"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { onBuilt, onFilm, setGlider } from "./events";

gsap.registerPlugin(ScrollTrigger);

/* Buttery smooth scrolling (Lenis) + all scroll-driven animations (GSAP ScrollTrigger) */
export default function SmoothScroll() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = new Lenis({ lerp: 0.09, anchors: { offset: 0 }, autoRaf: false });
    lenis.stop();
    setGlider(lenis);
    // the page is locked while the opening film plays, and handed over once the site has built itself
    const offBuilt = onBuilt(() => {
      lenis.start();
      ScrollTrigger.refresh();
    });
    const offFilm = onFilm(() => {
      lenis.scrollTo(0, { immediate: true, force: true });
      lenis.stop();
    });
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      // progress bar
      gsap.to(".progress i", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });

      if (reduce) return;

      // titles: letters fly in from everywhere and assemble as you scroll
      gsap.utils.toArray<HTMLElement>(".title.split").forEach((t) => {
        gsap.fromTo(
          t.querySelectorAll(".c"),
          {
            opacity: 0,
            x: () => gsap.utils.random(-180, 180),
            y: () => gsap.utils.random(-140, 140),
            rotate: () => gsap.utils.random(-120, 120),
            scale: () => gsap.utils.random(0.2, 2),
          },
          {
            opacity: 1,
            x: 0,
            y: 0,
            rotate: 0,
            scale: 1,
            ease: "power3.out",
            stagger: { each: 0.02, from: "random" },
            scrollTrigger: { trigger: t, start: "top 95%", end: "top 50%", scrub: 0.8 },
          }
        );
        // kicker and intro line slide in with it
        const head = t.parentElement;
        if (head) {
          gsap.from(head.querySelectorAll(":scope > .kicker, :scope > .lede"), {
            opacity: 0,
            y: 30,
            stagger: 0.1,
            ease: "none",
            scrollTrigger: { trigger: t, start: "top 95%", end: "top 55%", scrub: 0.8 },
          });
        }
      });

      // secret + say-it-back: the interactive objects drop in and settle
      gsap.from(".scratch", { y: 120, rotate: 8, scale: 0.85, opacity: 0, ease: "none", scrollTrigger: { trigger: ".secret", start: "top 90%", end: "top 30%", scrub: 0.8 } });
      gsap.from(".hold", { scale: 0.3, rotate: -25, opacity: 0, ease: "back.out(2)", scrollTrigger: { trigger: ".say", start: "top 80%", end: "top 35%", scrub: 0.8 } });

      // hero: flower window sinks back as you leave
      gsap.to(".hero-stage", {
        yPercent: 18,
        opacity: 0.2,
        ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
      });

      // story: line draws, numbers drift in
      gsap.utils.toArray<HTMLElement>(".step").forEach((el) => {
        gsap.from(el, { y: 60, opacity: 0, ease: "none", scrollTrigger: { trigger: el, start: "top 92%", end: "top 60%", scrub: true } });
        gsap.fromTo(el, { "--rule": 0 }, { "--rule": 1, ease: "none", scrollTrigger: { trigger: el, start: "top 85%", end: "top 45%", scrub: true } });
      });

      // language marquees respond to scroll
      gsap.utils.toArray<HTMLElement>(".marquee").forEach((m, i) => {
        gsap.fromTo(m, { x: i % 2 ? -200 : 200 }, { x: i % 2 ? 200 : -200, ease: "none", scrollTrigger: { trigger: ".marquees", start: "top bottom", end: "bottom top", scrub: true } });
      });
      gsap.from(".lang-row", { opacity: 0, y: 24, stagger: 0.03, duration: 0.6, ease: "power2.out", scrollTrigger: { trigger: ".lang-index", start: "top 85%" } });

      // love cards: deal out from a deck (big screens) / flip up one by one (phones)
      const cardsMM = gsap.matchMedia();
      cardsMM.add("(max-width: 699px)", () => {
        gsap.utils.toArray<HTMLElement>(".card-grid .love-card").forEach((c, i) => {
          gsap.from(c, { y: 80, rotate: i % 2 ? 8 : -8, opacity: 0, scrollTrigger: { trigger: c, start: "top 98%", end: "top 70%", scrub: 0.5 } });
        });
      });
      cardsMM.add("(min-width: 700px)", () => gsap.from(".card-grid .love-card", {
        x: (i, el: HTMLElement) => {
          const grid = document.querySelector(".card-grid")!.getBoundingClientRect();
          const r = el.getBoundingClientRect();
          return grid.left + grid.width / 2 - (r.left + r.width / 2);
        },
        y: 120,
        rotate: (i) => (i - 2.5) * 12,
        opacity: 0,
        ease: "power2.out",
        stagger: 0.08,
        scrollTrigger: { trigger: ".card-grid", start: "top 90%", end: "top 30%", scrub: 0.6 },
      }));

      // bouquet: rises and turns as you scroll
      gsap.from(".bq-wrap", { y: 160, rotate: -8, scale: 0.8, ease: "none", scrollTrigger: { trigger: ".bouquet", start: "top bottom", end: "center center", scrub: true } });

      // reasons: pinned, one reason per scroll step
      const reasons = gsap.utils.toArray<HTMLElement>(".reason");

      if (reasons.length) {
        gsap.set(reasons.slice(1), { autoAlpha: 0 });
        const tl = gsap.timeline({
          scrollTrigger: { trigger: ".reasons", start: "top top", end: `+=${reasons.length * 70}%`, scrub: 0.5, pin: ".reasons-pin" },
        });
        tl.fromTo(".reasons-bar i", { scaleX: 0 }, { scaleX: 1, ease: "none", duration: reasons.length }, 0);
        reasons.forEach((r, i) => {
          const photo = r.querySelector(".reason-photo img, .reason-photo .photo-ph");
          const words = r.querySelectorAll(".reason-copy > *");
          if (i === 0) {
            // first reason is already on screen when the pin starts; it builds as the section arrives
            gsap.set(r, { autoAlpha: 1 });
            gsap.timeline({ scrollTrigger: { trigger: ".reasons", start: "top 75%", end: "top top", scrub: 0.5 } })
              .fromTo(photo, { scale: 1.18 }, { scale: 1.06, ease: "none" }, 0)
              .fromTo(r.querySelector(".reason-photo"), { clipPath: "inset(14% 14% 14% 14%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "power2.out" }, 0)
              .fromTo(words, { y: 50, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, ease: "power2.out" }, 0.1);
            tl.to(r, { autoAlpha: 0, duration: 0.25 }, 0.8);
            return;
          }
          tl.to(r, { autoAlpha: 1, duration: 0.25 }, i)
            .fromTo(photo, { scale: 1.18 }, { scale: 1, duration: 1, ease: "none" }, i)
            .fromTo(r.querySelector(".reason-photo"), { clipPath: "inset(12% 12% 12% 12%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.45, ease: "power2.out" }, i)
            .fromTo(words, { y: 50, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.4, ease: "power2.out" }, i + 0.05);
          if (i < reasons.length - 1) tl.to(r, { autoAlpha: 0, duration: 0.25 }, i + 0.8);
        });
      }

      // memories: horizontal film strip on wide screens, floating grid on phones
      const mm = gsap.matchMedia();
      mm.add("(min-width: 800px)", () => {
        const track = document.querySelector<HTMLElement>(".film-track");
        if (!track) return;
        const dist = () => track.scrollWidth - window.innerWidth + 80;
        gsap.to(track, {
          x: () => -dist(),
          ease: "none",
          scrollTrigger: { trigger: ".gallery", start: "top top", end: () => `+=${dist()}`, scrub: 0.6, pin: true, invalidateOnRefresh: true },
        });
        gsap.utils.toArray<HTMLElement>(".film-track .polaroid").forEach((p, i) => {
          gsap.to(p, { y: i % 2 ? -30 : 30, ease: "none", scrollTrigger: { trigger: ".gallery", start: "top top", end: () => `+=${dist()}`, scrub: true } });
        });
      });
      mm.add("(max-width: 799px)", () => {
        gsap.utils.toArray<HTMLElement>(".film-track .polaroid").forEach((p, i) => {
          gsap.from(p, { y: 80, rotate: i % 2 ? 12 : -12, opacity: 0, scrollTrigger: { trigger: p, start: "top 95%", end: "top 60%", scrub: true } });
        });
      });

      // heart mosaic: every photo flies into place
      const cells = gsap.utils.toArray<HTMLElement>(".mosaic-cell");
      if (cells.length) {
        gsap.fromTo(
          cells,
          {
            x: () => gsap.utils.random(-600, 600),
            y: () => gsap.utils.random(-400, 400),
            rotate: () => gsap.utils.random(-180, 180),
            scale: 0,
            opacity: 0,
          },
          {
            x: 0,
            y: 0,
            rotate: 0,
            scale: 1,
            opacity: 1,
            ease: "power3.out",
            stagger: { each: 0.004, from: "center" },
            scrollTrigger: { trigger: ".mosaic", start: "top top", end: "+=120%", scrub: 0.8, pin: true },
          }
        );
      }

      // letter + finale
      gsap.from(".envelope-wrap", { y: 120, rotate: -4, opacity: 0, ease: "none", scrollTrigger: { trigger: ".letter", start: "top 85%", end: "top 25%", scrub: true } });
      gsap.from(".finale-num", { scale: 0.4, opacity: 0, letterSpacing: "0.3em", ease: "none", scrollTrigger: { trigger: ".finale", start: "top bottom", end: "center center", scrub: true } });

    });

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    const t = setTimeout(refresh, 1500);
    // when content changes height (show all languages, letter opens), re-measure pinned sections
    let lastH = document.body.scrollHeight;
    let debounce = 0;
    const heightWatch = new ResizeObserver(() => {
      const h = document.body.scrollHeight;
      if (Math.abs(h - lastH) < 4) return;
      lastH = h;
      clearTimeout(debounce);
      debounce = window.setTimeout(refresh, 250);
    });
    heightWatch.observe(document.body);

    return () => {
      offBuilt();
      offFilm();
      clearTimeout(t);
      clearTimeout(debounce);
      heightWatch.disconnect();
      window.removeEventListener("load", refresh);
      ctx.revert();
      gsap.ticker.remove(raf);
      setGlider(null);
      lenis.destroy();
    };
  }, []);

  return (
    <div className="progress" aria-hidden>
      <i />
    </div>
  );
}
