"use client";

import { useRef, useState } from "react";
import type { AppProps } from "../os/registry";
import { G } from "../os/icons";
import { gsap, reduced } from "../lib/gsap";
import { sfx } from "../lib/sfx";
import { useLocal } from "./ui";

const FILES = [
  { name: "doubts.txt", kind: "txt", size: "0 KB", why: "It was never true." },
  { name: "distance.zip", kind: "zip", size: "0 km", why: "Compressed to nothing. You always feel close." },
  { name: "bad days.png", kind: "img", size: "a few", why: "We got through every one of them." },
  { name: "overthinking.log", kind: "txt", size: "too big", why: "Deleted. I’m not going anywhere." },
  { name: "arguments_v2.doc", kind: "doc", size: "tiny", why: "We always make up anyway." },
  { name: "goodbyes.mp3", kind: "audio", size: "0:00", why: "Only see-you-soons from now on." },
];

function FileIc({ kind }: { kind: string }) {
  const color: Record<string, string> = { txt: "#8e8e93", zip: "#b08a5a", img: "#34c759", doc: "#2f7bf6", audio: "#ff375f" };
  return (
    <svg className="tr-file-ic" viewBox="0 0 32 40" aria-hidden="true">
      <path d="M4 3h16l8 8v26H4z" fill="#fff" stroke="#d1d1d6" />
      <path d="M20 3v8h8" fill="#f2f2f7" stroke="#d1d1d6" />
      <rect x="7" y="26" width="18" height="7" rx="2" fill={color[kind] ?? "#8e8e93"} />
    </svg>
  );
}

/* Trash: the things we threw away */
export default function Trash(_: AppProps) {
  const [empty, setEmpty] = useLocal<boolean>("dos-trash-empty", false);
  const [why, setWhy] = useState<number | null>(null);
  const [going, setGoing] = useState(false);
  const list = useRef<HTMLUListElement>(null);

  const emptyIt = () => {
    if (going) return;
    setGoing(true);
    setWhy(null);
    sfx.whoosh();
    const rows = list.current?.querySelectorAll("li");
    if (!rows || reduced()) {
      setEmpty(true);
      setGoing(false);
      return;
    }
    gsap.to(rows, {
      x: () => gsap.utils.random(260, 420),
      y: () => gsap.utils.random(-140, -40),
      rotation: () => gsap.utils.random(-50, 50),
      scale: 0.3,
      opacity: 0,
      duration: 0.7,
      ease: "power2.in",
      stagger: 0.07,
      onComplete: () => {
        sfx.chime();
        setEmpty(true);
        setGoing(false);
      },
    });
  };

  return (
    <div className="app trs-app">
      <div className="trs-bar">
        <span className="trs-count">{empty ? "Empty" : `${FILES.length} items`}</span>
        <button className="btn sm soft" onClick={emptyIt} disabled={empty || going}>
          Empty Trash
        </button>
      </div>
      {empty ? (
        <div className="trs-empty">
          <span className="trs-heart" aria-hidden="true">
            <G n="heartFill" />
          </span>
          <b>Only us left ♥</b>
          <p>Nothing in here can come back. Good.</p>
          <button className="link" onClick={() => setEmpty(false)}>
            Look again
          </button>
        </div>
      ) : (
        <ul className="trs-list" ref={list}>
          {FILES.map((f, k) => (
            <li key={f.name}>
              <button className={`trs-row ${why === k ? "on" : ""}`} onClick={() => setWhy(why === k ? null : k)} aria-expanded={why === k}>
                <FileIc kind={f.kind} />
                <span className="trs-name">{f.name}</span>
                <span className="trs-size">{f.size}</span>
              </button>
              {why === k && (
                <p className="trs-why">
                  “{f.name}” can’t be opened. {f.why}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
