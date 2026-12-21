"use client";

import { useEffect, useRef, useState } from "react";
import { OSProvider, useOS, type Stage } from "./store";
import Boot from "./Boot";
import Lock from "./Lock";
import Phone from "./Phone";
import Desktop from "./Desktop";
import Pings from "./Pings";
import { MusicHost } from "./music";
import { load } from "../lib/store";
import { LANGUAGES } from "../data/languages";
import { pings as P, us } from "../content";

export default function OS() {
  return (
    <OSProvider>
      <Shell />
    </OSProvider>
  );
}

function Shell() {
  const os = useOS();
  const { stage } = os.s;
  const [mounted, setMounted] = useState(false);
  // the lock screen stays on screen while it slides away
  const [lockShown, setLockShown] = useState(false);
  const prev = useRef<Stage>("boot");
  const [fromHome, setFromHome] = useState(false);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (stage === "lock") {
      setFromHome(prev.current === "home");
      setLockShown(true);
    }
    if (stage === "boot") setLockShown(false);
    prev.current = stage;
  }, [stage]);

  return (
    <div className={`os ${mounted ? os.mode : ""} stage-${stage} theme-${os.s.prefs.theme}`}>
      {mounted && stage !== "boot" && (os.mode === "phone" ? <Phone /> : <Desktop />)}
      {mounted && lockShown && <Lock fromHome={fromHome} onGone={() => setLockShown(false)} />}
      {stage === "boot" && <Boot />}
      {mounted && stage === "home" && <Pings />}
      <MusicHost />
      {mounted && <Scheduler />}
    </div>
  );
}

/* little things that happen on their own: his first message, an "I love you" in a random
   language now and then, and an update that appears once she has looked around */
function Scheduler() {
  const os = useOS();
  const ref = useRef(os);
  useEffect(() => {
    ref.current = os;
  });
  const { stage, update } = os.s;
  const opened = os.s.opened.length;

  useEffect(() => {
    if (stage !== "home" || load<boolean>("dos-chat-seen", false)) return;
    const t = window.setTimeout(() => {
      const o = ref.current;
      if (o.s.prefs.dnd || o.top()?.id === "messages" || load<boolean>("dos-chat-seen", false)) return;
      o.ping({ app: "messages", title: us.him, body: P.hello, go: { id: "messages" } });
    }, 3500);
    return () => clearTimeout(t);
  }, [stage]);

  useEffect(() => {
    if (stage !== "home") return;
    let sent = 0;
    const t = window.setInterval(() => {
      const o = ref.current;
      if (sent >= 5 || o.s.prefs.dnd || document.hidden) return;
      sent += 1;
      const l = LANGUAGES[1 + Math.floor(Math.random() * (LANGUAGES.length - 1))];
      o.ping({ app: "translate", title: `${us.him} · ${l.lang}`, body: l.text, go: { id: "translate", params: { lang: l.lang } } });
    }, 75000);
    return () => clearInterval(t);
  }, [stage]);

  useEffect(() => {
    if (stage !== "home" || update !== "none") return;
    const offer = () => {
      const o = ref.current;
      if (o.s.update !== "none") return;
      o.setUpdate("available");
      if (!o.s.prefs.dnd) o.ping({ app: "update", title: "Software Update", body: P.update, go: { id: "update" } });
    };
    const t = window.setTimeout(offer, opened >= 5 ? 2500 : 150000);
    return () => clearTimeout(t);
  }, [stage, update, opened]);

  // Esc closes the app on top, unless the app used it for something of its own
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const el = e.target as HTMLElement | null;
      // the first Esc leaves a text field, the next one closes the app
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return el.blur();
      window.setTimeout(() => {
        const o = ref.current;
        if (e.defaultPrevented || o.s.stage !== "home") return;
        const top = o.top();
        if (top && !top.min) o.close(top.id);
      }, 0);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return null;
}
