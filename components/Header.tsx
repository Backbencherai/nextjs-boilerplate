"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { site } from "@/lib/site";

/** Clear over the hero, solid once the page moves past it. */
export function Header() {
  const [solid, setSolid] = useState(false);
  const path = usePathname();
  useEffect(() => {
    const on = () => {
      const hero = document.querySelector(".hero");
      setSolid(!hero || hero.getBoundingClientRect().bottom < 64);
    };
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, [path]);
  return (
    <header className="top" data-solid={solid}>
      <Link href="/" className="mark">{site.name}</Link>
      <nav aria-label="Main">
        <Link href="/#sports">Sports</Link>
        <Link href="/#build-up">Surfaces</Link>
        <Link href="/#planner">Plot planner</Link>
        <Link href="/#contact">Contact</Link>
      </nav>
    </header>
  );
}
