"use client";

import { useEffect, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { G } from "../os/icons";
import { coupons, mystery, us } from "../content";
import { gsap, reduced } from "../lib/gsap";
import { sfx } from "../lib/sfx";
import { burst, rain } from "../lib/burst";
import { buzz } from "../lib/haptic";
import { useEsc, useLocal } from "./ui";

type Used = Record<number, number[]>;
const ALL = [...coupons, mystery];
const MYSTERY = coupons.length;

/* Wallet: love coupons as passes. Hold one to use it. The last one is hidden under foil. */
export default function Wallet(_: AppProps) {
  const [open, setOpen] = useState<number | null>(null);
  const [used, setUsed] = useLocal<Used>("dos-wallet", {});
  const [scratched, setScratched] = useLocal<boolean>("dos-scratched", false);
  useEsc(open !== null, () => setOpen(null));

  const redeem = (k: number) => {
    setUsed({ ...used, [k]: [...(used[k] ?? []), Date.now()] });
  };

  return (
    <div className="app wl-app" data-tone="light">
      <header className="app-head">
        <div className="head-txt">
          <h1 className="app-title">Wallet</h1>
          <p className="app-sub">
            {ALL.length} passes from {us.from} · valid forever
          </p>
        </div>
      </header>
      <div className="app-body wl-body">
        <div className={`wl-stack ${open !== null ? "has-open" : ""}`}>
          {ALL.map((c, k) => (
            <Pass
              key={c.title}
              k={k}
              c={c}
              open={open === k}
              hidden={open !== null && open !== k}
              uses={used[k] ?? []}
              mystery={k === MYSTERY}
              scratched={scratched}
              onScratched={() => setScratched(true)}
              onToggle={() => {
                sfx.tap();
                setOpen(open === k ? null : k);
              }}
              onRedeem={() => redeem(k)}
            />
          ))}
        </div>
        {open === null && <p className="wl-tip">Tap a pass to open it. Hold “Redeem” to use it; every pass works forever.</p>}
      </div>
    </div>
  );
}

function Pass({
  k,
  c,
  open,
  hidden,
  uses,
  mystery,
  scratched,
  onScratched,
  onToggle,
  onRedeem,
}: {
  k: number;
  c: (typeof ALL)[number];
  open: boolean;
  hidden: boolean;
  uses: number[];
  mystery: boolean;
  scratched: boolean;
  onScratched: () => void;
  onToggle: () => void;
  onRedeem: () => void;
}) {
  const [hold, setHold] = useState(false);
  const [just, setJust] = useState(false);
  const ring = useRef<HTMLSpanElement>(null);
  const tw = useRef<gsap.core.Tween | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const veiled = mystery && !scratched;

  const start = (e: React.PointerEvent) => {
    if (e.button > 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setHold(true);
    tw.current?.kill();
    tw.current = gsap.fromTo(
      ring.current,
      { scaleX: 0 },
      {
        scaleX: 1,
        duration: 1.1,
        ease: "none",
        onComplete: () => {
          setHold(false);
          setJust(true);
          onRedeem();
          sfx.success();
          buzz([14, 40, 14]);
          const r = btn.current?.getBoundingClientRect();
          if (r) burst(r.left + r.width / 2, r.top, { n: 24 });
          window.setTimeout(() => setJust(false), 2600);
        },
      }
    );
  };
  const stop = () => {
    if (!hold) return;
    setHold(false);
    tw.current?.kill();
    gsap.to(ring.current, { scaleX: 0, duration: 0.25 });
  };

  const last = uses[uses.length - 1];
  return (
    <section className={`wl-pass t-${c.tone} ${mystery ? "mys" : ""} ${open ? "open" : ""} ${hidden ? "away" : ""}`} style={{ "--k": k } as React.CSSProperties} aria-label={veiled ? "A mystery pass" : c.title}>
      <button className="wl-face" onClick={onToggle} aria-expanded={open}>
        <b className="wl-title">{veiled ? "A mystery pass" : c.title}</b>
        <span className="wl-emoji" aria-hidden>
          {veiled ? "?" : c.icon}
        </span>
        <span className="wl-brand">
          <G n="heartFill" /> DewanshiOS Love
          {!open && uses.length > 0 && <i>used {uses.length}×</i>}
        </span>
        <span className="wl-uses">{uses.length ? `used ${uses.length}×` : open ? "tap to close" : "unused"}</span>
      </button>
      {open && (
        <div className="wl-more">
          {veiled ? (
            <Scratch
              onDone={() => {
                rain(40);
                sfx.success();
                window.setTimeout(onScratched, 2200);
              }}
            />
          ) : (
            <>
              <p className="wl-small">{c.small}</p>
              <div className="wl-fields">
                <span>
                  <small>From</small>
                  {us.from}
                </span>
                <span>
                  <small>For</small>
                  {us.her}
                </span>
                <span>
                  <small>Valid</small>forever
                </span>
              </div>
              <Code seed={k} />
              <button
                ref={btn}
                className={`wl-redeem ${hold ? "hold" : ""} ${just ? "just" : ""}`}
                onPointerDown={start}
                onPointerUp={stop}
                onPointerCancel={stop}
                onPointerLeave={stop}
                onContextMenu={(e) => e.preventDefault()}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
                    e.preventDefault();
                    onRedeem();
                    setJust(true);
                    sfx.success();
                    window.setTimeout(() => setJust(false), 2600);
                  }
                }}
              >
                <span className="wl-fill" ref={ring} aria-hidden />
                <span className="wl-label">{just ? `Redeemed ♥ tell ${us.from}!` : hold ? "Keep holding…" : "Hold to redeem"}</span>
              </button>
              {last && <p className="wl-last">last used {new Date(last).toLocaleDateString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</p>}
            </>
          )}
        </div>
      )}
    </section>
  );
}

