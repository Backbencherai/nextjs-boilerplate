"use client";

import { useEffect, useRef } from "react";
import { book, full, us, type Page } from "../content";
import { ratio } from "../data/ratio";
import { openPhoto } from "../lib/events";
import { gsap } from "../lib/gsap";
import { sfx } from "../lib/sfx";
import { Doodle, Kicker, Tape } from "./ui";

/* A little book whose pages turn as you scroll. On a phone the view pans
   from page to page so every side can be read. */

const photos = book.flatMap((l) => [l.front.photo, l.back.photo]).filter(Boolean) as string[];

function Face({ page, n }: { page: Page; n: number }) {
  if (page.kind === "cover")
    return (
      <div className="pg pg-cover">
        <div className="cover-label">
          <span className="hand">{page.note}</span>
          <b>{us.monogram}</b>
          <small>
            {us.him} & {us.her}
          </small>
        </div>
        <span className="cover-sticker" aria-hidden>
          ♡
        </span>
        <span className="cover-band" aria-hidden />
      </div>
    );
  if (page.kind === "inside")
    return (
      <div className="pg pg-inside">
        <p className="hand">{page.note}</p>
        <Doodle name="heart" className="pg-doodle" />
      </div>
    );
  if (page.kind === "end")
    return (
      <div className="pg pg-end">
        <p className="hand big">to be continued…</p>
        <p className="hand">we have so many pages left</p>
        <Doodle name="loop" className="pg-doodle" />
      </div>
    );
  const r = Math.min(1.35, Math.max(0.72, ratio[page.photo!] ?? 0.8));
  return (
    <div className="pg">
      <button className="pg-photo" style={{ "--r": r } as React.CSSProperties} onClick={() => openPhoto(page.photo!, photos)} data-cursor="look closer">
        <Tape kind={n} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={full(page.photo!)} alt={page.note} loading="lazy" draggable={false} />
      </button>
      <p className="hand pg-note">{page.note}</p>
      <span className="pg-no">{n}</span>
    </div>
  );
}

export default function Book() {
  const root = useRef<HTMLElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const bk = bookRef.current!;
    const leaves = gsap.utils.toArray<HTMLElement>(".leaf", el);
    const n = leaves.length;
    const P = () => bk.offsetWidth / 2;
    const turned = leaves.map(() => false);

    // pages that have turned stack on the left, the newest on top
    const order = () =>
      leaves.forEach((leaf, i) => {
        const rot = Number(gsap.getProperty(leaf, "rotationY"));
        const over = rot < -90;
        if (over !== turned[i]) {
          turned[i] = over;
          sfx.page();
        }
        leaf.style.zIndex = String(over ? 100 + i : 50 - i);
        const p = Math.min(1, Math.abs(rot) / 180);
        leaf.style.setProperty("--sh", String(Math.sin(p * Math.PI) * 0.32));
      });

    const mm = gsap.matchMedia();
    mm.add({ wide: "(min-width: 760px)", narrow: "(max-width: 759px)" }, (c) => {
      const { wide } = c.conditions as { wide: boolean };
      const steps = wide ? n * 0.9 + 0.4 : n * 1.6;
      const tl = gsap.timeline({
        defaults: { ease: "power1.inOut" },
        onUpdate: order,
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: () => "+=" + window.innerHeight * steps,
          pin: true,
          scrub: 0.7,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
      if (wide) {
        // the closed book sits centred, opens into a spread, then pages turn
        tl.fromTo(bk, { x: () => -P() / 2 }, { x: 0, duration: 0.6, ease: "power2.inOut" }, 0);
        leaves.forEach((leaf, i) => tl.to(leaf, { rotationY: -180, duration: 1 }, i === 0 ? 0 : 0.4 + i * 1.05));
      } else {
        // one page at a time: turn, read the back, then the next front
        let t = 0;
        leaves.forEach((leaf, i) => {
          tl.to(leaf, { rotationY: -180, duration: 1 }, t);
          if (i === 0) tl.fromTo(bk, { x: () => -P() / 2 }, { x: () => P() / 2, duration: 1, ease: "power2.inOut" }, t);
          else tl.to(bk, { x: () => P() / 2, duration: 1, ease: "power2.inOut" }, t);
          t += 1.35;
          // slide over to the next right-hand page (after the last leaf: the inside of the back cover)
          tl.to(bk, { x: () => -P() / 2, duration: 0.7, ease: "power2.inOut" }, t);
          t += 0.95;
        });
      }
      tl.to({}, { duration: 0.3 });
      order();
    });

    const ctx = gsap.context(() => {
      gsap.from(".bk-head > *", { y: 40, opacity: 0, stagger: 0.1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 70%" } });
      gsap.from(bk, { y: 120, rotation: -6, opacity: 0, duration: 1.3, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 60%" } });
    }, el);
    return () => {
      ctx.revert();
      mm.revert();
    };
  }, []);

  return (
    <section className="bookwrap" id="book" ref={root}>
      <div className="bk-head">
        <Kicker>chapter four</Kicker>
        <h2 className="display">
          our little <em>book</em>
        </h2>
        <p className="hand bk-hint">(keep scrolling, the pages turn themselves)</p>
      </div>
      <div className="bk-stage">
        <div className="book" ref={bookRef}>
          <div className="bk-board">
            <div className="pg pg-board">
              <p className="hand">the end…</p>
              <p className="hand small">just kidding. there is no end with you ♡</p>
            </div>
          </div>
          {book.map((leaf, i) => (
            <div className="leaf" key={i} style={{ zIndex: 50 - i }}>
              <div className="face front">
                <Face page={leaf.front} n={i * 2} />
                <span className="shade" />
              </div>
              <div className="face back">
                <Face page={leaf.back} n={i * 2 + 1} />
                <span className="shade" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
