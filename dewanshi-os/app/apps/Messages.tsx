"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { bumpBadges } from "../os/badges";
import { useOS, type AppId } from "../os/store";
import { useWide } from "../os/size";
import { AppIcon, G } from "../os/icons";
import { callHim } from "../os/calls";
import { call as T, captions, chat, facePos, full, thumb, BOTH } from "../content";
import { detect } from "../lib/detect";
import { load, save } from "../lib/store";
import { sfx } from "../lib/sfx";
import { rain } from "../lib/burst";
import { pick } from "./ui";
import { CHAT_EVENT, editChat, pushChat, readChat, stamp, type Msg } from "./chatlog";

const LINKS: Partial<Record<AppId, string>> = {
  translate: "117 ways to say it",
  photos: "every photo of us",
  mail: "letters for the hard days",
  music: "our song",
};

/** what comes back */
function answer(text: string): Omit<Msg, "id" | "t">[] {
  const t = text.toLowerCase();
  if (/^[\s♥❤️💕💖💗💓💞💘🥰😍😘🫶]+$/u.test(text)) return [{ from: "him", text: pick(["🥹♥", "♥♥♥", "stop it I'm blushing"]) }];
  const found = detect(text);
  if (found && found.langs[0] !== "English") {
    const lang = found.langs[0];
    stamp(lang);
    return [{ from: "him", text: pick(chat.sayit).replace("{lang}", lang) }];
  }
  for (const r of chat.rules) {
    if (r.match.some((m) => t.includes(m))) {
      const out: Omit<Msg, "id" | "t">[] = [{ from: "him", text: pick(r.reply) }];
      if ("photo" in r && r.photo) out.push({ from: "him", photo: pick(BOTH) });
      return out;
    }
  }
  if (found) {
    stamp("English");
    return [{ from: "him", text: pick(["I love you more. always ♥", "say it again 🥹", "22,001 ♥"]) }];
  }
  return [{ from: "him", text: pick(chat.fallback) }];
}

