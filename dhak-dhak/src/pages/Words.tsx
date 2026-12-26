import { useEffect, useRef, useState } from "preact/hooks";
import { film, flat } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { calm, say, tall } from "../app/state";
import { canSpeak, CODES, hush, speak, voiceFor } from "../app/voice";
import { LEGS } from "../film/film";
import { Word } from "../flat/Flat";
import { Seat } from "../home/place";
import { buzz } from "../lib/haptic";
import { LANGUAGES } from "../lib/languages";
import { shareText } from "../lib/share";
import { load, save } from "../lib/store";
import type { Count } from "../scenes/count";
import { Live, useShow } from "./parts";

const ALL = LANGUAGES.length, ROWS = ALL / 3, HERE = LEGS.findIndex((l) => l.id === "count"), HINDI = LANGUAGES.findIndex((l) => l.lang === "Hindi"), SORTED = LANGUAGES.map((l, i) => ({ ...l, i })).sort((a, b) => a.lang.localeCompare(b.lang)), mod = (a: number, n: number) => ((a % n) + n) % n;
/** The golden drum of chamber one. A finger turns it, and every word on it can be heard. */
export function WordsPage({ n: from }: { n?: number }) {
  const start = from ?? load("dd-lang", HINDI), [n, setN] = useState(start), [on, setOn] = useState(false), [all, setAll] = useState(false), [note, setNote] = useState(""), ready = flat.value || !!film.value?.acts[HERE] || false, [here, setHere] = useState(ready), room = useRef({ x: 0, y: 0, w: innerWidth, h: innerHeight * .5 }).current, seat = useRef(new Seat()).current;
  const L = useRef({ row: Math.floor(start / 3) - 2.4, col: start % 3, to: Math.floor(start / 3), side: start % 3, vr: 0, press: false, x: 0, y: 0, moved: 0, t: 0, n: start, lit: 0, talk: 0, all: false, last: 0, x0: 0 }).current;
  useShow(() => ({ show: (t, dt) => {
    const act = film.value?.acts[HERE] as Count | null; if (!act) return null; if (!here) setHere(true); const whole = !tall.value;
    if (!L.press) { const k = 60, z = 2 * Math.sqrt(k) * (calm.value ? 1 : .82); for (let i = 0, m = Math.max(1, Math.ceil(dt * 120)); i < m; i++) { const q = dt / m; L.vr += (k * (L.to - L.row) - z * L.vr) * q; L.row += L.vr * q; } L.col += (L.side - L.col) * (1 - Math.exp(-dt * 7)); }
    const r = Math.round(L.row), i = mod(r, ROWS) * 3 + Math.round(L.col); if (r !== L.last) { L.last = r; play("pluck", .7); buzz(5); } if (i !== L.n) { L.n = i; setN(i); }
    L.talk *= Math.exp(-dt * 1.6); const want = L.press ? .16 : .42 + 1.25 * L.talk; L.lit += (want - L.lit) * (1 - Math.exp(-dt * 6)); return act.near(L.row, L.col, L.lit * (1 + .06 * Math.sin(t * 5)), t, seat.at(room, act.stage, dt), whole, L.n + 1, calm.value ? 0 : Math.sin(t * .4) * .03);
  }, end: () => (film.value?.acts[HERE] as Count | null)?.plain() }));
  useEffect(() => { const id = setInterval(() => { if (film.value?.acts[HERE]) { setHere(true); clearInterval(id); } }, 400); return () => { clearInterval(id); L.all = false; hush(); save("dd-lang", L.n); }; }, []);
  const turn = (i: number) => { const r = Math.floor(i / 3), now = Math.round(L.to), d = mod(r - mod(now, ROWS) + ROWS / 2, ROWS) - ROWS / 2; L.to = now + Math.round(d); L.side = i % 3; if (flat.value) { L.n = i; setN(i); } };
  const word = (i: number, done?: () => void) => {
    const l = LANGUAGES[i], v = voiceFor(CODES[l.lang]); L.talk = 1; setOn(true); const end = () => { setOn(false); done?.(); }; buzz(14);
    if (speak(l.text, v, { rate: .86, word: () => (L.talk = 1), end })) setNote(""); else { play("chime", i % 7); setNote(canSpeak ? `Nobody in this phone speaks ${l.lang}. I'll practise it for you.` : "This browser can't talk. I'll say it to you myself."); setTimeout(end, 1300); }
  };
  const hear = () => { if (on || all) { stop(); return; } word(L.n); }, stop = () => { L.all = false; setAll(false); setOn(false); hush(); };
  const step = (d: number) => { stop(); setNote(""); turn(mod(L.side + 3 * mod(Math.round(L.to), ROWS) + d, ALL)); };
  const every = () => { if (L.all) { stop(); return; } play("tap"); L.all = true; setAll(true); const next = (i: number, k: number) => { if (!L.all) return; if (k >= ALL) { stop(); say("That was all of them. I can start again."); return; } turn(i); setTimeout(() => { if (L.all) word(i, () => setTimeout(() => next((i + 1) % ALL, k + 1), 260)); }, 560); }; next(L.n, 0); };
  const send = async () => { play("tap"); const l = LANGUAGES[n], r = await shareText(`${l.text}\n(${l.lang}. There are ${ALL - 1} more where that came from.)`); if (r !== "none") say(r === "shared" ? "It is on its way." : "Copied. Paste it in your chat."); };
  const down = (e: PointerEvent) => { if (e.button > 0) return; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* fine */ } stop(); L.press = true; L.x = L.x0 = e.clientX; L.y = e.clientY; L.t = e.timeStamp; L.moved = 0; L.vr = 0; }, move = (e: PointerEvent) => { if (!L.press) return; const px = room.w / (tall.value ? .60 : 1.90) * .0693, dy = (e.clientY - L.y) / px, dt = Math.max(1, e.timeStamp - L.t) / 1000; L.moved += Math.abs(e.clientX - L.x) + Math.abs(e.clientY - L.y); L.row -= dy; L.vr = L.vr * .6 - (dy / dt) * .4; if (tall.value) L.col = Math.min(2.35, Math.max(-.35, L.col - ((e.clientX - L.x) / room.w) * 1.4)); L.x = e.clientX; L.y = e.clientY; L.t = e.timeStamp; };
  const up = (e: PointerEvent) => {
    if (!L.press) return; L.press = false; if (L.moved < 8) { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(), px = room.w / (tall.value ? .60 : 1.90), dx = (e.clientX - r.left - r.width / 2) / px, dy = (e.clientY - r.top - r.height / 2) / px; L.to = Math.round(L.row + Math.asin(Math.min(.95, Math.max(-.95, dy / .43))) / (Math.PI * 2) * ROWS); L.side = Math.min(2, Math.max(0, Math.round(L.col * (tall.value ? 1 : .22) + (tall.value ? 0 : .78) + dx / .407))); setTimeout(() => word(mod(L.to, ROWS) * 3 + L.side), 380); return; }
    L.to = Math.round(L.row + Math.min(9, Math.max(-9, L.vr * .22))); const dx = e.clientX - L.x0; L.side = Math.min(2, Math.max(0, tall.value && Math.abs(dx) > 44 ? L.side - Math.sign(dx) : L.side));
  };
  const l = LANGUAGES[n];
  return (
    <Live name="117 ways" room={room} class="wd dim" over={flat.value ? <Word n={n} /> : here ? <div class="wd-p" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { L.press = false; L.to = Math.round(L.row); }} aria-hidden="true" /> : <p class="wait" role="status">Winding it up for you.</p>}>
      <p class="wd-n">{n + 1} of {ALL}</p><p class="wd-t" key={n} lang={CODES[l.lang]} dir="auto" aria-live="polite">{l.text}</p>
      <label class="wd-l">{l.lang}<I n="down" s={18} /><select aria-label="Find a language" value={n} onChange={(e) => { stop(); setNote(""); turn(+(e.currentTarget as HTMLSelectElement).value); }}>{SORTED.map((s) => <option key={s.i} value={s.i}>{s.lang}</option>)}</select></label>
      <div class="trio"><button type="button" class="rd" onClick={() => step(-1)} aria-label="The one before"><I n="prev" /></button><button type="button" class="go" onClick={hear}><I n={on || all ? "pause" : "sound"} s={21} />{on || all ? "Stop" : "Hear it"}</button><button type="button" class="rd" onClick={() => step(1)} aria-label="The next one"><I n="next" /></button></div>
      {note ? <p class="wd-n" role="status">{note}</p> : <div class="duo"><button type="button" class="go two" onClick={every}>{all ? "That's enough" : "All 117"}</button><button type="button" class="go two" onClick={() => void send()}><I n="share" s={19} />Send this</button></div>}
    </Live>
  );
}
