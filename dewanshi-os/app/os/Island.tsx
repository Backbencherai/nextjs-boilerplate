"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useOS, type Ping } from "./store";
import { AppIcon, G } from "./icons";
import { audible, position, restart, toggle, useMusic } from "./music";
import { clock, shrink, useCall } from "./calls";
import { useJob } from "./prints";
import { useFinale } from "./finale";
import { sfx } from "../lib/sfx";
import { buzz } from "../lib/haptic";
import { burst } from "../lib/burst";
import { facePos, music as M, thumb, us } from "../content";
import { useEsc } from "../apps/ui";

/* The black pill at the top. Whatever happens by itself happens in here: a message, our song,
   a call she made small, prints coming out. It stays inside the status bar (or the menu bar),
   so nothing ever drops on top of what she is looking at. */
export default function Island() {
  const os = useOS();
  const m = useMusic();
  const c = useCall();
  const job = useJob();
  const finale = useFinale();
  const [big, setBig] = useState(false);
  const el = useRef<HTMLDivElement>(null);
  const home = os.s.stage === "home";
  // during a call or a film the messages wait their turn
  const hush = c.phase !== "off" || finale !== "off" || (os.top()?.id === "story" && !os.top()?.min);
  const ping = home && !hush ? os.s.pings[0] : undefined;
  const on = audible(m);
  const talking = c.phase === "on" && c.small;
  // the little player stays while she has it open, also when she pauses the song
  const kind = ping ? "ping" : talking ? "call" : job ? "job" : on || big ? "music" : "idle";
  const open = big && kind === "music";

  useEffect(() => {
    if (kind !== "music") setBig(false);
  }, [kind]);
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => {
      if (!el.current?.contains(e.target as Node)) setBig(false);
    };
    window.addEventListener("pointerdown", off, true);
    return () => window.removeEventListener("pointerdown", off, true);
  }, [open]);
  useEsc(open, () => setBig(false));

  if (os.s.stage === "boot" || (!home && os.mode === "desktop")) return null;

  return (
    <div ref={el} className={`isl isl-${kind} ${open ? "big" : ""}`}>
      {ping ? (
        <Message key={ping.id} p={ping} />
      ) : kind === "call" ? (
        <button className="isl-hit" onClick={() => shrink(false)} aria-label="Back to the call">
          <span className="isl-dot" aria-hidden>
            <G n="phone" />
          </span>
          <b>{us.from}</b>
          <Since t={c.since} />
        </button>
      ) : kind === "job" && job ? (
        <button className="isl-hit" onClick={() => os.open("prints", { tab: "orders" }, el.current)} aria-label={`Printing ${Math.min(job.total, job.done + 1)} of ${job.total}. Open Print Shop`}>
          <span className="isl-pr" aria-hidden>
            <i style={{ "--p": job.done / job.total } as React.CSSProperties} />
          </span>
          <b>
            {job.warming ? "warming up" : "printing"}
            <em>
              {Math.min(job.total, job.done + 1)}/{job.total}
            </em>
          </b>
        </button>
      ) : open ? (
        <Player close={() => setBig(false)} more={() => (setBig(false), os.open("music", undefined, el.current))} />
      ) : (
        <button
          className="isl-hit"
          aria-label={kind === "music" ? "Our song is playing. Open the little player" : us.monogram}
          disabled={!home}
          onClick={() => {
            if (kind === "music") return setBig(true);
            const r = el.current!.getBoundingClientRect();
            burst(r.left + r.width / 2, r.bottom, { n: 14, angle: [40, 140], speed: [120, 260], size: [9, 17] });
            buzz(8);
            sfx.pop();
          }}
        >
          {kind === "music" && (
            <span className="eq on" aria-hidden>
              <i />
              <i />
              <i />
            </span>
          )}
          <b className="isl-mono">{us.monogram}</b>
          {kind === "music" && <span className="isl-song">{M.title}</span>}
        </button>
      )}
    </div>
  );
}

function Since({ t }: { t: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const k = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(k);
  }, []);
  return <em>{clock(Math.max(0, Math.round((now - t) / 1000)))}</em>;
}

/* one message at a time: tap to open it, flick it up or wait to let it go */
function Message({ p }: { p: Ping }) {
  const os = useOS();
  const unping = useRef(os.unping);
  unping.current = os.unping;
  const gone = useRef(false);
  const y0 = useRef<number | null>(null);
  const flicked = useRef(false);
  const el = useRef<HTMLDivElement>(null);

  const leave = useCallback(() => {
    if (gone.current) return;
    gone.current = true;
    unping.current(p.id);
  }, [p.id]);

  useEffect(() => {
    sfx.ping();
    buzz(10);
    const t = window.setTimeout(leave, 6000);
    return () => clearTimeout(t);
  }, [leave]);

  return (
    <div
      className="isl-msg"
      ref={el}
      role="status"
      onPointerDown={(e) => {
        y0.current = e.clientY;
        flicked.current = false;
      }}
      onPointerMove={(e) => {
        if (y0.current !== null && e.clientY - y0.current < -14) {
          flicked.current = true;
          y0.current = null;
          leave();
        }
      }}
      onPointerUp={() => (y0.current = null)}
    >
      <button
        className="isl-hit"
        aria-label={`${p.title}: ${p.body}. Open`}
        onClick={() => {
          if (flicked.current) return;
          if (p.go) os.open(p.go.id, p.go.params, el.current);
          leave();
        }}
      >
        <AppIcon id={p.app} className="isl-ic" />
        <span className="isl-txt">
          <b>{p.title}</b>
          <span>{p.body}</span>
        </span>
      </button>
    </div>
  );
}

/* the island opened up: a small player for our song */
function Player({ close, more }: { close: () => void; more: () => void }) {
  const m = useMusic();
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const t = window.setInterval(() => {
      const p = position();
      if (bar.current) bar.current.style.transform = `scaleX(${p ? p.t / p.d : 0})`;
    }, 400);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="isl-play" role="dialog" aria-label="Our song">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={thumb(M.art)} alt="" style={{ objectPosition: facePos(M.art) }} />
      <button className="isl-title" onClick={more} aria-label={`${M.title}. Open Music`}>
        <b>{M.title}</b>
        <small>{M.sub}</small>
      </button>
      <span className={`eq ${audible(m) ? "on" : ""}`} aria-hidden>
        <i />
        <i />
        <i />
      </span>
      <span className="isl-bar" aria-hidden>
        <i ref={bar} />
      </span>
      <div className="isl-ctl">
        <button onClick={restart} aria-label="Play from the beginning">
          <G n="replay" />
        </button>
        <button className="main" onClick={() => toggle()} aria-label={audible(m) ? "Pause our song" : "Play our song"}>
          <G n={audible(m) ? "pause" : "play"} />
        </button>
        <button onClick={close} aria-label="Close the little player">
          <G n="minus" />
        </button>
      </div>
    </div>
  );
}
