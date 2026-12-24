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

/** the names of the two galaxies, on thin lines. Tall screens have free sky below them, wide screens at the sides: a name never lies on the stars */
function Names() {
  const f = film.value!, box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let on = true;
    const go = () => {
      if (!on) return; requestAnimationFrame(go);
      const g = f.part.world as unknown as Galaxies, b = box.current, W = innerWidth, H = innerHeight, tall = W / H < .9; if (!b || !g?.place) return;
      [0, 1].forEach((i) => {
        const p = g.place(i), [line, name] = b.children[i].children as unknown as HTMLElement[], w = name.offsetWidth, h = name.offsetHeight, x = p.x * W, y = p.y * H, way = i ? 1 : -1;
        const ey = tall ? p.box[3] * H + 9 : y + way * h * .9, ex = tall ? Math.min(W - 24, Math.max(24, x - way * (ey - y) * .6)) : p.box[i ? 1 : 0] * W + way * 10;
        const left = Math.min(W - w - 14, Math.max(14, tall ? ex - w * (i ? .62 : .38) : i ? ex + 9 : ex - 9 - w)), top = tall ? ey + 7 : ey - h / 2;
        line.style.width = `${Math.hypot(ex - x, ey - y)}px`; line.style.transform = `translate(${x}px, ${y}px) rotate(${Math.atan2(ey - y, ex - x)}rad)`; name.style.transform = `translate(${left}px, ${top}px)`;
      });
    };
    go(); return () => { on = false; };
  }, []);
  return <div class={`fm-names${f.names.value ? " on" : ""}`} ref={box} aria-hidden="true">{names.map((n, i) => <p key={i}><i /><span>{n}</span></p>)}</div>;
}

export function FilmScreen() {
  const f = film.value!, s = f.say.value, n = window.__first.n;
  useEffect(() => { const t = window.setTimeout(() => { show(); }, calm.value ? 200 : 4200); const key = (e: KeyboardEvent) => { if (e.key === " ") { e.preventDefault(); f.paused.value = !f.paused.value; show(); } if (e.key === "Escape") void skip(); if (e.key === "m") quiet.value = !quiet.value; }; addEventListener("keydown", key); return () => { clearTimeout(t); removeEventListener("keydown", key); }; }, []);
  const on = shown.value || f.paused.value;
  return (
    <div class={`fm${s && !s.top ? " talk" : ""}${on ? " bar" : ""}`} onClick={(e) => { if ((e.target as HTMLElement).closest("button")) return; if (f.paused.value) f.paused.value = false; else if (shown.value) shown.value = false; else show(); }}>
      <p class={`fm-age${f.clock.value ? " on" : ""}`}><b>Universe No. {n.toLocaleString("en-US")}</b><span>{f.clock.value || " "}</span></p>
      {f.part.id === "galaxies" && <Names />}
      <div class={`fm-say${s?.big ? " big" : ""}${s?.top ? " top" : ""}${s?.low ? " low" : ""}${s?.right ? " right" : ""}`} role="status" key={s?.key ?? "none"}>{s && <p style={{ "--for": `${s.for}s` }}><Words text={s.text} /></p>}</div>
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
