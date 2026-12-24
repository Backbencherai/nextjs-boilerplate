import { useEffect, useRef } from "preact/hooks";
import { catalogue } from "../content";
import { ratio } from "../photos";
import { I } from "./icons";
import { Pic } from "./Pic";
import { play } from "./sound";
import { open } from "./state";

/** pictures on one long wall: columns with one big picture or two small ones (id, height) */
export function Wall({ cols }: { cols: [string, number][][] }) {
  const el = useRef<HTMLDivElement>(null);
  // on a computer the wall can be pulled with the mouse
  useEffect(() => {
    const w = el.current!; let x = 0, from = 0, down = false, moved = false;
    const a = (e: PointerEvent) => { if (e.pointerType !== "mouse" || e.button) return; down = true; moved = false; x = e.clientX; from = w.scrollLeft; };
    const b = (e: PointerEvent) => { if (!down) return; if (Math.abs(e.clientX - x) > 5) { moved = true; w.classList.add("drag"); } w.scrollLeft = from - (e.clientX - x); };
    const c = () => { down = false; setTimeout(() => w.classList.remove("drag")); };
    const d = (e: MouseEvent) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } };
    w.addEventListener("pointerdown", a); addEventListener("pointermove", b); addEventListener("pointerup", c); w.addEventListener("click", d, true);
    return () => { removeEventListener("pointermove", b); removeEventListener("pointerup", c); };
  }, []);
  const go = (d: number) => el.current?.scrollBy({ left: d * el.current.clientWidth * 0.8, behavior: "smooth" });
  let n = 0;
  return (
    <div class="wall-w">
      <div class="wall" ref={el} tabIndex={0} role="group" aria-label="The whole collection on one wall">
        <div class="wall-in">
          <div class="wall-row">
            {cols.map((col) => (
              <div class="wall-c" key={col[0][0]}>
                {col.map(([id, k]) => { n++; const c = catalogue[id]; return (
                  <button type="button" class="fr" key={id} style={{ "--k": k, "--r": ratio(id) }} onClick={() => { play("tap"); open({ id: "work", photo: id }); }} aria-label={`${n}. ${c.title}. Look closer`}>
                    <span class="fr-p"><Pic id={id} h={k > 0.6 ? 820 : 520} /></span>
                  </button>
                ); })}
              </div>
            ))}
          </div>
          <div class="wall-d" /><div class="wall-f" />
        </div>
      </div>
      <button class="round wall-l" type="button" aria-label="Along the wall to the left" onClick={() => go(-1)}><I n="prev" /></button>
      <button class="round wall-r" type="button" aria-label="Along the wall to the right" onClick={() => go(1)}><I n="next" /></button>
    </div>
  );
}
