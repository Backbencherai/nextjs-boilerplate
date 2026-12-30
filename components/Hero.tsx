"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { pathOf } from "@/lib/guides";
import { sports } from "@/lib/sports";
import { ChatButton } from "./Chat";

const CourtScene = dynamic(() => import("./CourtScene").then((m) => m.CourtScene), { ssr: false });

export function Hero() {
  const [i, setI] = useState(0);
  const [night, setNight] = useState(true);
  const [plan, setPlan] = useState(false);
  const touched = useRef(false);
  const overhead = useRef(0);
  const wrap = useRef<HTMLElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const sport = sports[i];

  useEffect(() => {
    const on = () => {
      const r = wrap.current!.getBoundingClientRect();
      const p = -r.top / (r.height - innerHeight);
      overhead.current = Math.min(1, Math.max(0, (p - 0.08) / 0.6));
      setPlan(p > 0.42);
    };
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);

  // Shows a few sports in turn until the visitor picks one.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      if (!touched.current && !document.hidden && scrollY < 80) setI((n) => (n + 1) % sports.length);
    }, 7000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const box = tabs.current!;
    const b = box.children[i] as HTMLElement;
    box.scrollTo({ left: b.offsetLeft - box.clientWidth / 2 + b.clientWidth / 2, behavior: "smooth" });
  }, [i]);

  return (
    <section className="hero" ref={wrap} data-night={night} data-plan={plan}>
      <div className="hero-pin" onPointerDown={() => { touched.current = true; }}>
        <CourtScene sport={sport} night={night} overhead={overhead} className="hero-scene" />
        <div className="hero-copy">
          <h1>We build where India plays.</h1>
          <p>Sports court, turf, arena and clubhouse construction across India. One team from the first site visit to opening day, and after it.</p>
          <div className="row">
            <ChatButton>Start a project</ChatButton>
            <a className="btn ghost" href="#planner">See what fits your plot</a>
          </div>
        </div>
        <div className="hero-plan" aria-hidden={!plan}>
          <h2>{sport.name}</h2>
          <dl>{sport.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <Link href={pathOf(sport.slug)} tabIndex={plan ? 0 : -1}>Full {sport.name.toLowerCase()} guide</Link>
        </div>
        <div className="hero-bar">
          <div className="tabs" ref={tabs} role="group" aria-label="Choose a sport">
            {sports.map((s, n) => (
              <button key={s.slug} aria-pressed={n === i} onClick={() => { touched.current = true; setI(n); }}>{s.name}</button>
            ))}
          </div>
          <button className="lights" role="switch" aria-checked={night} onClick={() => setNight(!night)}>
            <i /> Floodlights
          </button>
        </div>
      </div>
    </section>
  );
}