/* a barcode that is really just our initials, drawn as bars */
function Code({ seed }: { seed: number }) {
  const bars: number[] = [];
  let s = 7 + seed * 13;
  for (let i = 0; i < 46; i++) {
    s = (s * 9301 + 49297) % 233280;
    bars.push(1 + (s % 3));
  }
  let x = 0;
  return (
    <svg className="wl-code" viewBox="0 0 200 44" aria-hidden preserveAspectRatio="none">
      {bars.map((w, i) => {
        const r = (
          <rect key={i} x={x} y="0" width={i % 2 ? w * 0.9 : w * 1.3} height="44" fill={i % 2 ? "transparent" : "currentColor"} />
        );
        x += w * 2.15;
        return r;
      })}
    </svg>
  );
}

/* the foil on the mystery pass */
function Scratch({ onDone }: { onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const c = ref.current!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = c.clientWidth;
    const H = c.clientHeight;
    c.width = W * dpr;
    c.height = H * dpr;
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.scale(dpr, dpr);
    const grad = g.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#d8d3dc");
    grad.addColorStop(0.5, "#f4f0f6");
    grad.addColorStop(1, "#bdb6c3");
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(90,70,100,0.55)";
    g.font = `700 15px ${getComputedStyle(document.body).fontFamily}`;
    g.textAlign = "center";
    g.fillText("scratch me ♥", W / 2, H / 2 + 5);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(255,255,255,${Math.random() * 0.5})`;
      g.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5);
    }
    g.globalCompositeOperation = "destination-out";
    let down = false;
    let last: [number, number] | null = null;
    let checks = 0;
    const at = (e: PointerEvent): [number, number] => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const scratch = (p: [number, number]) => {
      g.lineWidth = 34;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(...(last ?? p));
      g.lineTo(...p);
      g.stroke();
      last = p;
      if (++checks % 8) return;
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let clear = 0;
      for (let i = 3; i < d.length; i += 64) if (d[i] === 0) clear++;
      if (clear / (d.length / 64) > 0.5) {
        down = false;
        setDone(true);
        if (reduced()) c.style.opacity = "0";
        else gsap.to(c, { opacity: 0, duration: 0.5 });
        onDone();
      }
    };
    const pd = (e: PointerEvent) => {
      down = true;
      last = null;
      c.setPointerCapture(e.pointerId);
      scratch(at(e));
    };
    const pm = (e: PointerEvent) => down && scratch(at(e));
    const pu = () => {
      down = false;
      last = null;
    };
    c.addEventListener("pointerdown", pd);
    c.addEventListener("pointermove", pm);
    c.addEventListener("pointerup", pu);
    c.addEventListener("pointercancel", pu);
    return () => {
      c.removeEventListener("pointerdown", pd);
      c.removeEventListener("pointermove", pm);
      c.removeEventListener("pointerup", pu);
      c.removeEventListener("pointercancel", pu);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="wl-scratch">
      <div className="wl-prize">
        <span aria-hidden>{mystery.icon}</span>
        <b>{mystery.title}</b>
        <small>{mystery.small}</small>
      </div>
      <canvas ref={ref} className={done ? "gone" : ""} aria-label="Scratch the foil to see the surprise" />
      {!done && (
        <button
          className="wl-reveal"
          onClick={() => {
            setDone(true);
            onDone();
          }}
        >
          reveal without scratching
        </button>
      )}
    </div>
  );
}
