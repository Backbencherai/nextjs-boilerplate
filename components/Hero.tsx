"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { pathOf } from "@/lib/guides";
import { sports } from "@/lib/sports";
import { useSky } from "@/lib/sky";
import { ChatButton } from "./Chat";
import { Poster } from "./Poster";

const CourtScene = dynamic(() => import("./CourtScene").then((m) => m.CourtScene), { ssr: false, loading: () => <div className="hero-scene"><Poster sport={sports[0]} eager /></div> });

export function Hero() {
  const [i, setI] = useState(0);
  const [night, setNight] = useState(true);
  const [plan, setPlan] = useState(false);
  const [flat, setFlat] = useState(false);
  const touched = useRef(false);
  const overhead = useRef(0);
  const wrap = useRef<HTMLElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const sport = sports[i];
  useSky(night || flat);

  useEffect(() => {
    const on = () => {
      const r = wrap.current!.getBoundingClientRect(), room = r.height - innerHeight;
      const p = room > 100 ? -r.top / room : 0;
      overhead.current = Math.min(1, Math.max(0, (p - 0.08) / 0.6));
      setPlan(p > 0.42);
    };
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);

  // Moves on to the next sport after each passage of play, until the visitor picks one.
  const played = useCallback(() => {
    if (!touched.current && scrollY < 80) setI((n) => (n + 1) % sports.length);
  }, []);
  useEffect(() => {
    const box = tabs.current!, b = box.children[i] as HTMLElement, left = b.offsetLeft - box.clientWidth / 2 + b.clientWidth / 2;
    try { box.scrollTo({ left, behavior: "smooth" }); } catch { box.scrollLeft = left; }
  }, [i]);

  return (
    <section className="hero" ref={wrap} data-night={night || flat} data-plan={plan} data-flat={flat}>
      <div className="hero-pin" onPointerDown={() => { touched.current = true; }}>
        <CourtScene sport={sport} night={night} overhead={overhead} onPlayed={played} onFlat={setFlat} eager className="hero-scene" />
        <div className="hero-copy">
          <h1 aria-label="We build where India plays.">{"We build where India plays.".split(" ").map((w, n) => <span key={n} aria-hidden="true"><span style={{ animationDelay: `${n * 80}ms` }}>{w} </span></span>)}</h1>
          <p>Sports court, turf, arena and clubhouse construction across India. One team from the first site visit to opening day, and after it.</p>
          <div className="row">
            <ChatButton className="btn ball">Start a project</ChatButton>
            <a className="btn ghost" href="#planner">See what fits your plot</a>
          </div>
        </div>
        <div className="hero-plan" aria-hidden={!plan}>
          <h2>{sport.name}</h2>
          <dl>{sport.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <Link href={pathOf(sport.slug)} tabIndex={plan ? 0 : -1}>Full {sport.name.toLowerCase()} guide</Link>
        </div>
        <div className="hero-bar">
          <p className="bug"><b>{flat ? "Our courts" : "Live 3D"}</b><span>{sport.name}</span><span>{sport.size[0]} × {sport.size[1]} m</span></p>
          <div className="tabs" ref={tabs} role="group" aria-label="Choose a sport">
            {sports.map((s, n) => (
              <button key={s.slug} aria-pressed={n === i} onClick={() => { touched.current = true; setI(n); }}>{s.name}</button>
            ))}
          </div>
          {!flat && <button className="lights" role="switch" aria-checked={night} onClick={() => setNight(!night)}><i /> Floodlights</button>}
        </div>
      </div>
    </section>
  );
}
