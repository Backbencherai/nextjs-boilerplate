"use client";

import { useEffect, useRef, useState } from "react";
import { canDraw, giveUp, useNear } from "@/lib/device";
import type { Layers, LayersView } from "@/lib/layers";
import { surfaces, type SurfaceKey } from "@/lib/sports";

const X = 6.4, Z = 4.4, K = 20;
const at = (x: number, y: number, z: number) => `${((x - z) * 0.866 * K).toFixed(1)},${((x + z) * 0.36 * K - y * K).toFixed(1)}`;

/** The same block of ground, drawn. It holds the place until the model runs, and stays wherever there is no 3D. */
function Drawn({ surface, active }: { surface: SurfaceKey; active: number }) {
  const { layers } = surfaces[surface], gap = 0.55, floor = layers.map((_, i) => layers.slice(0, i).reduce((s, l) => s + l.h + gap, 0));
  const top = (floor[floor.length - 1] + 0.8) * K;
  return (
    <svg viewBox={`-92 ${-top} 220 ${top + 88}`} aria-hidden="true">
      {layers.map((l, i) => {
        const a = floor[i], b = a + l.h;
        return (
          <g key={l.name} fill={l.color} data-on={i === active}>
            <polygon points={[at(0, b, 0), at(X, b, 0), at(X, b, Z), at(0, b, Z)].join(" ")} />
            <polygon points={[at(0, a, Z), at(X, a, Z), at(X, b, Z), at(0, b, Z)].join(" ")} />
            <polygon points={[at(X, a, 0), at(X, a, Z), at(X, b, Z), at(X, b, 0)].join(" ")} />
          </g>
        );
      })}
    </svg>
  );
}

/** A block cut out of the ground. `open` (0 to 1) lifts its layers apart. */
export function LayerScene({ surface, open, active, className }: { surface: SurfaceKey; open: React.RefObject<number>; active: number; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef<Layers>({ surface, active, open });
  live.current.active = active;
  live.current.surface = surface;
  const view = useRef<LayersView | null>(null);
  const near = useNear(host);
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (!near || !canDraw()) return;
    let gone = false;
    const close = () => { view.current?.stop(); view.current = null; setOn(false); };
    const fail = (why: unknown) => { if (!gone) { console.warn("3D view unavailable:", why); giveUp(); close(); } };
    import("@/lib/layers").then(({ openLayers }) => {
      if (gone) return;
      view.current = openLayers(host.current!, live.current, fail);
      setOn(true);
    }).catch(fail);
    return () => { gone = true; close(); };
  }, [near]);
  useEffect(() => view.current?.setSurface(surface), [surface]);

  return <div ref={host} className={className} data-live={on}><Drawn surface={surface} active={active} /></div>;
}
