import { useEffect, useRef } from "preact/hooks";
import { signal } from "@preact/signals";
import { galaxies as names } from "../content";
import type { Galaxies } from "../space/galaxies";
import { I } from "../app/icons";
import { film, skip } from "../app/director";
import { calm, quiet } from "../app/state";
import { lost } from "../app/phone";

/* What stands on the film: a sentence, the age of the universe, and (after a tap) the buttons. */
const shown = signal(false); let hide = 0;
const show = () => { shown.value = true; clearTimeout(hide); hide = window.setTimeout(() => { if (!film.value?.paused.value) shown.value = false; }, 3600); };

function Words({ text }: { text: string }) { return <>{text.split(" ").map((w, i) => <span key={i} style={{ "--i": i }}>{w} </span>)}</>; }

/** the names next to the two galaxies, on thin lines */
function Names() {
  const f = film.value!, box = useRef<HTMLDivElement>(null);
  useEffect(() => { let on = true; const go = () => { if (!on) return; requestAnimationFrame(go); const w = f.part.world as unknown as Galaxies, b = box.current; if (!b || !w?.place) return; [0, 1].forEach((i) => { const p = w.place(i), e = b.children[i] as HTMLElement; const x = p[0] * innerWidth, s = e.children[1] as HTMLElement, over = i ? 12 - (x - 50 - s.offsetWidth) : x + 50 + s.offsetWidth - innerWidth + 12; e.style.transform = `translate(${x}px, ${p[1] * innerHeight}px)`; s.style.transform = over > 0 ? `translateX(${i ? over : -over}px)` : ""; }); }; go(); return () => { on = false; }; }, []);
  return <div class={`fm-names${f.names.value ? " on" : ""}`} ref={box} aria-hidden="true">{names.map((n, i) => <p key={n} class={i ? "b" : "a"}><i /><span>{n}</span></p>)}</div>;
}

export function FilmScreen() {
  const f = film.value!, s = f.say.value, n = window.__first.n;
  useEffect(() => { const t = window.setTimeout(() => { show(); }, calm.value ? 200 : 4200); const key = (e: KeyboardEvent) => { if (e.key === " ") { e.preventDefault(); f.paused.value = !f.paused.value; show(); } if (e.key === "Escape") void skip(); if (e.key === "m") quiet.value = !quiet.value; }; addEventListener("keydown", key); return () => { clearTimeout(t); removeEventListener("keydown", key); }; }, []);
  const on = shown.value || f.paused.value;
  return (
    <div class={`fm${s && !s.top ? " talk" : ""}`} onClick={(e) => { if ((e.target as HTMLElement).closest("button")) return; if (f.paused.value) f.paused.value = false; else if (shown.value) shown.value = false; else show(); }}>
      <p class={`fm-age${f.clock.value ? " on" : ""}`}><b>Universe No. {n.toLocaleString("en-US")}</b><span>{f.clock.value || " "}</span></p>
      {f.part.id === "galaxies" && <Names />}
      <div class={`fm-say${s?.big ? " big" : ""}${s?.top ? " top" : ""}`} role="status" key={s?.key ?? "none"}>{s && <p style={{ "--for": `${s.for}s` }}><Words text={s.text} /></p>}</div>
      <div class={`fm-bar${on ? " on" : ""}`} inert={!on}>
        <button type="button" onClick={() => { f.paused.value = !f.paused.value; show(); }} aria-label={f.paused.value ? "Play" : "Pause"}><I n={f.paused.value ? "play" : "pause"} /></button>
        <div class="fm-way" aria-hidden="true">{f.parts.map((p, i) => <i key={p.id} class={i < f.i ? "past" : i === f.i ? "now" : ""} />)}</div>
        <button type="button" onClick={() => { quiet.value = !quiet.value; show(); }} aria-label={quiet.value ? "Sound on" : "Sound off"}><I n={quiet.value ? "mute" : "sound"} /></button>
        <button type="button" class="t" onClick={() => void skip()}>Skip</button>
      </div>
      {(f.waiting.value || lost.value) && <p class="fm-wait">{lost.value ? "The lights went out for a moment." : "Building the next part. A universe is a lot of work."}</p>}
    </div>
  );
}
