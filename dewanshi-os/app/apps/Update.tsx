"use client";

import { useEffect, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { useOS } from "../os/store";
import { AppIcon, G } from "../os/icons";
import { forever, us } from "../content";
import { load, save } from "../lib/store";
import { sfx } from "../lib/sfx";
import { rain } from "../lib/burst";
import { buzz } from "../lib/haptic";
import { pushChat } from "./chatlog";

type Phase = "idle" | "checking" | "ask" | "installing" | "done";

/* Software Update: Forever 1.0. There is a Later button. It does not want to be pressed. */
export default function Update(_: AppProps) {
  const os = useOS();
  const st = os.s.update;
  const [phase, setPhase] = useState<Phase>(st === "installed" ? "done" : st === "available" ? "ask" : "idle");
  const [step, setStep] = useState(0);
  const [dodges, setDodges] = useState(0);
  const [off, setOff] = useState<{ x: number; y: number } | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const later = useRef<HTMLButtonElement>(null);
  const lastDodge = useRef(0);
  const timers = useRef<number[]>([]);
  const date = load<number>("dos-update-date", 0);

  useEffect(() => {
    if (st === "available" && phase === "idle") setPhase("ask");
    if (st === "installed" && phase !== "done") setPhase("done");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const check = () => {
    setPhase("checking");
    timers.current.push(
      window.setTimeout(() => {
        os.setUpdate("available");
        setPhase("ask");
        sfx.chime();
      }, 1800)
    );
  };

  const install = () => {
    setPhase("installing");
    setStep(0);
    sfx.tap();
    forever.steps.forEach((_, k) => timers.current.push(window.setTimeout(() => setStep(k + 1), 1200 * (k + 1))));
    timers.current.push(
      window.setTimeout(
        () => {
          save("dos-update-date", Date.now());
          os.setUpdate("installed");
          setPhase("done");
          sfx.success();
          buzz([20, 60, 20, 60, 40]);
          rain(70);
          pushChat({ from: "him", text: "wait. you installed Forever 1.0?? 🥹 there's no uninstall option. I checked." }, true);
          timers.current.push(window.setTimeout(() => os.ping({ app: "messages", title: us.him, body: "you installed Forever 1.0?? 🥹", go: { id: "messages" } }), 2200));
        },
        1200 * forever.steps.length + 700
      )
    );
  };

  // the Later button runs away
  const dodge = () => {
    const b = body.current;
    const btn = later.current;
    if (!b || !btn) return;
    // hovering and clicking both send it running: one jump per approach is enough
    const now = performance.now();
    if (now - lastDodge.current < 300) return;
    lastDodge.current = now;
    const B = b.getBoundingClientRect();
    const r = btn.getBoundingClientRect();
    // where it sits without its offset, read from the live transform so a jump mid-flight still lands inside the page
    const m = new DOMMatrixReadOnly(getComputedStyle(btn).transform);
    const baseX = r.left - m.m41;
    const baseY = r.top - m.m42;
    // somewhere new in the visible page, but never on top of Install now or where the pointer already is
    const yes = b.querySelector(".up-yes")?.getBoundingClientRect();
    const hits = (x: number, y: number, R?: DOMRect) =>
      !!R && x < R.right + 10 && x + r.width > R.left - 10 && y < R.bottom + 10 && y + r.height > R.top - 10;
    let tx = 0;
    let ty = 0;
    for (let k = 0; k < 24; k++) {
      tx = B.left + 12 + Math.random() * Math.max(0, B.width - r.width - 24);
      ty = B.top + 12 + Math.random() * Math.max(0, Math.min(B.height, 520) - r.height - 24);
      if (!hits(tx, ty, yes) && !hits(tx, ty, r)) break;
    }
    setOff({ x: tx - baseX, y: ty - baseY });
    setDodges((d) => d + 1);
    sfx.whoosh();
  };

  return (
    <div className="app up-app">
      <header className="app-head">
        <div className="head-txt">
          <h1 className="app-title">Software Update</h1>
          <p className="app-sub">DewanshiOS 22.117</p>
        </div>
      </header>
      <div className="app-body up-body" ref={body}>
        {phase === "idle" && (
          <div className="up-center">
            <AppIcon id="settings" className="up-big" />
            <h2>DewanshiOS 22.117</h2>
            <p>Your phone is up to date. Or is it?</p>
            <button className="btn" onClick={check}>
              Check for updates
            </button>
          </div>
        )}
        {phase === "checking" && (
          <div className="up-center" role="status">
            <span className="up-spin" aria-hidden />
            <p>Checking for updates…</p>
          </div>
        )}
        {(phase === "ask" || phase === "installing") && (
          <>
            <div className="up-card">
              <div className="up-top">
                <AppIcon id="update" className="up-ic" />
                <div>
                  <b>{forever.name}</b>
                  <small>
                    {forever.by} · {forever.size}
                  </small>
                </div>
              </div>
              <p className="up-ask">{forever.ask}</p>
              <h3>What&apos;s new</h3>
              <ul className="up-news">
                {forever.news.map((n) => (
                  <li key={n}>
                    <G n="check" />
                    {n}
                  </li>
                ))}
              </ul>
            </div>
            {phase === "ask" ? (
              <div className="up-btns">
                <button className="btn block up-yes" onClick={install}>
                  Install now
                </button>
                <button
                  ref={later}
                  className={`btn soft up-later${off ? " moved" : ""}`}
                  style={off ? { transform: `translate(${off.x}px, ${off.y}px)` } : undefined}
                  onPointerEnter={(e) => e.pointerType === "mouse" && dodge()}
                  onClick={dodge}
                >
                  {forever.later[dodges % forever.later.length]}
                </button>
                {dodges >= 3 && <p className="up-hint hand">psst. there&apos;s only one right answer ♥</p>}
              </div>
            ) : (
              <div className="up-prog" role="status">
                <div className="up-bar">
                  <i style={{ transform: `scaleX(${step / forever.steps.length})` }} />
                </div>
                <ul>
                  {forever.steps.map((s, k) => (
                    <li key={s} className={k < step ? "done" : k === step ? "now" : ""}>
                      <span className="up-dot" aria-hidden>
                        {k < step ? <G n="check" /> : null}
                      </span>
                      {s}
                    </li>
                  ))}
                </ul>
                <p className="up-warn">Do not turn off your heart.</p>
              </div>
            )}
          </>
        )}
        {phase === "done" && (
          <div className="up-center up-done">
            <div className="up-heart" aria-hidden>
              <svg viewBox="0 0 24 24">
                <path d="M12 20.5s-8-4.9-8-10.6A4.6 4.6 0 0 1 12 7.3a4.6 4.6 0 0 1 8 2.6c0 5.7-8 10.6-8 10.6z" />
              </svg>
            </div>
            <h2>{forever.name} is installed</h2>
            <p>{forever.done}</p>
            {date > 0 && <small>installed {new Date(date).toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" })}</small>}
            <button className="btn tint" onClick={(e) => os.open("messages", { draft: "I installed Forever 1.0 ♥ " }, e.currentTarget)}>
              <G n="send" /> Tell {us.him}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
