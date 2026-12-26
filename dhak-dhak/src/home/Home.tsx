import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { Art } from "../app/Art";
import { covered, flat, gallery } from "../app/director";
import { I } from "../app/icons";
import { play } from "../app/sound";
import { go, page, quiet, type Page } from "../app/state";
import { FlatPhoto, paper } from "../flat/Flat";
import { builder, change } from "../pages/yours/become";

export const DOCK: { page: Page; art: string; name: string }[] = [
  { page: { id: "beat" }, art: "beat", name: "Feel it" }, { page: { id: "words" }, art: "words", name: "117 ways" }, { page: { id: "letters" }, art: "letters", name: "Letters" },
  { page: { id: "sign" }, art: "sign", name: "Our names" }, { page: { id: "booth" }, art: "booth", name: "New photo" }, { page: { id: "yours" }, art: "yours", name: "Make yours" },
];
/** the picture in its golden frame, a few words, and six medallions */
export function HomeScreen() {
  const g = flat.value ? paper : gallery.value, box = useRef<HTMLDivElement>(null), [press, set] = useState("");
  useLayoutEffect(() => { if (!g) return; const look = () => { const r = box.current?.getBoundingClientRect(); if (r && r.width > 8) g.room = { x: r.left, y: r.top, w: r.width, h: r.height }; }; look(); const o = new ResizeObserver(look); o.observe(box.current!); addEventListener("resize", look); return () => { o.disconnect(); removeEventListener("resize", look); }; }, [g]);
  if (!g) return null; const i = g.index.value, it = g.list[i], mine = builder();
  const open = (d: (typeof DOCK)[number]) => { play("chime", DOCK.indexOf(d) * 2); set(d.art); setTimeout(() => { set(""); if (mine && d.art === "yours") change(); else go(d.page); }, 260); };
  return (
    <main class={`hm${page.value ? " under" : ""}`} aria-hidden={page.value && covered.value ? true : undefined}>
      <header class="hm-top"><h1>Dhak Dhak</h1><span /><button type="button" class="rd" onClick={() => (quiet.value = !quiet.value)} aria-label={quiet.value ? "Sound on" : "Sound off"}><I n={quiet.value ? "mute" : "sound"} /></button><button type="button" class="rd" onClick={() => { play("tap"); go({ id: "menu" }); }} aria-label="Menu"><I n="menu" /></button></header>
      <div class="hm-pic" ref={box} data-film="1">{flat.value && <FlatPhoto />}</div>
      <div class="hm-note"><button type="button" class="rd" onClick={() => g.step(-1)} aria-label="The photo before"><I n="prev" /></button><p key={i} aria-live="polite"><span>{it.note}</span><small>{i + 1} of {g.list.length}</small></p><button type="button" class="rd" onClick={() => g.step(1)} aria-label="The next photo"><I n="next" /></button></div>
      <nav class="hm-dock" aria-label="What else is in here">{DOCK.map((d) => <button type="button" key={d.art} class={press === d.art ? "go" : ""} onClick={() => open(d)}><i><Art path={`/art/charm-${d.art}.webp`} size={256} /></i><span>{mine && d.art === "yours" ? "Change it" : d.name}</span></button>)}</nav>
    </main>
  );
}
