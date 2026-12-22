"use client";

import { useEffect, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { bumpBadges } from "../os/badges";
import { useOS } from "../os/store";
import { G } from "../os/icons";
import { callHim, calls, clock, useCall } from "../os/calls";
import { call as T, facePos, full, us, voicemails } from "../content";
import { load, save } from "../lib/store";
import { sfx } from "../lib/sfx";
import { Head, when } from "./ui";

const KIND = { in: "Incoming", out: "Outgoing", missed: "Missed" } as const;

/* Phone: one favourite, the calls they had, and three voicemails that write themselves out */
export default function PhoneApp({ visible }: AppProps) {
  const os = useOS();
  const c = useCall();
  const log = visible || c.phase === "end" ? calls() : [];
  const [heard, setHeard] = useState<number[]>(() => load("dos-vm", []));
  const [open, setOpen] = useState<number | null>(null);

  const listen = (k: number) => {
    sfx.tap();
    setOpen(open === k ? null : k);
    if (!heard.includes(k)) {
      const h = [...heard, k];
      setHeard(h);
      save("dos-vm", h);
      bumpBadges();
    }
  };

  return (
    <div className="app pn-app">
      <Head title="Phone" />
      <div className="app-body pn-body">
        <section className="pn-fav card">
          <span className="pn-face">
            <i aria-hidden />
            <i aria-hidden />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={full(T.photo)} alt="" style={{ objectPosition: facePos(T.photo) }} />
          </span>
          <h2>{us.from} ♥</h2>
          <p>your only favourite. always picks up.</p>
          <div className="pn-btns">
            <button className="btn pn-call" onClick={callHim}>
              <G n="phone" />
              Call
            </button>
            <button className="btn soft" onClick={(e) => os.open("messages", undefined, e.currentTarget)}>
              <G n="chat" />
              Message
            </button>
          </div>
        </section>

        <div className="pn-lists">
        <h2 className="sec-title">Voicemail</h2>
        <div className="list pn-vms">
          {voicemails.map((v, k) => (
            <div key={v.title} className={`pn-vm ${open === k ? "open" : ""}`}>
              <button className="row" onClick={() => listen(k)} aria-expanded={open === k}>
                <span className={`pn-dot ${heard.includes(k) ? "" : "new"}`} aria-hidden />
                <span className="row-main">
                  <b>{us.from}</b>
                  <small>{v.title}</small>
                </span>
                <span className="row-end">{clock(v.secs)}</span>
              </button>
              {open === k && <Transcript text={v.text} />}
            </div>
          ))}
        </div>

        <h2 className="sec-title">Recents</h2>
        <div className="list plain">
          {log.map((l) => (
            <button key={l.t} className="row" onClick={callHim}>
              <span className="row-main">
                <b className={l.kind === "missed" ? "pn-missed" : ""}>{us.from} ♥</b>
                <small>
                  {KIND[l.kind]}
                  {l.secs > 0 && ` · ${clock(l.secs)}`}
                </small>
              </span>
              <span className="row-end">{when(l.t)}</span>
            </button>
          ))}
          <div className="row">
            <span className="row-main">
              <b>
                {us.from} ♥ <em className="pn-times">({us.total.toLocaleString("en-US")})</em>
              </b>
              <small>called to say I love you</small>
            </span>
            <span className="row-end">always</span>
          </div>
          <div className="row">
            <span className="row-main">
              <b className="pn-missed">Sleep</b>
              <small>declined: still talking to {us.from}</small>
            </span>
            <span className="row-end">last night</span>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}

/* a voicemail is read out letter by letter, with its sound wave */
function Transcript({ text }: { text: string }) {
  const [n, setN] = useState(0);
  const chars = useRef(Array.from(text));
  useEffect(() => {
    if (n >= chars.current.length) return;
    const t = window.setTimeout(() => setN(n + 1), /[.,?!]/.test(chars.current[n - 1] ?? "") ? 170 : 30);
    return () => clearTimeout(t);
  }, [n]);
  const on = n < chars.current.length;
  return (
    <div className="pn-tr">
      <div className={`call-wave ${on ? "on" : ""}`} aria-hidden>
        {Array.from({ length: 21 }, (_, i) => (
          <i key={i} style={{ "--k": i } as React.CSSProperties} />
        ))}
      </div>
      <p>
        <span aria-hidden>{chars.current.slice(0, n).join("")}</span>
        <span className="pn-ghost">{chars.current.slice(n).join("")}</span>
      </p>
    </div>
  );
}
