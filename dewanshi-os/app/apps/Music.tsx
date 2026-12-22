"use client";

import { useEffect, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { G } from "../os/icons";
import { useMusic, audible, toggle, restart, position, seek } from "../os/music";
import { full, music as M, thumb } from "../content";
import { shareText } from "../lib/share";
import { reduced } from "../lib/gsap";
import { burst } from "../lib/burst";
import { useLocal, useToast } from "./ui";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function Music({ visible }: AppProps) {
  const m = useMusic();
  const on = audible(m);
  const [pos, setPos] = useState<{ t: number; d: number } | null>(null);
  const [liked, setLiked] = useLocal("dos-song-liked", true);
  const [toast, show] = useToast();

  useEffect(() => {
    if (!visible) return;
    setPos(position());
    const id = window.setInterval(() => setPos(position()), 500);
    return () => clearInterval(id);
  }, [visible, m.playing]);

  const src =
    m.source === "checking"
      ? "Finding our song…"
      : m.source === "file"
        ? "Playing the song saved with this phone"
        : m.source === "youtube" && m.playing
          ? "Streaming from YouTube"
          : m.box
            ? "Playing the music box version of our song"
            : m.source === "youtube"
              ? "Streams from YouTube when you press play"
              : "Press play for the music box version of our song";

  return (
    <div className="app mu-app" data-tone="light">
      <div className={`mu-amb ${on ? "on" : ""}`} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumb(M.art)} alt="" />
      </div>
      <div className="mu-scroll">
        <p className="mu-from">
          Playing from <b>Us</b>
        </p>
        <div className={`mu-art ${on ? "on" : ""}`}>
          <span className="mu-disc" aria-hidden>
            <i>
              <G n="heartFill" />
            </i>
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={full(M.art)} alt="" />
        </div>
        <div className="mu-meta">
          <div>
            <h1>{M.title}</h1>
            <p>{M.sub}</p>
          </div>
          <button
            className={`mu-like ${liked ? "on" : ""}`}
            aria-pressed={liked}
            aria-label="Love this song"
            onClick={(e) => {
              setLiked(!liked);
              if (!liked) {
                const r = e.currentTarget.getBoundingClientRect();
                burst(r.left + r.width / 2, r.top + r.height / 2, { n: 16, size: [10, 18], speed: [140, 320] });
              }
            }}
          >
            <G n={liked ? "heartFill" : "heart"} />
          </button>
        </div>

        <div className="mu-prog">
          {pos ? (
            <input
              type="range"
              min={0}
              max={1000}
              value={Math.round((pos.t / pos.d) * 1000)}
              onChange={(e) => {
                seek(+e.target.value / 1000);
                setPos(position());
              }}
              style={{ "--p": `${(pos.t / pos.d) * 100}%` } as React.CSSProperties}
              aria-label="Where we are in the song"
            />
          ) : (
            <div className={`mu-line ${on ? "on" : ""}`}>
              <i />
            </div>
          )}
          <div className="mu-times">
            <span>{pos ? fmt(pos.t) : on ? "on repeat" : "0:00"}</span>
            <span>{pos ? `-${fmt(Math.max(0, pos.d - pos.t))}` : "forever"}</span>
          </div>
        </div>

        <div className="mu-ctrl">
          <button className="mu-sm" onClick={() => restart()} aria-label="Play from the start">
            <G n="replay" />
          </button>
          <button className="mu-big" onClick={() => toggle()} aria-label={on ? "Pause" : "Play"}>
            <G n={on ? "pause" : "play"} />
          </button>
          <button
            className="mu-sm"
            aria-label="Send the song to Adarsh"
            onClick={async () => {
              const r = await shareText(`${M.title} 🎶 ${M.why}`);
              if (r === "copied") show("Copied. Paste it to Adarsh ♥");
            }}
          >
            <G n="share" />
          </button>
        </div>

        <Bars on={on && visible} />

        <div className="mu-card">
          <small>Why this song</small>
          <p className="hand">{M.why}</p>
        </div>
        <p className="mu-src">{src}</p>
      </div>
      {toast}
    </div>
  );
}

/* a little visualiser: bars that dance while the song plays */
function Bars({ on }: { on: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const g = c.getContext("2d")!;
    const N = 36;
    const h = new Array(N).fill(0.08);
    let raf = 0;
    const draw = (t: number) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = c.clientWidth;
      const H = c.clientHeight;
      if (c.width !== Math.round(W * dpr)) {
        c.width = Math.round(W * dpr);
        c.height = Math.round(H * dpr);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      const bw = W / N;
      const grad = g.createLinearGradient(0, H, 0, 0);
      grad.addColorStop(0, "rgba(255,107,139,0.95)");
      grad.addColorStop(1, "rgba(255,200,210,0.85)");
      g.fillStyle = grad;
      for (let i = 0; i < N; i++) {
        const beat = Math.pow(Math.max(0, Math.sin(t / 240)), 6) * 0.35;
        const target = on ? 0.18 + 0.5 * Math.abs(Math.sin(t / 380 + i * 0.55) * Math.cos(t / 610 + i * 0.27)) + beat * (1 - Math.abs(i - N / 2) / N) : 0.06;
        h[i] += (target - h[i]) * 0.18;
        const bh = Math.max(3, h[i] * H);
        const x = i * bw + bw * 0.22;
        g.beginPath();
        g.roundRect(x, (H - bh) / 2, bw * 0.56, bh, 3);
        g.fill();
      }
      if (on || h.some((v) => v > 0.07)) raf = requestAnimationFrame(draw);
    };
    if (reduced()) {
      draw(0);
      return;
    }
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [on]);
  return <canvas ref={ref} className="mu-bars" aria-hidden />;
}
