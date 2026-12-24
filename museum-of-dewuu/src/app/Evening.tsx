import { signal } from "@preact/signals";
import { useEffect, useRef, useState } from "preact/hooks";
import { Vector3 } from "three";
import { hands, labels, lines, us, type Label } from "../content";
import { buzz } from "../lib/haptic";
import { load, save } from "../lib/store";
import type { Show } from "../show/show";
import { home, inside, show } from "./director";
import { I } from "./icons";
import { play } from "./sound";
import { mode, quiet } from "./state";

/** what she wrote on her lantern */
export const wish = signal(load<string>("mu-wish", ""));

/** her words, painted on paper by hand, as big as they fit */
export function write(x: CanvasRenderingContext2D, w: number, h: number, text: string) {
  const words = text.trim().split(/\s+/); if (!words[0]) return;
  x.fillStyle = "#5a2a10"; x.textAlign = "center"; x.textBaseline = "middle";
  for (let size = 62; size > 17; size -= 3) {
    x.font = `400 ${size}px Kalam, "Segoe Print", cursive`;
    const rows: string[] = []; let row = "", fits = true;
    for (const word of words) { if (x.measureText(word).width > w * 0.80) fits = false; const next = row ? `${row} ${word}` : word; if (x.measureText(next).width > w * 0.80) { rows.push(row); row = word; } else row = next; }
    rows.push(row);
    const lh = size * 1.18; if (!fits || rows.length * lh > h * 0.70) { if (size > 20) continue; }
    rows.forEach((r, i) => x.fillText(r, w / 2, h / 2 + (i - (rows.length - 1) / 2) * lh, w * 0.9));
    return;
  }
}

/** a text that stays for the moment in which it fades */
function useKept<T>(now: T | undefined) { const last = useRef<T | undefined>(undefined); if (now) last.current = now; return last.current; }

function Plaque({ s }: { s: Show }) {
  const now: Label | undefined = labels[s.mark.value ?? ""], l = useKept(now);
  if (!l) return null;
  return (
    <aside class={`plq ${now ? "on" : ""}`} aria-hidden={!now}>
      <div class="plq-b">
        <p class="plq-a"><span>{us.from} and {us.her}</span>{l.no && <span>{l.no}</span>}</p>
        <h2>{l.title}</h2>
        {l.medium && <p class="plq-m">{l.medium}</p>}
        <p class="plq-t">{l.text}</p>
        {l.credit && <p class="plq-g">{l.credit}</p>}
      </div>
    </aside>
  );
}

function Said({ s }: { s: Show }) {
  const id = s.mark.value ?? "", now = lines[id], kept = useKept(now ? { now, id } : undefined);
  if (!kept) return null;
  return <p class={`say ${kept.id.startsWith("dark") ? "up" : "low"} ${now ? "on" : ""}`} role="status">{kept.now}</p>;
}

function Bars({ s }: { s: Show }) {
  const p = s.progress.value, names = ["The beginning", "The long hall", "Marble and mirrors", "The lake"];
  return <div class="bars">{names.map((n, i) => (s.w.short && i === 2 ? null : <button type="button" key={n} aria-label={n} onClick={() => { play("tap"); s.go(i, 0); }}><i style={{ "--p": Math.min(1, Math.max(0, p - i)) }} /></button>))}</div>;
}

