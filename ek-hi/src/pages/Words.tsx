import { useEffect, useRef, useState } from "preact/hooks";
import { dress } from "../act/road";
import { air, film, flat, home } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { back, go, say, shiver } from "../app/state";
import { canSpeak, CODES, hush, speak, voiceFor } from "../app/voice";
import { Street } from "../home/street";
import { buzz } from "../lib/haptic";
import { LANGUAGES } from "../lib/languages";
import { shareText } from "../lib/share";
import { load, save } from "../lib/store";
import { Room, Window } from "./parts";

const ALL = LANGUAGES.length, HINDI = LANGUAGES.findIndex((l) => l.lang === "Hindi"), SORTED = LANGUAGES.map((l, i) => ({ ...l, i })).sort((a, b) => a.lang.localeCompare(b.lang));
/** every language is one domino: who says it, and what */
function Every({ now, pick }: { now: number; pick: (i: number) => void }) {
  return <Room name="All 117" hue="green" class="ev"><p class="lead">Choose one. I'll knock over everything in between.</p><ul class="lgs">{SORTED.map((s, k) => { const [bg, ink] = dress(s.i); return <li key={s.i}><button type="button" class="tl lg" aria-current={s.i === now} style={{ "--c": bg, "--k": ink, "--i": Math.min(18, k) }} onClick={() => pick(s.i)}><span>{s.lang}</span><b lang={CODES[s.lang]}>{s.text}</b></button></li>; })}</ul></Room>;
}
/** the same thing in 117 languages, one tile after another */
export function WordsPage({ n: from, all: grid }: { n?: number; all?: boolean }) {
  const start = from ?? load("eh-lang", HINDI), [n, setN] = useState(start), [on, setOn] = useState(false), [all, setAll] = useState(false), [note, setNote] = useState(""), S = useRef<Street | null>(null), L = useRef({ n: start, all: false, id: -1, x: 0, y: 0, t: 0, v: 0, far: false, here: true }).current, l = LANGUAGES[n];
  useEffect(() => () => { L.here = false; L.all = false; hush(); save("eh-lang", L.n); }, []);
  const show = (i: number) => { if (i === L.n) return; L.n = i; setN(i); setNote(""); };
  const to = (i: number) => { const k = (i + ALL) % ALL; show(k); S.current?.to(k); if (flat.value) play("hit", 4); };
  const word = (i: number, done?: () => void) => {
    const q = LANGUAGES[i], v = voiceFor(CODES[q.lang]); S.current?.speak(); setOn(true); const end = () => { if (!L.here) return; setOn(false); done?.(); }; if (shiver.value) buzz(12);
    if (speak(q.text, v, { rate: .86, word: () => S.current?.speak(.8), end })) setNote(""); else { play("chime", i % 7); setNote(canSpeak ? `No voice in here speaks ${q.lang}. I'll practise it for you.` : "This browser can't talk. I'll say it to you myself."); setTimeout(end, 1300); }
  };
  const stop = () => { L.all = false; setAll(false); setOn(false); hush(); }, hear = () => { if (on || all) return stop(); word(L.n); }, step = (d: number) => { stop(); to(L.n + d); };
  const every = () => { if (L.all) return stop(); play("tap"); L.all = true; setAll(true); const next = (k: number) => { if (!L.all) return; if (k >= ALL) { stop(); say("That was all of them. I can start again."); return; } if (k) to(L.n + 1); setTimeout(() => { if (L.all) word(L.n, () => setTimeout(() => next(k + 1), 200)); }, k ? 520 : 60); }; next(0); };
  const send = async () => { play("tap"); const r = await shareText(`${l.text}\n(${l.lang}. There are ${ALL - 1} more where that came from.)`); if (r !== "none") say(r === "shared" ? "It is on its way." : "Copied. Paste it in your chat."); };
  useEffect(() => { const key = (e: KeyboardEvent) => { if (grid || (e.target as HTMLElement).tagName === "SELECT") return; const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0; if (d) { e.preventDefault(); step(d); } }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, [grid]);
  const down = (e: PointerEvent) => { if (e.button > 0 || L.id >= 0) return; L.id = e.pointerId; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* fine */ } L.x = e.clientX; L.y = e.clientY; L.t = e.timeStamp; L.v = 0; L.far = false; };
  const move = (e: PointerEvent) => { if (e.pointerId !== L.id) return; const dx = e.clientX - L.x, dy = e.clientY - L.y, d = Math.abs(dx) >= Math.abs(dy) ? -dx / innerWidth : -dy / innerHeight; if (!L.far && Math.hypot(dx, dy) > 7) { L.far = true; stop(); } if (!L.far) return; L.v = d / Math.max(.02, (e.timeStamp - L.t) / 1000); S.current?.pull(d); };
  const up = (e: PointerEvent) => { if (e.pointerId !== L.id) return; L.id = -1; if (L.far) { S.current?.let(L.v); if (S.current) show(S.current.now); else step(L.v > 0 ? 1 : -1); return; } const k = S.current?.under((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2) ?? -1; if (k >= 0 && k !== L.n) { stop(); to(k); } else hear(); };
  return <><div inert={grid}><Window name="117 ways" hue="green" class="wd" side={<button type="button" class="tl rd" aria-label="All languages at once" onClick={() => { stop(); play("tap"); go({ id: "words", all: true }); }}><I n="grid" /></button>}
    make={() => { if (flat.value || !home.value || !film.road) return null; const s = (S.current = new Street(air, home.value, film, film.road, L.n)); if (import.meta.env.DEV) Object.assign(window, { __street: s }); s.passed = (k, standing, fast) => { if (!fast) { play(standing ? "up" : "hit", standing ? .35 : 3 + (k % 3)); if (!standing && shiver.value) buzz(8); } if (!L.all) show(s.now); }; return { show: (t, dt) => s.at(t, dt), look: (f) => { s.free = f; }, end: () => { s.close(); S.current = null; } }; }}
    over={<div class="ph-o" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>{flat.value && <span class="tl lg big" key={n} style={{ "--c": dress(n)[0], "--k": dress(n)[1] }}><b lang={CODES[l.lang]}>{l.text}</b></span>}</div>}>
    <label class="wd-l" style={{ "--s": Math.min(1, 13.5 / l.lang.length) }}>{l.lang}<I n="next" s={20} /><select aria-label="Find a language" value={n} onChange={(e) => { stop(); to(+(e.currentTarget as HTMLSelectElement).value); }}>{SORTED.map((s) => <option key={s.i} value={s.i}>{s.lang}</option>)}</select></label><p class="sr" aria-live="polite" lang={CODES[l.lang]}>{l.text}</p><p class="nn" role="status">{note || `${n + 1} of ${ALL}`}</p>
    <div class="trio"><button type="button" class="tl rd" onClick={() => step(-1)} aria-label="The one before"><I n="prev" /></button><button type="button" class="tl bt red" onClick={hear}><I n={on || all ? "pause" : "sound"} s={21} />{on || all ? "Stop" : "Hear it"}</button><button type="button" class="tl rd" onClick={() => step(1)} aria-label="Push the next one"><I n="next" /></button></div>
    <div class="lnk"><button type="button" class="ln" onClick={every}>{all ? "Enough" : "Hear all 117"}</button><button type="button" class="ln" onClick={() => void send()}>Send it</button></div>
  </Window></div>{grid && <Every now={n} pick={(i) => { play("tap"); back(); setTimeout(() => to(i), 380); }} />}</>;
}
