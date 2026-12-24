import { render } from "preact";
import { labels, us, type Label } from "../content";
import type { Free } from "../show/world";

/** the card next to a picture, the way museums print it */
export function Card({ l }: { l: Label }) {
  return (
    <div class="plq-b">
      <p class="plq-a"><span>{us.from} and {us.her}</span>{l.no && <span>{l.no}</span>}</p>
      <h2>{l.title}</h2>
      {l.medium && <p class="plq-m">{l.medium}</p>}
      <p class="plq-t">{l.text}</p>
      {l.credit && <p class="plq-g">{l.credit}</p>}
    </div>
  );
}

/** on a wide screen these two hang low in the middle, where there is only floor or water */
export const LOW = new Set(["11b", "14"]);

let kept = new Map<string, Free>(), size = "";
/** what a label leaves free on this screen (left, top, right, bottom in pixels): on a tall one between
    the buttons and the card, on a wide one beside it. The camera stands where the whole picture fits
    in there, whatever the screen and the text. */
export function free(id: string): Free | null {
  const l = labels[id]; if (!l) return null;
  const now = `${innerWidth} ${innerHeight} ${document.fonts?.status}`; if (now !== size) { size = now; kept = new Map(); }
  const had = kept.get(id); if (had) return had;
  const host = document.body.appendChild(document.createElement("div"));
  render(<div class="ev" style="visibility:hidden"><div class="ev-top" style="animation:none"><button class="round" type="button" tabIndex={-1} /></div><aside class="plq on" style="transition:none"><Card l={l} /></aside></div>, host);
  const b = host.querySelector(".round")!.getBoundingClientRect(), c = host.querySelector(".plq")!.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  const v: Free = W / H < 0.85 ? [W * 0.05, b.bottom + 8, W * 0.95, c.top - 14] : [Math.max(b.right + 6, W * 0.045), H * 0.075, c.left - Math.max(16, W * 0.02), H * 0.95];
  render(null, host); host.remove(); kept.set(id, v); return v;
}