/** a small light that shows where to touch */
function Where({ s, id }: { s: Show; id: string }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const v = new Vector3(); let r = 0;
    const loop = () => { r = requestAnimationFrame(loop); s.spot(id, v); if (el.current) el.current.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px)`; };
    loop(); return () => cancelAnimationFrame(r);
  }, [id]);
  return <div ref={el} class={id === "flame" ? "ring" : "pull"}><i />{id === "flame" && <i />}</div>;
}

function Wish({ s }: { s: Show }) {
  const [text, setText] = useState(wish.value), box = useRef<HTMLFormElement>(null);
  const paint = (t: string) => s.w.lake.wish(t.trim() ? (x, w, h) => write(x, w, h, t) : null);
  useEffect(() => { void document.fonts?.load("40px Kalam").finally(() => paint(text)); }, []);
  // the keyboard of the phone must not hide what she writes
  useEffect(() => {
    const vv = window.visualViewport; if (!vv) return;
    const f = () => box.current?.style.setProperty("--kb", `${Math.max(0, innerHeight - vv.height - vv.offsetTop)}px`);
    vv.addEventListener("resize", f); vv.addEventListener("scroll", f); return () => { vv.removeEventListener("resize", f); vv.removeEventListener("scroll", f); };
  }, []);
  const fly = (t: string) => { wish.value = t.trim(); save("mu-wish", t.trim()); paint(t); (document.activeElement as HTMLElement | null)?.blur(); s.paused.value = false; s.release("wish"); play("page"); buzz(16); };
  return (
    <form ref={box} class="wish" onSubmit={(e) => { e.preventDefault(); fly(text); }}>
      <label for="wish">{hands.wish.title}</label>
      <p>{hands.wish.text}</p>
      <textarea id="wish" maxLength={90} placeholder="Next year I want us to…" value={text} onFocus={() => (s.paused.value = true)} onBlur={() => { if (!text.trim()) s.paused.value = false; }} onInput={(e) => { const t = e.currentTarget.value.replace(/\n/g, " "); setText(t); paint(t); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); fly(text); } }} />
      <div class="wish-b"><button class="btn line" type="button" onClick={() => fly("")}>Leave it blank</button><button class="btn ink" type="submit" disabled={!text.trim()}>Let it fly</button></div>
    </form>
  );
}

/** a short hint the first time */
function Hint({ s }: { s: Show }) {
  const part = s.part.value, [seen, setSeen] = useState(() => load<string[]>("mu-hints", []));
  const id = part === 0 ? "torch" : part === 1 ? "walk" : "", on = !!id && !seen.includes(id) && (part === 0 ? !!s.mark.value?.startsWith("dark") : s.mark.value === null && s.progress.value < 1.02);
  useEffect(() => { if (id !== "walk" || !on) return; const t = setTimeout(() => { const n = [...seen, id]; setSeen(n); save("mu-hints", n); }, 5200); return () => clearTimeout(t); }, [id, on]);
  if (!on) return null;
  return <p class="tip" key={id}>{id === "torch" ? "Move the light with your finger" : "Swipe to walk. Tap a picture to come closer."}</p>;
}

export function Evening() {
  const s = show.value;
  if (!s || mode.value !== "show") return null;
  const part = s.part.value, hold = s.hold.value, first = part === 0;
  return (
    <div class="ev">
      <Said s={s} />
      <Plaque s={s} />
      {hold !== "wish" && <Hint s={s} />}
      {(hold === "flame" || hold === "cloth") && <Where s={s} id={hold} key={hold} />}
      {hold === "flame" && <p class="tip"><b>{hands.flame.title}</b>{hands.flame.text}</p>}
      {s.waiting.value && <p class="tip"><b>One moment, {us.pet}</b>The guard is looking for the key to this room.</p>}
      <div class="ev-top">
        <button class="round" type="button" aria-label={quiet.value ? "Sound on" : "Sound off"} onClick={() => (quiet.value = !quiet.value)}><I n={quiet.value ? "mute" : "sound"} /></button>
        <button class="ev-skip" type="button" onClick={() => { play("tap"); if (first) inside(1); else home(true); }}>{first ? "Skip" : <><I n="map" s={19} />Map</>}</button>
      </div>
      {hold === "wish" ? <Wish s={s} /> : !first && (
        <div class="ctl">
          <button class="round" type="button" aria-label="Back" onClick={() => { play("tap"); s.step(-1); }}><I n="prev" /></button>
          <button class="round" type="button" aria-label={s.paused.value ? "Go on" : "Wait"} onClick={() => { play("tap"); s.paused.value = !s.paused.value; }}><I n={s.paused.value ? "play" : "pause"} s={20} /></button>
          <Bars s={s} />
          <button class="round" type="button" aria-label="Next" onClick={() => { play("tap"); s.step(1); }}><I n="next" /></button>
        </div>
      )}
    </div>
  );
}
