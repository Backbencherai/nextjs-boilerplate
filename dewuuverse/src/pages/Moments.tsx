import { signal } from "@preact/signals";
import { useEffect, useLayoutEffect, useRef } from "preact/hooks";
import { moments } from "../content";
import { theHall } from "../app/ways";
import type { Hall } from "../places/hall";
import { covered } from "../app/director";
import { play } from "../app/sound";
import { back } from "../app/state";
import { I } from "../app/icons";
import { Pic } from "../app/Pic";
import { Top } from "./parts";

const all = signal(false);
/** The photo leaves as much room as the longest words of all the moments need. Where they stand beside it, long ones are written a little smaller, so that they never reach the buttons above. */
function useRoom(h: Hall) {
  const box = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = box.current!; let key = "";
    const look = () => {
      const w = innerWidth, H = innerHeight, k = `${w}x${H}`; if (k === key) return; key = k; const q = el.querySelector(".im-b")!.cloneNode(true) as HTMLElement, beside = H <= 520 && w > H; q.style.cssText = "visibility:hidden;animation:none"; q.setAttribute("aria-hidden", "true"); el.append(q); let top = 0;
      for (const size of ["1", ".94", ".88", ".82"]) { el.style.setProperty("--mo", size); top = H; for (const id of h.list) { q.children[0].textContent = moments[id].title; q.children[1].textContent = moments[id].text; top = Math.min(top, q.offsetTop); } if (!beside || top >= 68) break; }
      q.remove(); h.words = beside ? 0 : H - top + 14;
    };
    look(); const o = new ResizeObserver(look); o.observe(el); void document.fonts?.ready.then(() => { key = ""; look(); }); return () => { o.disconnect(); h.words = 0; };
  }, []);
  return box;
}
export function MomentsPage() {
  const h = theHall(), i = h.i.value, id = h.list[i], m = moments[id], box = useRoom(h);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (all.value) { if (e.key === "Escape") { e.preventDefault(); all.value = false; } return; } if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); h.step(1); } if (e.key === "ArrowLeft") { e.preventDefault(); h.step(-1); } if (e.key === "Escape") back(); }; addEventListener("keydown", key); return () => { removeEventListener("keydown", key); all.value = false; covered.value = false; }; }, []);
  useEffect(() => { const t = setTimeout(() => (covered.value = all.value), all.value ? 420 : 0); return () => clearTimeout(t); }, [all.value]);
  return (
    <section class="im moments" ref={box}>
      <Top name="Moments"><button type="button" class="round" aria-label="All photos" onClick={() => { play("tap"); all.value = true; }}><I n="grid" /></button></Top>
      <div class="im-b" key={id}><h2>{m.title}</h2><p class="mo-t">{m.text}</p></div>
      <div class="mo-n"><button type="button" class="round" aria-label="The photo before" onClick={() => h.step(-1)}><I n="prev" /></button><p>{i + 1} of {h.list.length}</p><button type="button" class="round" aria-label="The next photo" onClick={() => h.step(1)}><I n="next" /></button></div>
      {all.value && <div class="mo-all" role="dialog" aria-label="All photos"><header class="tp"><h1>All of them</h1><button type="button" class="round" aria-label="Close" onClick={() => { play("tap"); all.value = false; }}><I n="close" /></button></header><ul>{h.list.map((p, k) => <li key={p}><button type="button" onClick={() => { all.value = false; covered.value = false; const n = h.list.length; h.jump(k, (k - i + n) % n <= n / 2 ? 1 : -1); }} aria-label={moments[p].title}><Pic id={p === "046" ? "046-up" : p} h={420} box={.8} alt="" /></button></li>)}</ul></div>}
    </section>
  );
}
