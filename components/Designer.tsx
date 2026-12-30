"use client";

import dynamic from "next/dynamic";
import { useMemo, useRef, useState } from "react";
import { getSport, sports } from "@/lib/sports";
import { useChat } from "./Chat";
import { CourtPlan } from "./CourtPlan";

const CourtScene = dynamic(() => import("./CourtScene").then((m) => m.CourtScene), { ssr: false });

/** Names a visitor can say back to us, with their screen colours. */
const tones = [
  ["Tournament blue", "#1f5fb4"], ["Sky blue", "#4a9bd6"], ["Navy", "#1b2f5c"], ["Court green", "#2f7d57"], ["Forest green", "#1d4d3a"], ["Teal", "#1c8a86"],
  ["Purple", "#5b3f9a"], ["Terracotta", "#b5512f"], ["Brick red", "#97302b"], ["Orange", "#dd7a2b"], ["Sand", "#d3b178"], ["Grey", "#6f7a82"],
];
const looks = [["Classic", 0, 3], ["Night match", 2, 5], ["Sunset", 7, 2], ["Royal", 6, 1], ["Garden", 3, 10], ["Clay", 8, 10]] as const;
const list = ["pickleball", "tennis", "basketball", "badminton", "volleyball", "padel", "futsal", "handball", "kabaddi", "skating-rink"].map((s) => getSport(s)!).filter(Boolean);

export function Designer() {
  const [slug, setSlug] = useState("pickleball");
  const [court, setCourt] = useState(0);
  const [apron, setApron] = useState(3);
  const [night, setNight] = useState(false);
  const [plan, setPlan] = useState(false);
  const [flat, setFlat] = useState(false);
  const overhead = useRef(0);
  const show = useChat();
  const sport = list.find((s) => s.slug === slug) ?? sports[0];
  const paint = useMemo(() => ({ court: tones[court][1], apron: tones[apron][1] }), [court, apron]);
  const swatches = (label: string, on: number, set: (n: number) => void) => (
    <fieldset>
      <legend>{label} <b>{tones[on][0]}</b></legend>
      <div className="tones">{tones.map(([n, c], i) => <button key={n} type="button" aria-label={n} aria-pressed={i === on} title={n} style={{ backgroundColor: c }} onClick={() => set(i)} />)}</div>
    </fieldset>
  );
  return (
    <section className="designer" id="design">
      <div className="designer-view" data-night={night}>
        <CourtScene sport={sport} night={night} paint={paint} aside={false} overhead={overhead} onFlat={setFlat} className="hero-scene" fallback={<div className="poster"><CourtPlan sport={{ ...sport, colors: paint }} /></div>} />
        {!flat && (
          <div className="designer-bar">
            <button className="lights" role="switch" aria-checked={plan} onClick={() => { overhead.current = plan ? 0 : 1; setPlan(!plan); }}><i /> From above</button>
            <button className="lights" role="switch" aria-checked={night} onClick={() => setNight(!night)}><i /> Floodlights</button>
          </div>
        )}
      </div>
      <div className="designer-side">
        <h2>Design your court</h2>
        <p>Pick the sport and the colours. The game carries on while you paint.</p>
        <label className="pick">Sport
          <select value={slug} onChange={(e) => setSlug(e.target.value)}>{list.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</select>
        </label>
        {swatches("Playing area", court, setCourt)}
        {swatches("Surround", apron, setApron)}
        <fieldset>
          <legend>Ready-made looks</legend>
          <div className="looks">
            {looks.map(([n, a, b]) => (
              <button key={n} type="button" aria-pressed={a === court && b === apron} onClick={() => { setCourt(a); setApron(b); }}>
                <i style={{ background: `linear-gradient(115deg, ${tones[a][1]} 50%, ${tones[b][1]} 50%)` }} />{n}
              </button>
            ))}
          </div>
        </fieldset>
        <button className="btn" onClick={() => show({ sport: sport.name, colours: `${tones[court][0]} with ${tones[apron][0].toLowerCase()} surround` })}>Send us this design</button>
        <p className="hint">Screen colours are a guide. Ask us for the exact shades available.</p>
      </div>
    </section>
  );
}
