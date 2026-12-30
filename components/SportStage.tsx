"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import type { Sport } from "@/lib/sports";

const CourtScene = dynamic(() => import("./CourtScene").then((m) => m.CourtScene), { ssr: false });

export function SportStage({ sport, children }: { sport: Sport; children: React.ReactNode }) {
  const [night, setNight] = useState(sport.setting === "Indoor");
  const [plan, setPlan] = useState(false);
  const overhead = useRef(0);
  return (
    <section className="hero stage" data-night={night} data-plan={plan}>
      <div className="hero-pin">
        <CourtScene sport={sport} night={night} overhead={overhead} className="hero-scene" />
        <div className="hero-copy">{children}</div>
        <div className="hero-bar">
          <button className="lights" role="switch" aria-checked={plan} onClick={() => { overhead.current = plan ? 0 : 1; setPlan(!plan); dispatchEvent(new Event("scroll")); }}><i /> View from above</button>
          <button className="lights" role="switch" aria-checked={night} onClick={() => setNight(!night)}><i /> Floodlights</button>
        </div>
      </div>
    </section>
  );
}
