"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { surfaces, type SurfaceKey } from "@/lib/sports";

const LayerScene = dynamic(() => import("./LayerScene").then((m) => m.LayerScene), { ssr: false });

/** Scrolling opens the ground and walks up through it, one layer at a time. */
export function BuildUp({ keys, title = "What’s under the game" }: { keys: SurfaceKey[]; title?: string }) {
  const [key, setKey] = useState(keys[0]);
  const [active, setActive] = useState(-1);
  const open = useRef(0);
  const wrap = useRef<HTMLElement>(null);
  const { layers, line } = surfaces[key];

  useEffect(() => {
    const on = () => {
      const r = wrap.current!.getBoundingClientRect();
      const p = -r.top / (r.height - innerHeight);
      open.current = Math.min(1, Math.max(0, p / 0.22));
      setActive(p < 0.14 ? -1 : Math.min(5, Math.floor((p - 0.14) / 0.14)));
    };
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);

  return (
    <section className="build" id="build-up" ref={wrap}>
      <div className="build-pin">
        <div className="build-head">
          <h2>{title}</h2>
          <p>{line}</p>
          {keys.length > 1 && (
            <div className="seg" role="group" aria-label="Surface">
              {keys.map((k) => <button key={k} aria-pressed={k === key} onClick={() => setKey(k)}>{surfaces[k].name}</button>)}
            </div>
          )}
        </div>
        <LayerScene surface={key} open={open} active={active} className="build-scene" />
        <ol className="layers" reversed>
          {layers.map((l, i) => ({ l, i })).reverse().map(({ l, i }) => (
            <li key={l.name} data-on={i === active} value={i + 1}>
              <h3>{l.name}</h3><span>{l.depth}</span>
              <p>{l.why}</p>
            </li>
          ))}
        </ol>
        <p className="fine">Typical build-up. Final depths follow the soil report and the standard you need.</p>
      </div>
    </section>
  );
}
