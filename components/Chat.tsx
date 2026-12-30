"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { briefText, settingOptions, startOptions, whoOptions, type Brief } from "@/lib/brief";
import { channels, faqs, site } from "@/lib/site";
import { sports } from "@/lib/sports";

type Msg = { from: "us" | "you"; text: string };
type Step = "start" | "sizes" | "faq" | "sport" | "setting" | "size" | "place" | "start-when" | "who" | "name" | "done" | "person";

const Ctx = createContext<(b?: Brief) => void>(() => {});
/** Opens the chat, optionally with answers the visitor has already given elsewhere on the page. */
export const useChat = () => useContext(Ctx);

const ask: Record<Exclude<Step, "start" | "sizes" | "faq" | "person" | "start-when"> | "start", string> = {
  sport: "Which sport is it for?",
  setting: "Where will it go?",
  size: "How big is the plot? Length × width is enough, or say if you're not sure.",
  place: "Which city or town is the site in?",
  start: "When do you want to start?",
  who: "Which describes you best?",
  name: "And your name?",
  done: "That's everything we need to start. Send it on whichever app you prefer:",
};
const order = ["sport", "setting", "size", "place", "start", "who", "name"] as const;

/** "start" is both the opening menu and the start-date question, so the question has its own step. */
const at = (k: (typeof order)[number] | "done"): Step => (k === "start" ? "start-when" : k);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [log, setLog] = useState<Msg[]>([]);
  const [step, setStep] = useState<Step>("start");
  const [info, setInfo] = useState<Brief>({});
  const [text, setText] = useState("");
  const [copied, setCopied] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const next = useCallback((b: Brief) => order.find((k) => !b[k]) ?? "done", []);

  const show = useCallback((b?: Brief) => {
    opener.current = document.activeElement as HTMLElement;
    setOpen(true);
    if (b) {
      setInfo(b);
      const n = next(b);
      const known = [b.sport, b.colours?.toLowerCase(), b.size].filter(Boolean).join(", ");
      setLog([{ from: "us", text: `${known ? `Noted: ${known}. ` : ""}${ask[n]}` }]);
      setStep(at(n));
    } else {
      setLog((l) => (l.length ? l : [{ from: "us", text: "Hello. What can we help with?" }]));
    }
  }, [next]);

  const close = () => {
    setOpen(false);
    opener.current?.focus?.();
  };

  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);
  useEffect(() => {
    const box = end.current?.parentElement;
    box?.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
  }, [log, step]);

  const say = (you: string, us: string, to: Step) => {
    setLog((l) => [...l, { from: "you", text: you }, { from: "us", text: us }]);
    setStep(to);
    setText("");
    setCopied("");
  };

  const answer = (v: string) => {
    const val = v.trim();
    if (!val) return;
    if (step === "sizes") {
      const s = sports.find((k) => k.name === val);
      if (s) say(val, `${s.name}: ${s.facts.map(([a, b]) => `${a} ${b}`).join(", ")}. With run-off, allow about ${s.total[0]} × ${s.total[1]} m.`, "start");
      return;
    }
    if (step === "faq") {
      const f = faqs.find(([q]) => q === val);
      if (f) say(val, f[1], "start");
      return;
    }
    const key = step === "start-when" ? "start" : step;
    if (!(order as readonly string[]).includes(key)) return;
    const b = { ...info, [key]: val };
    setInfo(b);
    const n = next(b);
    say(val, ask[n], at(n));
  };

  const options =
    step === "sport" || step === "sizes" ? sports.map((s) => s.name)
    : step === "faq" ? faqs.map(([q]) => q)
    : step === "setting" ? settingOptions
    : step === "size" ? ["Not sure yet", "Standard size"]
    : step === "start-when" ? startOptions
    : step === "who" ? whoOptions
    : [];

  const message = briefText(info);
  const ways = channels(message);
  const typing = step === "size" || step === "place" || step === "name" || step === "sport";
  const value = useMemo(() => show, [show]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied("Copied");
    } catch {
      setCopied("Couldn't copy. Select the text above instead.");
    }
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="quick" role="group" aria-label="Contact us">
        <a href={`tel:${site.phones[0].replace(/[^+\d]/g, "")}`}>Call</a>
        {site.whatsapp && <a href={channels(briefText({}))[0].href} target="_blank" rel="noreferrer">WhatsApp</a>}
        <button onClick={() => (open ? close() : show())} aria-expanded={open} aria-controls="chat">{open ? "Close" : "Chat"}</button>
      </div>
      <button className="chat-fab" onClick={() => (open ? close() : show())} aria-expanded={open} aria-controls="chat">
        {open ? "Close" : "Chat with us"}
      </button>
      <div id="chat" ref={panel} tabIndex={-1} className="chat" data-open={open} inert={!open} role="dialog" aria-label="Chat">
        <div className="chat-head">
          <strong>{site.name}</strong>
          <span>Quick answers here. A person replies on your app.</span>
          <button onClick={close} aria-label="Close chat">✕</button>
        </div>
        <div className="chat-log" aria-live="polite">
          {log.map((m, i) => <p key={i} data-from={m.from}>{m.text}</p>)}
          {step === "start" && (
            <div className="chips">
              <button onClick={() => say("Plan a project", ask[next(info)], at(next(info)))}>Plan a project</button>
              <button onClick={() => say("Ask a question", "Here are the ones we hear most.", "faq")}>Ask a question</button>
              <button onClick={() => say("Court sizes", "Which sport?", "sizes")}>Court sizes</button>
              <button onClick={() => say("Talk to a person", ways.length ? "Pick an app. We'll carry on there." : "Leave your project details and we'll take it from there.", ways.length ? "person" : "sport")}>Talk to a person</button>
            </div>
          )}
          {options.length > 0 && <div className="chips">{options.map((o) => <button key={o} onClick={() => answer(o)}>{o}</button>)}</div>}
          {(step === "done" || step === "person") && (
            <div className="handoff">
              {step === "done" && <pre>{message}</pre>}
              {ways.map((w) => (
                <a key={w.name} href={w.href} target={w.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
                  <b>{w.name}</b><span>{w.detail}</span>
                </a>
              ))}
              {step === "done" && <button onClick={copy}>{copied || "Copy the message"}</button>}
              <button onClick={() => { setInfo({}); say("Start again", "Hello. What can we help with?", "start"); }}>Start again</button>
            </div>
          )}
          <div ref={end} />
        </div>
        {typing && (
          <form onSubmit={(e) => { e.preventDefault(); answer(text); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Your answer" autoComplete={step === "name" ? "name" : "off"}
              placeholder={{ size: "30 × 20 m", place: "City or town", name: "Your name", sport: "Or type another sport" }[step as "size"]} />
            <button disabled={!text.trim()}>Send</button>
          </form>
        )}
      </div>
    </Ctx.Provider>
  );
}

/** Opens the chat. Until the page's scripts have loaded, or without them, it is a plain link to WhatsApp. */
export function ChatButton({ children, brief: b, className = "btn" }: { children: React.ReactNode; brief?: Brief; className?: string }) {
  const show = useChat();
  return (
    <a className={className} href={channels(briefText(b ?? {}))[0]?.href} onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      show(b ?? {});
    }}>{children}</a>
  );
}
