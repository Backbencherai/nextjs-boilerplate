"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { G } from "../os/icons";
import { LANGUAGES } from "../data/languages";
import { detect, norm } from "../lib/detect";
import { load } from "../lib/store";
import { sfx } from "../lib/sfx";
import { burst } from "../lib/burst";
import { buzz } from "../lib/haptic";
import { SAID, SAID_EVENT, stamp } from "./chatlog";
import { useToast } from "./ui";
import { canSpeak, CODES, useSpeak } from "../lib/speak";

type Tab = "all" | "say" | "passport";

export default function Translate({ params, nonce }: AppProps) {
  const [cur, setCur] = useState(1);
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");
  const [said, setSaid] = useState<string[]>(() => load<string[]>(SAID, []));
  const [toast, show] = useToast();
  const { speak, speaking } = useSpeak();
  const top = useRef<HTMLDivElement>(null);
  const l = LANGUAGES[cur];

  useEffect(() => {
    const on = () => setSaid(load<string[]>(SAID, []));
    window.addEventListener(SAID_EVENT, on);
    return () => window.removeEventListener(SAID_EVENT, on);
  }, []);
  useEffect(() => {
    if (typeof params?.lang === "string") {
      const i = LANGUAGES.findIndex((x) => x.lang === params.lang);
      if (i >= 0) setCur(i);
    }
    if (params?.tab === "all" || params?.tab === "say" || params?.tab === "passport") setTab(params.tab);
  }, [nonce, params?.lang, params?.tab]);

  const listen = () => {
    if (!speak(l)) show(`No ${l.lang} voice on this device`);
  };

  const choose = (i: number) => {
    setCur(i);
    sfx.tap();
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const list = useMemo(() => {
    const n = norm(q);
    return LANGUAGES.map((x, i) => ({ ...x, i })).filter((x) => !n || norm(x.lang).includes(n) || norm(x.text).includes(n));
  }, [q]);

  return (
    <div className="app tr-app">
      <header className="app-head">
        <div className="head-txt">
          <h1 className="app-title">Translate</h1>
          <p className="app-sub">“I love you”, in {LANGUAGES.length} languages</p>
        </div>
      </header>
      <div className="app-body tr-body">
        <div className="tr-left">
        <div className="tr-card" ref={top}>
          <div className="tr-from">
            <small>English</small>
            <p>I love you</p>
          </div>
          <div className="tr-to">
            <small>
              {l.lang}
              {said.includes(l.lang) && (
                <span className="tr-said">
                  <G n="check" /> you said it
                </span>
              )}
            </small>
            <p className="tr-say" key={l.lang} lang={CODES[l.lang]}>
              {l.text}
            </p>
            <div className="tr-acts">
              <button className={`tr-act ${speaking ? "on" : ""}`} onClick={listen} aria-label={`Listen in ${l.lang}`} disabled={!canSpeak()}>
                <G n="speaker" />
                <span>Listen</span>
              </button>
              <button className="tr-act" onClick={() => choose(1 + Math.floor(Math.random() * (LANGUAGES.length - 1)))} aria-label="Another language">
                <G n="shuffle" />
                <span>Surprise me</span>
              </button>
              <button className="tr-act" onClick={() => (setTab("say"), sfx.tap())}>
                <G n="heart" />
                <span>Say it back</span>
              </button>
            </div>
          </div>
        </div>

        </div>
        <div className="tr-right">
        <div className="seg tr-tabs" role="tablist" aria-label="Translate">
          <button role="tab" aria-selected={tab === "all"} onClick={() => setTab("all")}>
            All {LANGUAGES.length}
          </button>
          <button role="tab" aria-selected={tab === "say"} onClick={() => setTab("say")}>
            Say it back
          </button>
          <button role="tab" aria-selected={tab === "passport"} onClick={() => setTab("passport")}>
            Passport · {said.length}
          </button>
        </div>

        {tab === "all" && (
          <>
            <label className="tr-search">
              <G n="search" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a language" aria-label="Search a language" />
            </label>
            <ul className="tr-list" role="list">
              {list.map((x) => (
                <li key={x.lang}>
                  <button className={`tr-row ${x.i === cur ? "on" : ""}`} onClick={() => choose(x.i)}>
                    <span className="tr-lang">
                      {x.lang}
                      {said.includes(x.lang) && <G n="check" />}
                    </span>
                    <span className="tr-text" lang={CODES[x.lang]}>
                      {x.text}
                    </span>
                  </button>
                </li>
              ))}
              {!list.length && <li className="empty">No language called “{q}” yet.</li>}
            </ul>
          </>
        )}
        {tab === "say" && <SayIt said={said} onStamp={(lang) => (show(`Stamped: ${lang} ♥`), setCur(LANGUAGES.findIndex((x) => x.lang === lang)))} />}
        {tab === "passport" && <Passport said={said} onPick={(i) => choose(i)} />}
        </div>
      </div>
      {toast}
    </div>
  );
}

function SayIt({ said, onStamp }: { said: string[]; onStamp: (lang: string) => void }) {
  const [v, setV] = useState("");
  const [res, setRes] = useState<{ kind: "new" | "again" | "close" | "none"; lang?: string; k: number } | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const check = (e: React.FormEvent) => {
    e.preventDefault();
    const found = detect(v);
    const k = Date.now();
    if (!found) {
      setRes({ kind: "none", k });
      sfx.beep();
      return;
    }
    const lang = found.langs[0];
    if (found.close && !said.includes(lang)) {
      setRes({ kind: "close", lang, k });
      return;
    }
    const fresh = stamp(lang);
    setRes({ kind: fresh ? "new" : "again", lang, k });
    if (fresh) {
      sfx.success();
      buzz([12, 40, 12]);
      const r = field.current?.getBoundingClientRect();
      if (r) burst(r.left + r.width / 2, r.top, { n: 22 });
      onStamp(lang);
    } else sfx.pop();
    setV("");
  };
  return (
    <div className="tr-sayit">
      <p className="tr-help">Type “I love you” in any language you know. Every new one gets a stamp in your passport.</p>
      <form onSubmit={check} className="tr-form">
        <input ref={field} value={v} onChange={(e) => setV(e.target.value)} placeholder="Te quiero, Ich liebe dich…" aria-label="Say I love you in any language" autoComplete="off" enterKeyHint="done" />
        <button className="btn" disabled={!v.trim()}>
          Check
        </button>
      </form>
      {res && (
        <div className={`tr-res ${res.kind}`} key={res.k} role="status">
          {res.kind === "new" && (
            <>
              <b>{res.lang}!</b> stamped in your passport. {said.length} of {LANGUAGES.length}.
            </>
          )}
          {res.kind === "again" && (
            <>
              <b>{res.lang}</b> again. Already stamped, but I&apos;ll never get tired of it.
            </>
          )}
          {res.kind === "close" && (
            <>
              So close! Did you mean <b>{res.lang}</b>? Check the spelling.
            </>
          )}
          {res.kind === "none" && <>Hmm, I don&apos;t know that one yet. Try another language?</>}
        </div>
      )}
    </div>
  );
}

function Passport({ said, onPick }: { said: string[]; onPick: (i: number) => void }) {
  if (!said.length)
    return (
      <div className="empty">
        <G n="heart" />
        <p>No stamps yet. Say it back in any language and it lands here.</p>
      </div>
    );
  return (
    <div className="tr-pass">
      <p className="tr-help">
        {said.length} of {LANGUAGES.length} languages. {said.length >= LANGUAGES.length ? "Every single one. Okay, you win ♥" : "Keep going ♥"}
      </p>
      <div className="tr-stamps">
        {said.map((lang, k) => {
          const i = LANGUAGES.findIndex((x) => x.lang === lang);
          return (
            <button key={lang} className={`tr-stamp c${k % 5}`} onClick={() => i >= 0 && onPick(i)} style={{ "--r": `${((k * 37) % 17) - 8}deg` } as React.CSSProperties}>
              <span>{lang}</span>
              <small>♥ said it</small>
            </button>
          );
        })}
      </div>
    </div>
  );
}
