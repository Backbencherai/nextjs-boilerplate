"use client";

import { useEffect, useRef, useState } from "react";
import { useOS } from "./store";
import { G } from "./icons";
import { useMusic, audible, pause, play } from "./music";
import { clock, hangUp, pickUp, shrink, useCall } from "./calls";
import { ring } from "../lib/ring";
import { burst } from "../lib/burst";
import { buzz } from "../lib/haptic";
import { full, call as T } from "../content";
import { useEsc } from "../apps/ui";

/* A call from Adarsh: the picture, a ringtone, and the words written as they are said.
   She can answer with a tap, mute it (it doesn't help), or shrink the call into the island. */
export default function Call() {
  const c = useCall();
  if (c.phase === "off") return null;
  return <Screen key="call" />;
}

type Line = { me?: boolean; text: string; k: number };

function Screen() {
  const os = useOS();
  const c = useCall();
  const m = useMusic();
  const musicWas = useRef(false);
  const el = useRef<HTMLDivElement>(null);
  const voice = useRef<HTMLAudioElement | null>(null);
  const [real, setReal] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [lines, setLines] = useState<Line[]>([]);
  const [typing, setTyping] = useState("");
  const [muted, setMuted] = useState(false);
  const queue = useRef<string[]>([]);
  const said = useRef(new Set<string>());
  const key = useRef(0);
  const idle = useRef(0);
  const mRef = useRef(m);
  mRef.current = m;

  // the song steps back while they talk
  useEffect(() => {
    if (audible(mRef.current)) {
      musicWas.current = true;
      pause();
    }
    return () => {
      if (musicWas.current) play();
    };
  }, []);

  // Esc, or the phone's back button, makes the call small and leaves the app under it alone
  useEsc(!(c.small && c.phase === "on"), () => c.phase === "on" && shrink(true));

  // the call takes the focus and gives it back afterwards
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null;
    el.current?.focus({ preventScroll: true });
    return () => {
      if (was?.isConnected) was.focus({ preventScroll: true });
    };
  }, []);

  // ringing
  useEffect(() => {
    if (c.phase !== "in" && c.phase !== "out") return;
    const stop = ring(c.phase);
    let hum = 0;
    if (c.phase === "in") {
      buzz([350, 180, 350]);
      hum = window.setInterval(() => buzz([350, 180, 350]), 2900);
    }
    // Adarsh always picks up; she has about eight rings
    const t = window.setTimeout(c.phase === "out" ? pickUp : () => hangUp("rang"), c.phase === "out" ? 3300 : 23000);
    return () => {
      stop();
      clearInterval(hum);
      clearTimeout(t);
      buzz(0);
    };
  }, [c.phase]);

  // talking: the recording if there is one, otherwise the words
  useEffect(() => {
    if (c.phase !== "on") return;
    let dead = false;
    queue.current = [...T.script];
    fetch(T.file, { method: "HEAD" })
      .then((r) => r.ok && !(r.headers.get("content-type") || "").includes("text/html"))
      .catch(() => false)
      .then((yes) => {
        if (!yes || dead) return;
        const a = new Audio(T.file);
        voice.current = a;
        queue.current = [];
        setTyping("");
        setReal(true);
        a.onended = () => window.setTimeout(() => hangUp(), 700);
        a.play().catch(() => {
          setReal(false);
          queue.current = [...T.script];
        });
      });
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => {
      dead = true;
      clearInterval(t);
      voice.current?.pause();
    };
  }, [c.phase]);

  // one sentence at a time, letter by letter
  useEffect(() => {
    if (c.phase !== "on" || real) return;
    let timer = 0;
    const next = () => {
      const line = queue.current.shift();
      if (!line) {
        idle.current += 1;
        if (idle.current % 14 === 0 && idle.current < 60) queue.current.push(T.idle[(idle.current / 14 - 1) % T.idle.length]);
        timer = window.setTimeout(next, 500);
        return;
      }
      idle.current = 0;
      const chars = Array.from(line);
      let i = 0;
      const tick = () => {
        i += 1;
        setTyping(chars.slice(0, i).join(""));
        if (i < chars.length) timer = window.setTimeout(tick, /[.,…?!]/.test(chars[i - 1]) ? 230 : 38);
        else
          timer = window.setTimeout(() => {
            setLines((l) => [...l.slice(-3), { text: line, k: key.current++ }]);
            setTyping("");
            next();
          }, 1050);
      };
      tick();
    };
    timer = window.setTimeout(next, 700);
    return () => clearTimeout(timer);
  }, [c.phase, real]);

  const say = (k: number) => {
    const chip = T.chips[k];
    if (said.current.has(chip.say)) return;
    said.current.add(chip.say);
    setLines((l) => [...l.slice(-3), { me: true, text: chip.say, k: key.current++ }]);
    queue.current.unshift(...chip.back);
    if (/love/i.test(chip.say)) {
      const r = el.current?.getBoundingClientRect();
      if (r) burst(r.left + r.width / 2, r.top + r.height * 0.78, { n: 26, angle: [240, 300], speed: [260, 520] });
    }
    buzz(8);
  };

  const phase = c.phase;
  if (c.small && phase === "on") return null;
  const status = phase === "in" ? T.incoming : phase === "out" ? T.outgoing : phase === "end" ? `call ended${c.secs ? ` · ${clock(c.secs)}` : ""}` : clock(Math.max(0, Math.round((now - c.since) / 1000)));

  return (
    <div className={`call call-${phase}`} role="dialog" aria-modal="true" aria-label={`Call with ${T.name}`}>
      <div className="call-card" ref={el} tabIndex={-1}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="call-bg" src={full(T.photo)} alt="" />
        <i className="call-shade" aria-hidden />
        <header className="call-top">
          <p className="call-status" aria-live="polite">
            {status}
          </p>
          <h2 className="call-name">{T.name} ♥</h2>
        </header>

        {phase === "on" && (
          <div className="call-talk">
            <div className={`call-wave ${typing || real ? "on" : ""}`} aria-hidden>
              {Array.from({ length: 21 }, (_, i) => (
                <i key={i} style={{ "--k": i } as React.CSSProperties} />
              ))}
            </div>
            {!real && (
              <div className="call-lines" aria-live="polite">
                {lines.slice(-2).map((l) => (
                  <p key={l.k} className={l.me ? "me" : ""}>
                    {l.text}
                  </p>
                ))}
                <p className="now">{typing || "\u00a0"}</p>
              </div>
            )}
            {!real && (
              <div className="call-chips">
                {T.chips.map((chip, k) => (
                  <button key={chip.say} onClick={() => say(k)} disabled={said.current.has(chip.say)}>
                    {chip.say}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <footer className="call-acts">
          {phase === "in" ? (
            <>
              <button className="ca no" onClick={() => hangUp()}>
                <span>
                  <G n="hang" />
                </span>
                Decline
              </button>
              <button key="yes" className="ca yes" onClick={pickUp}>
                <span>
                  <G n="phone" />
                </span>
                Answer
              </button>
            </>
          ) : (
            <>
              {phase === "on" && (
                <button
                  className={`ca ${muted ? "lit" : ""}`}
                  aria-pressed={muted}
                  onClick={() => {
                    setMuted(!muted);
                    if (!muted) queue.current.unshift(T.muted);
                  }}
                >
                  <span>
                    <G n="mic" />
                  </span>
                  {muted ? "Muted" : "Mute"}
                </button>
              )}
              <button key="end" className="ca no" onClick={() => hangUp()} disabled={phase === "end"}>
                <span>
                  <G n="hang" />
                </span>
                End
              </button>
              {phase === "on" && (
                <button
                  className="ca"
                  onClick={() => {
                    shrink(true);
                    os.open("messages");
                  }}
                >
                  <span>
                    <G n="chat" />
                  </span>
                  Message
                </button>
              )}
            </>
          )}
        </footer>
        {phase === "on" && (
          <button className="call-min" onClick={() => shrink(true)} aria-label="Make the call small">
            <G n="minus" />
          </button>
        )}
      </div>
    </div>
  );
}
