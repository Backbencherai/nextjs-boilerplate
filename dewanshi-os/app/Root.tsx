"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import OS from "./os/OS";
import Made from "./make/Made";
import Maker from "./make/Maker";
import { pack, readSite, siteLink, tidy } from "./make/made";

/* One address, three things behind it. What comes after the # decides:
   nothing   DewanshiOS
   #make     only the place where people make a site for their own partner
   #for=…    a site somebody made there, opened by the person it is for   */

type Came = NonNullable<Awaited<ReturnType<typeof readSite>>>;
type View = { v: "os" } | { v: "make" } | { v: "wait" } | { v: "lost" } | { v: "made"; came: Came; key: string };

const useBefore = typeof window === "undefined" ? useEffect : useLayoutEffect;

export default function Root() {
  const [view, setView] = useState<View | null>(null);
  useBefore(() => {
    if (process.env.NODE_ENV !== "production") (window as unknown as { __made?: unknown }).__made = { pack, siteLink, tidy };
    let turn = 0;
    const look = (first: boolean) => {
      const h = location.hash;
      const mine = ++turn;
      if (h === "#make") return setView({ v: "make" });
      if (h.startsWith("#for=")) {
        setView({ v: "wait" });
        void readSite(h).then((came) => mine === turn && setView(came ? { v: "made", came, key: h } : { v: "lost" }));
        return;
      }
      // the shell looks after its own links, and it stays on when its address changes
      if (first || h === "") setView((v) => (v?.v === "os" ? v : { v: "os" }));
      else if (!document.querySelector(".os")) setView({ v: "os" });
    };
    look(true);
    const on = () => look(false);
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  const make = () => {
    location.hash = "make";
    window.scrollTo(0, 0);
  };
  if (!view || view.v === "wait") return <div className="rt-wait" aria-hidden />;
  if (view.v === "make")
    return (
      <div className="rt-make">
        <Maker alone />
      </div>
    );
  if (view.v === "made") 
    return (
      <div className="rt">
        <Made key={view.key} site={view.came.site} code={view.came.code} signs={view.came.signs} onMake={make} />
      </div>
    );
  if (view.v === "lost")
    return (
      <div className="rt-lost">
        <h1>This link lost a piece on the way</h1>
        <p>Some apps cut long links short. Ask for it again, and open it by tapping it instead of copying it.</p>
        <button className="btn" onClick={make}>
          Make one yourself
        </button>
      </div>
    );
  return <OS />;
}
