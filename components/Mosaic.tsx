"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { pathOf } from "@/lib/guides";
import type { Sport } from "@/lib/sports";
import { CourtPlan } from "./CourtPlan";
import { Shot } from "./Shot";

/** Each court is first drawn as a plan, then built: the picture wipes in over the drawing. Pointing at one peels it back. */
export function Mosaic({ list, feature }: { list: Sport[]; feature?: boolean }) {
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const all = [...ref.current!.children];
    if (!("IntersectionObserver" in window)) { all.forEach((c) => c.setAttribute("data-seen", "")); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.setAttribute("data-seen", ""); io.unobserve(e.target); }
    }), { threshold: 0.3 });
    ref.current!.setAttribute("data-wait", "");
    all.forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [list]);
  return (
    <ul className="mosaic" data-feature={feature} ref={ref}>
      {list.map((s, i) => (
        <li key={s.slug}>
          <Link href={pathOf(s.slug)}>
            <CourtPlan sport={s} bare />
            <Shot slug={s.slug} sizes={feature && [0, 1, 5, 6].includes(i) ? "(min-width: 1000px) 58vw, 50vw" : "(min-width: 1000px) 34vw, 50vw"} />
            <span><b>{s.name}</b><i>{s.size[0]} × {s.size[1]} m</i></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
