"use client";

import { useEffect, useState } from "react";
import { content } from "../content";
import { openSite } from "./events";

const WORDS = ["I love you", "Je t'aime", "愛してる", "Te amo", "사랑해", "Ti amo", "Ich liebe dich", "আমি তোমাকে ভালোবাসি", "Seni seviyorum", "Σ' αγαπώ"];

export default function Intro() {
  const [state, setState] = useState<"show" | "leaving" | "gone">("show");
  const [word, setWord] = useState(0);
  const [ready, setReady] = useState(false); // only invite a tap once the page can respond to it

  useEffect(() => {
    document.documentElement.classList.add("locked");
    setReady(true);
    const id = setInterval(() => setWord((w) => (w + 1) % WORDS.length), 1400);
    return () => {
      clearInterval(id);
      document.documentElement.classList.remove("locked");
    };
  }, []);

  const open = () => {
    if (state !== "show") return;
    openSite();
    setState("leaving");
    document.documentElement.classList.remove("locked");
    window.scrollTo(0, 0);
    setTimeout(() => setState("gone"), 1300);
  };

  if (state === "gone") return null;
  return (
    <div className={`intro ${state} ${ready ? "ready" : ""}`} onClick={open} role="button" aria-label="Open" tabIndex={0} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && open()}>
      <svg className="intro-heart" viewBox="0 0 32 29" aria-hidden>
        <path pathLength={1} d="M16 28.5S1 19.3 1 9.2C1 4.6 4.6 1 9 1c3 0 5.6 1.7 7 4.2C17.4 2.7 20 1 23 1c4.4 0 8 3.6 8 8.2 0 10.1-15 19.3-15 19.3z" />
      </svg>
      <h1 className="intro-title">{content.introTitle}</h1>
      <p className="intro-word" key={word}>
        {WORDS[word]}
      </p>
      <p className="intro-hint">{content.introHint}</p>
    </div>
  );
}
