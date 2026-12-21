"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useOS, type Ping } from "./store";
import { AppIcon } from "./icons";
import { sfx } from "../lib/sfx";
import { buzz } from "../lib/haptic";

/* Notifications: one banner at a time. Tap it to open, swipe it up (or wait) to let it go. */
export default function Pings() {
  const os = useOS();
  const p = os.s.pings[0];
  if (!p) return null;
  return <Banner key={p.id} p={p} />;
}

function Banner({ p }: { p: Ping }) {
  const os = useOS();
  const el = useRef<HTMLDivElement>(null);
  const [out, setOut] = useState(false);
  const gone = useRef(false);
  const drag = useRef<{ y0: number; dy: number; id: number } | null>(null);
  const swiped = useRef(false);
  // the OS hands out new functions whenever anything changes; the banner keeps its own timer
  const unping = useRef(os.unping);
  unping.current = os.unping;

  const leave = useCallback(() => {
    if (gone.current) return;
    gone.current = true;
    setOut(true);
    window.setTimeout(() => unping.current(p.id), 300);
  }, [p.id]);

  useEffect(() => {
    sfx.ping();
    buzz(10);
    const t = window.setTimeout(leave, 5600);
    return () => clearTimeout(t);
  }, [leave]);

  const open = () => {
    if (swiped.current) return;
    if (p.go) os.open(p.go.id, p.go.params, el.current);
    leave();
  };

  return (
    <div
      ref={el}
      className={`ping ${out ? "out" : ""}`}
      role="status"
      onPointerDown={(e) => {
        swiped.current = false;
        drag.current = { y0: e.clientY, dy: 0, id: e.pointerId };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        d.dy = Math.min(0, e.clientY - d.y0);
        if (d.dy < -6) {
          swiped.current = true;
          el.current!.style.transform = `translateY(${d.dy}px)`;
        }
      }}
      onPointerUp={() => {
        const d = drag.current;
        drag.current = null;
        if (!d) return;
        if (d.dy < -28) leave();
        else el.current!.style.transform = "";
      }}
      onPointerCancel={() => {
        drag.current = null;
        el.current!.style.transform = "";
      }}
    >
      <button className="ping-hit" onClick={open} aria-label={`${p.title}: ${p.body}. Open`}>
        <AppIcon id={p.app} className="ping-ic" />
        <span className="ping-txt">
          <span className="ping-row">
            <b>{p.title}</b>
            <small>now</small>
          </span>
          <span className="ping-body">{p.body}</span>
        </span>
      </button>
      <button className="ping-x" onClick={leave} aria-label="Dismiss notification">
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M7 7l10 10M17 7L7 17" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
