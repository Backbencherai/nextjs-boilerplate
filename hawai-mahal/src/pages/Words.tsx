import { useEffect, useRef, useState } from "preact/hooks";
import { air, flat, home } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { say } from "../app/state";
import { canSpeak, CODES, hush, speak, voiceFor } from "../app/voice";
import { COLOURS, Saying } from "../home/saying";
import { buzz } from "../lib/haptic";
import { LANGUAGES } from "../lib/languages";
import { shareText } from "../lib/share";
import { load, save } from "../lib/store";
import { Balloon, Window } from "./parts";

const ALL = LANGUAGES.length, HINDI = LANGUAGES.findIndex((l) => l.lang === "Hindi"), SORTED = LANGUAGES.map((l, i) => ({ ...l, i })).sort((a, b) => a.lang.localeCompare(b.lang));
/** the same thing in 117 languages, one balloon after another */
export function WordsPage({ n: from }: { n?: number }) {
  const start = from ?? load("hm-lang", HINDI), [n, setN] = useState(start), [on, setOn] = useState(false), [all, setAll] = useState(false), [note, setNote] = useState(""), S = useRef<Saying | null>(null), L = useRef({ n: start, all: false, x: 0, y: 0, down: false, popped: 0, here: true }).current, l = LANGUAGES[n], list = useRef<HTMLUListElement>(null);
  useEffect(() => { const u = list.current, o = u?.querySelector<HTMLElement>("[aria-current=true]"); if (u && o && u.clientHeight) u.scrollTo({ top: o.offsetTop - u.clientHeight / 2, behavior: "smooth" }); }, [n]);
  useEffect(() => () => { L.here = false; L.all = false; hush(); save("hm-lang", L.n); }, []);
  const to = (i: number, now = false) => { L.n = (i + ALL) % ALL; setN(L.n); setNote(""); S.current?.say(LANGUAGES[L.n].text, COLOURS[L.n % COLOURS.length], now); if (!now) play("leave", .6); buzz(6); };
  const word = (i: number, done?: () => void) => {
    const q = LANGUAGES[i], v = voiceFor(CODES[q.lang]); S.current?.speak(); setOn(true); const end = () => { if (!L.here) return; setOn(false); done?.(); }; buzz(14);
    if (speak(q.text, v, { rate: .86, word: () => S.current?.speak(), end })) setNote(""); else { play("chime", i % 7); setNote(canSpeak ? `No voice in here speaks ${q.lang}. I'll practise it for you.` : "This browser can't talk. I'll say it to you myself."); setTimeout(end, 1300); }
  };
  const stop = () => { L.all = false; setAll(false); setOn(false); hush(); }, hear = () => { if (on || all) return stop(); word(L.n); }, step = (d: number) => { stop(); to(L.n + d); };
  const every = () => { if (L.all) return stop(); play("tap"); L.all = true; setAll(true); const next = (k: number) => { if (!L.all) return; if (k >= ALL) { stop(); say("That was all of them. I can start again."); return; } if (k) to(L.n + 1); setTimeout(() => { if (L.all) word(L.n, () => setTimeout(() => next(k + 1), 240)); }, k ? 720 : 60); }; next(0); };
  const pop = () => { if (Date.now() - L.popped < 520) return; L.popped = Date.now(); stop(); S.current?.pop(); play("pop"); buzz(18); const i = (L.n + 11 + Math.floor(Math.random() * (ALL - 20))) % ALL; setTimeout(() => { if (!L.here) return; play("inflate"); to(i, true); }, 340); };
  const send = async () => { play("tap"); const r = await shareText(`${l.text}\n(${l.lang}. There are ${ALL - 1} more where that came from.)`); if (r !== "none") say(r === "shared" ? "It is on its way." : "Copied. Paste it in your chat."); };
  return <Window name="117 ways" hue="sky" class="wd" cut make={() => { if (flat.value || !home.value) return null; const s = (S.current = new Saying(air, home.value)); s.say(LANGUAGES[L.n].text, COLOURS[L.n % COLOURS.length]); return { show: (t, dt) => s.at(t, dt), look: (f) => { s.free = f; }, end: () => { s.close(); S.current = null; } }; }}
    over={<div class="wd-p" aria-hidden="true" onPointerDown={(e) => { L.down = true; L.x = e.clientX; L.y = e.clientY; }} onPointerUp={(e) => { if (!L.down) return; L.down = false; const dx = e.clientX - L.x, dy = e.clientY - L.y; if (Math.abs(dx) > 40 || Math.abs(dy) > 60) { S.current?.push(Math.sign(dx) * .5); step(dx > 40 ? -1 : 1); } else { S.current?.push((e.clientX / innerWidth - .5) * -1.2); hear(); } }} onPointerCancel={() => { L.down = false; }}>{flat.value && <span class="wd-f" key={n}><Balloon c={COLOURS[n % COLOURS.length]} h={420} /><b>{l.text}</b></span>}</div>}>
    <p class="wd-n" role="status">{note || `${n + 1} of ${ALL}`}</p><p class="sr" aria-live="polite" lang={CODES[l.lang]}>{l.text}</p>
    <label class="wd-l en">{l.lang}<I n="down" s={18} /><select aria-label="Find a language" value={n} onChange={(e) => { stop(); to(+(e.currentTarget as HTMLSelectElement).value); }}>{SORTED.map((s) => <option key={s.i} value={s.i}>{s.lang}</option>)}</select></label>
    <div class="trio"><button type="button" class="rd" onClick={() => step(-1)} aria-label="The one before"><I n="prev" /></button><button type="button" class="go" onClick={hear}><I n={on || all ? "pause" : "sound"} s={21} />{on || all ? "Stop" : "Hear it"}</button><button type="button" class="rd" onClick={() => step(1)} aria-label="The next one"><I n="next" /></button></div>
    <div class="tri"><button type="button" class="go two" onClick={pop}>Pop it</button><button type="button" class="go two" onClick={every}>{all ? "Enough" : `All ${ALL}`}</button><button type="button" class="go two" onClick={() => void send()}>Send it</button></div>
    <ul class="wd-g" aria-label="All languages" ref={list}>{SORTED.map((s) => <li key={s.i}><button type="button" aria-current={s.i === n} onClick={() => { stop(); if (s.i !== L.n) to(s.i); }}>{s.lang}</button></li>)}</ul>
  </Window>;
}
