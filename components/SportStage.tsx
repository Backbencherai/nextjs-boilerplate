"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { useSky } from "@/lib/sky";
import { nightShots, type Sport } from "@/lib/sports";
import { Poster } from "./Poster";

const CourtScene = dynamic(() => import("./CourtScene").then((m) => m.CourtScene), { ssr: false });

export function SportStage({ sport, children }: { sport: Sport; children: React.ReactNode }) {
  // Starts in the light the picture was taken in, so the live view takes over without a jump.
  const [night, setNight] = useState(nightShots.has(sport.slug));
  const [plan, setPlan] = useState(false);
  const [flat, setFlat] = useState(false);
  const overhead = useRef(0);
  useSky(night);
  return (
    <section className="hero stage" data-night={night} data-plan={plan} data-flat={flat}>
      <div className="hero-pin">
        <Poster sport={sport} eager />
        <CourtScene sport={sport} night={night} overhead={overhead} onFlat={setFlat} eager fallback={<></>} className="hero-scene" />
        <div className="hero-copy">{children}</div>
        <div className="hero-bar">
          <p className="bug"><b>{flat ? "To scale" : "Live 3D"}</b><span>{sport.name}</span><span>{sport.size[0]} × {sport.size[1]} m</span></p>
          {!flat && <>
            <button className="lights" role="switch" aria-checked={plan} onClick={() => { overhead.current = plan ? 0 : 1; setPlan(!plan); dispatchEvent(new Event("scroll")); }}><i /> From above</button>
            <button className="lights" role="switch" aria-checked={night} onClick={() => setNight(!night)}><i /> Floodlights</button>
          </>}
        </div>
      </div>
    </section>
  );
}
