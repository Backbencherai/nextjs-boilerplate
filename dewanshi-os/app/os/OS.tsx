"use client";

import { useEffect, useRef, useState } from "react";
import { OSProvider, useOS, type Stage } from "./store";
import Opening from "./Opening";
import FlowerStage from "./FlowerStage";
import Lock from "./Lock";
import Phone from "./Phone";
import Desktop from "./Desktop";
import Island from "./Island";
import Call from "./Call";
import Forever from "./Forever";
import { MusicHost } from "./music";
import { isPhoto } from "./wall";
import { callHer, callNow, useCall } from "./calls";
import { openPaper, useFinale } from "./finale";
import { queue, READY, resume, totalOf } from "./prints";
import { takeIncoming, useIncoming } from "./incoming";
import { load, save } from "../lib/store";
import { listOrders, newId, saveOrder, type Order } from "../lib/boothdb";
import { setupInstall } from "../lib/install";
import { pushChat } from "../apps/chatlog";
import { LANGUAGES } from "../data/languages";
import { call as T, captions, pings as P, us } from "../content";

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
  const [flower, setFlower] = useState<"no" | "yes" | "still">("no");
  // behind a photo nobody can see the flower, so it stops working once the photo has faded in
  const [rest, setRest] = useState(false);
  const photo = isPhoto(os.s.prefs.wallpaper);
  useEffect(() => {
    if (stage !== "lock" || !photo) return setRest(false);
    const t = window.setTimeout(() => setRest(true), 1500);
    return () => clearTimeout(t);
  }, [stage, photo]);

  // someone sent the paper: it comes before everything else, and the opening waits until it is closed
  const paper = useFinale() !== "off" && stage !== "home";
  useEffect(() => {
    openPaper();
    setMounted(true);
    const on = () => void openPaper();
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  useEffect(() => {
    if (stage === "lock") {
      setFromHome(prev.current === "home");
      setLockShown(true);
    }
    if (stage === "boot") {
      setLockShown(false);
      setFromHome(false);
    }
    prev.current = stage;
  }, [stage]);

  return (
    <div className={`os ${mounted ? os.mode : ""} stage-${stage} theme-${os.s.prefs.theme}`}>
      {mounted && stage !== "boot" && (os.mode === "phone" ? <Phone /> : <Desktop />)}
      {mounted && !paper && (stage !== "home" || lockShown) && !(photo && (rest || stage === "home")) && <FlowerStage onReady={setFlower} fade={fromHome} />}
      {mounted && lockShown && <Lock flower={flower} fromHome={fromHome} onGone={() => setLockShown(false)} />}
      {stage === "boot" && !paper && <Opening ready={flower} />}
      {mounted && stage !== "boot" && <Island />}
      {mounted && stage === "home" && <Call />}
      {mounted && (stage === "home" || paper) && <Forever />}
      <MusicHost />
      {mounted && <Scheduler />}
    </div>
  );
}

/* little things that happen on their own: the first message, an "I love you" in a random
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
      o.ping({ app: "messages", title: us.from, body: P.hello, go: { id: "messages" } });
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
      o.ping({ app: "translate", title: `${us.from} · ${l.lang}`, body: l.text, go: { id: "translate", params: { lang: l.lang } } });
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

  useEffect(() => void setupInstall(), []);

  /* Adarsh calls once a day while she is looking around, never in the middle of a film or a photo */
  useEffect(() => {
    if (stage !== "home") return;
    const born = Date.now();
    const t = window.setInterval(() => {
      const o = ref.current;
      if (Date.now() - load<number>("dos-called", 0) < 20 * 3600e3) return clearInterval(t);
      const top = o.top();
      const busy = top && !top.min && ["story", "words", "camera", "games", "update"].includes(top.id);
      if (o.s.prefs.dnd || document.hidden || busy || o.s.pings.length || callNow().phase !== "off") return;
      if (Date.now() - born < (o.s.opened.length >= 3 ? 25000 : 70000)) return;
      save("dos-called", Date.now());
      clearInterval(t);
      callHer();
    }, 4000);
    return () => clearInterval(t);
  }, [stage]);

  // and there is something to say about how it went
  const c = useCall();
  const again = useRef(false);
  useEffect(() => {
    if (c.phase !== "end" || c.end === "cancelled") return;
    const say = (body: string, to: "messages" | "phone") => {
      const top = ref.current.top();
      const reading = top?.id === "messages" && !top.min;
      pushChat({ from: "him", text: body }, !reading);
      // she is looking at the chat already
      if (reading) return;
      if (!ref.current.s.prefs.dnd) ref.current.ping({ app: to, title: us.from, body, go: { id: to } });
    };
    const line = c.end === "declined" ? (again.current ? null : T.declined) : c.end === "missed" ? T.missed : c.secs > 8 && !load<boolean>("dos-talked", false) ? T.ended : null;
    if (c.end === "talked" && c.secs > 8) save("dos-talked", true);
    const a = line ? window.setTimeout(() => say(line, c.end === "missed" ? "phone" : "messages"), 1900) : 0;
    let b = 0;
    if (c.end === "declined" && !again.current) {
      again.current = true;
      b = window.setTimeout(callHer, 9000);
    }
    // the message still goes out after the call screen has closed
    timers.current.push(a, b);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.phase]);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  /* prints: tell her when they are ready, and finish what was left in the printer last time */
  useEffect(() => {
    if (stage === "home") void resume();
  }, [stage]);
  useEffect(() => {
    const on = (e: Event) => {
      const o = (e as CustomEvent<Order>).detail;
      const n = totalOf(o);
      const top = ref.current.top();
      if (ref.current.s.prefs.dnd || (top?.id === "prints" && !top.min)) return;
      ref.current.ping({ app: "prints", title: "Print Shop", body: n === 1 ? "your print is ready ♥" : `your ${n} prints are ready ♥`, go: { id: "prints", params: { tab: "orders" } } });
    };
    window.addEventListener(READY, on);
    return () => window.removeEventListener(READY, on);
  }, []);

  /* something came with the link */
  const mail = useIncoming();
  useEffect(() => {
    if (stage !== "home" || !mail) return;
    const t = window.setTimeout(async () => {
      const l = takeIncoming();
      if (!l) return;
      if (l.kind === "note") {
        pushChat({ from: "him", text: l.text }, true);
        ref.current.ping({ app: "messages", title: `a note from ${us.from}`, body: l.text, go: { id: "messages" } });
        return;
      }
      const now = Date.now();
      const all = await listOrders();
      const o: Order = {
        id: newId(),
        no: all.reduce((m, x) => Math.max(m, x.no), 0) + 1,
        created: now,
        items: l.items.map((i) => ({ src: `photo:${i.id}`, kind: "polaroid", size: i.size, qty: i.qty, caption: captions[i.id] ?? "" })),
        finish: l.matte ? "matte" : "glossy",
        name: l.name || us.her,
        note: l.note,
        status: "placed",
        done: 0,
        history: [{ status: "placed", at: now }],
        sent: true,
      };
      await saveOrder(o);
      queue(o);
      ref.current.ping({ app: "prints", title: "New print order", body: `${o.name} wants ${totalOf(o)} ${totalOf(o) === 1 ? "print" : "prints"}`, go: { id: "prints", params: { tab: "orders" } } });
    }, 1600);
    return () => clearTimeout(t);
  }, [stage, mail]);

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