export default function Messages({ visible, params, nonce }: AppProps) {
  const os = useOS();
  const wide = useWide();
  const [log, setLog] = useState<Msg[]>(() => readChat());
  const [step, setStep] = useState(() => load<number>("dos-chat-step", 0));
  const [scriptTyping, setScriptTyping] = useState(false);
  const [replyTyping, setReplyTyping] = useState(false);
  const typing = scriptTyping || replyTyping ? 1 : 0;
  const [draft, setDraft] = useState("");
  const body = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const replyTimer = useRef<number[]>([]);

  // reading it counts as seen
  useEffect(() => {
    if (!visible) return;
    save("dos-chat-seen", true);
    bumpBadges();
  }, [visible, log.length]);

  useEffect(() => {
    const on = () => setLog(readChat());
    window.addEventListener(CHAT_EVENT, on);
    return () => window.removeEventListener(CHAT_EVENT, on);
  }, []);

  // a draft from another app (a reply to a letter, say)
  useEffect(() => {
    if (typeof params?.draft === "string") {
      setDraft(params.draft);
      window.setTimeout(() => input.current?.focus(), 450);
    }
  }, [nonce, params?.draft]);

  // the first conversation, one message at a time
  useEffect(() => {
    if (!visible || step >= chat.script.length) return;
    const item = chat.script[step];
    const len = item.text?.length ?? 24;
    setScriptTyping(true);
    const t = window.setTimeout(
      () => {
        setScriptTyping(false);
        pushChat({ from: "him", ...item });
        sfx.tick();
        const next = step + 1;
        save("dos-chat-step", next);
        setStep(next);
      },
      step === 0 ? 900 : 650 + Math.min(1700, len * 26)
    );
    return () => {
      clearTimeout(t);
      setScriptTyping(false);
    };
  }, [step, visible]);

  useEffect(() => () => replyTimer.current.forEach(clearTimeout), []);

  // keep the newest message in view
  useLayoutEffect(() => {
    const b = body.current;
    if (b) b.scrollTo({ top: b.scrollHeight, behavior: log.length > 1 ? "smooth" : "auto" });
  }, [log.length, typing]);

  const send = (text: string) => {
    const v = text.trim();
    if (!v) return;
    pushChat({ from: "her", text: v });
    sfx.pop();
    setDraft("");
    if (/[♥❤💕💖💗💓💞💘🥰😍🫶]/u.test(v)) rain(26);
    // the answer is to the latest thing she said
    replyTimer.current.forEach(clearTimeout);
    setReplyTyping(false);
    const out = answer(v);
    const a = window.setTimeout(() => setReplyTyping(true), 600);
    const b = window.setTimeout(
      () => {
        setReplyTyping(false);
        out.forEach((m, k) =>
          replyTimer.current.push(
            window.setTimeout(() => {
              pushChat(m);
              sfx.tick();
            }, k * 700)
          )
        );
      },
      1300 + Math.min(1400, (out[0].text?.length ?? 10) * 30)
    );
    replyTimer.current = [a, b];
  };

  const heart = (id: number) => {
    editChat((l) => l.map((m) => (m.id === id ? { ...m, heart: !m.heart } : m)));
    sfx.pop();
  };

  const lastHer = [...log].reverse().find((m) => m.from === "her");
  const lastIsHer = log.length > 0 && log[log.length - 1].from === "her";

  return (
    <div className={`app msg-app ${wide ? "wide" : ""}`}>
      {wide && <Side typing={typing > 0} log={log} />}
      <div className="msg-chat">
      <header className="msg-head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="msg-av" src={thumb(chat.avatar)} alt="" />
        <div className="msg-who">
          <b>{chat.name} ♥</b>
          <small>{typing > 0 ? "typing…" : "online"}</small>
        </div>
        <button className="ibtn msg-call" onClick={callHim} aria-label={`Call ${chat.name}`}>
          <G n="phone" />
        </button>
      </header>

      <div className="msg-body" ref={body} aria-live="polite">
        <p className="msg-day">Today</p>
        {log.map((m, k) => {
          const prev = log[k - 1];
          const next = log[k + 1];
          const first = !prev || prev.from !== m.from;
          const last = !next || next.from !== m.from;
          return (
            <div key={m.id} className={`bub-row ${m.from} ${first ? "first" : ""} ${last ? "last" : ""}`}>
              {m.photo ? (
                <button className="bub-photo" onClick={(e) => (e.detail === 2 ? heart(m.id) : os.open("photos", { photo: m.photo }, e.currentTarget))} aria-label="Open this photo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={thumb(m.photo)} alt="" />
                  {m.heart && <span className="bub-heart">♥</span>}
                </button>
              ) : (
                <div className="bub" onClick={(e) => e.detail === 2 && heart(m.id)}>
                  {m.text}
                  {m.heart && <span className="bub-heart">♥</span>}
                </div>
              )}
              {m.link && (
                <button className="bub-link" onClick={(e) => os.open(m.link as AppId, undefined, e.currentTarget)}>
                  <AppIcon id={m.link as AppId} />
                  <span>
                    <b>Open {m.link[0].toUpperCase() + m.link.slice(1)}</b>
                    <small>{LINKS[m.link as AppId] ?? "on your phone"}</small>
                  </span>
                  <G n="next" />
                </button>
              )}
              {lastIsHer && m === lastHer && <span className="msg-read">{typing > 0 ? "Read" : "Delivered"}</span>}
            </div>
          );
        })}
        {typing > 0 && (
          <div className="bub-row him first last">
            <div className="bub typing" aria-label="Adarsh is typing">
              <i />
              <i />
              <i />
            </div>
          </div>
        )}
        <p className="msg-tip">double-tap a message to heart it</p>
      </div>

      <div className="msg-quick" role="group" aria-label="Quick replies">
        {chat.quick.map((q) => (
          <button key={q} onClick={() => send(q)}>
            {q}
          </button>
        ))}
      </div>
      <form
        className="msg-compose"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <input
          ref={input}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Say it in any language…"
          aria-label="Message Adarsh"
          enterKeyHint="send"
          autoComplete="off"
          maxLength={400}
        />
        <button className="msg-send" disabled={!draft.trim()} aria-label="Send">
          <G n="send" />
        </button>
      </form>
      </div>
    </div>
  );
}

/* where there is room: the person on the other end, and the photos of both of them */
const SHARED = ["014", "042", "053", "040", "049", "039", "062", "041", "064"];
function Side({ typing, log }: { typing: boolean; log: Msg[] }) {
  const os = useOS();
  const hearts = log.filter((m) => m.heart && m.text);
  return (
    <aside className="msg-side" aria-label={`About ${chat.name}`}>
      <div className="msg-card">
        <span className="msg-face">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={full(T.photo)} alt="" style={{ objectPosition: facePos(T.photo) }} />
        </span>
        <h2>{chat.name} ♥</h2>
        <p>{typing ? "typing…" : "online, always for you"}</p>
        <div className="msg-acts">
          <button onClick={callHim}>
            <G n="phone" />
            Call
          </button>
          <button onClick={(e) => os.open("photos", { tab: "library" }, e.currentTarget)}>
            <G n="image" />
            Photos
          </button>
          <button onClick={(e) => os.open("settings", { page: "note" }, e.currentTarget)}>
            <G n="link" />
            Love note
          </button>
        </div>
      </div>
      <h3>Photos</h3>
      <div className="msg-shared">
        {SHARED.map((id) => (
          <button key={id} onClick={(e) => os.open("photos", { photo: id }, e.currentTarget)} aria-label={captions[id]}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumb(id)} alt="" style={{ objectPosition: facePos(id) }} />
          </button>
        ))}
      </div>
      <h3>Hearted</h3>
      {hearts.length ? (
        <ul className="msg-loved">
          {hearts.slice(-4).map((m) => (
            <li key={m.id}>
              <G n="heartFill" />
              <span>{m.text}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="msg-none">Double-tap a message and it’s kept here.</p>
      )}
    </aside>
  );
}
