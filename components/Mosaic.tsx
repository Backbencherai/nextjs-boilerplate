"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { pathOf } from "@/lib/guides";
import type { Sport } from "@/lib/sports";
import { CourtPlan } from "./CourtPlan";

export function Mosaic({ list }: { list: Sport[] }) {
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.setAttribute("data-seen", ""); io.unobserve(e.target); }
    }), { threshold: 0.25 });
    for (const c of ref.current!.children) io.observe(c);
    return () => io.disconnect();
  }, [list]);
  return (
    <ul className="mosaic" ref={ref}>
      {list.map((s) => (
        <li key={s.slug} style={{ background: s.colors.apron }}>
          <Link href={pathOf(s.slug)}>
            <CourtPlan sport={s} />
            <span><b>{s.name}</b>{s.size[0]} × {s.size[1]} m</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
