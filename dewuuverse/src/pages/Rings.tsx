import { signal } from "@preact/signals";
import { useEffect, useState } from "preact/hooks";
import { LANGUAGES } from "../lib/languages";
import { COUNT } from "../space/words";
import { theRing } from "../app/ways";
import { CODES, hush, speak, voiceFor } from "../app/voice";
import { play } from "../app/sound";
import * as music from "../app/music";
import { I } from "../app/icons";
import { Top } from "./parts";

const list = signal(false);
export function RingsPage() {
  const r = theRing(), n = r.n.value, l = r.lang, code = LANGUAGES.indexOf(l), [num, set] = useState(""), [q, find] = useState("");
  useEffect(() => { const key = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest?.("input")) return; if (e.key === "ArrowRight") r.go(r.n.value + 1); if (e.key === "ArrowLeft") r.go(r.n.value - 1); if (e.key === "Escape" && list.value) { e.preventDefault(); e.stopImmediatePropagation(); list.value = false; } }; addEventListener("keydown", key, true); return () => { removeEventListener("keydown", key, true); list.value = false; hush(); }; }, []);
  const can = voiceFor(CODES[l.lang]), say = () => { play("tap"); music.level(.12, .3); const louder = () => music.level(.5, 1.2); if (!speak(l.text, can, { rate: .84, end: louder })) louder(); };
  return (
    <section class="im rings">
      <Top name="The Rings" />
      <div class="im-b">
        <div class="ri-w" key={n}><p class="ri-l" dir="auto">{l.text}</p><p class="im-s">{l.lang}. Number {(n + 1).toLocaleString("en-US")} of 22,000</p></div>
        <div class="im-a">
          {can && <button type="button" class="go two sq" aria-label={`Hear it in ${l.lang}`} onClick={say}><I n="sound" /></button>}
          <button type="button" class="go" onClick={() => r.go(Math.floor(Math.random() * COUNT))}>Take me to another one</button>
          <button type="button" class="go two" onClick={() => { play("tap"); list.value = true; }}>Languages</button>
        </div>
        <form class="ri-f" onSubmit={(e) => { e.preventDefault(); const v = Math.round(Number(num.replace(/\D/g, ""))); if (v >= 1 && v <= COUNT) { r.go(v - 1); set(""); (document.activeElement as HTMLElement)?.blur(); } else play("no"); }}><label><span>Fly to number</span><input inputMode="numeric" value={num} onInput={(e) => set(e.currentTarget.value.replace(/\D/g, "").slice(0, 5))} placeholder="1710" aria-label="A number from 1 to 22,000" /></label><button type="submit" class="round" aria-label="Fly there"><I n="next" /></button></form>
      </div>
      {list.value && <div class="ri-all" role="dialog" aria-label="All languages"><header class="tp"><h1>117 languages</h1><button type="button" class="round" aria-label="Close" onClick={() => { play("tap"); list.value = false; }}><I n="close" /></button></header><label class="ri-q"><span class="sr">Search</span><input value={q} onInput={(e) => find(e.currentTarget.value)} placeholder="Search a language" /></label><ul>{LANGUAGES.map((x, i) => [x, i] as const).filter(([x]) => `${x.lang} ${x.text}`.toLowerCase().includes(q.trim().toLowerCase())).map(([x, i]) => <li key={x.lang}><button type="button" class={i === code ? "on" : ""} onClick={() => { list.value = false; r.speak(i); }}><b dir="auto">{x.text}</b><span>{x.lang}</span></button></li>)}</ul></div>}
    </section>
  );
}
