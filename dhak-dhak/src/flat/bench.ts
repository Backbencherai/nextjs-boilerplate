import { url } from "../engine/assets";
import type { Place } from "../home/gallery";

/** the red heart of the first page, even when this heart has another colour */
declare global { interface Window { __ruby?: string } }

/* The bench without depth: the heart in the colour that was chosen, the golden frame, and what lies in the middle. */
export class FlatBench {
  readonly el = document.createElement("div"); private img = new Image(); private frame = document.createElement("div"); private mid = document.createElement("div"); private shown = -1; private w = 0; look = 0; what: "heart" | "frame" | "open" = "heart";
  constructor(look: number) { this.el.className = "fb"; const h = document.createElement("div"), i = document.createElement("div"); h.className = "fh"; h.append(this.img); this.frame.className = "fx"; i.className = "fx-i"; this.frame.append(i); this.mid.className = "fb-m"; this.img.alt = ""; this.el.append(h, this.frame, this.mid); this.pour(look); }
  pour(i: number) { this.look = i; if (i === this.shown) return; this.shown = i; void (i ? url(`/still-${i}.webp`) : Promise.resolve(window.__ruby ?? "/still.webp")).then((u) => { if (this.shown === i) this.img.src = u; }).catch(() => {}); }
  hang(c: HTMLCanvasElement, _again?: boolean) { this.frame.firstElementChild!.replaceChildren(c); } middle(c: HTMLCanvasElement) { this.mid.replaceChildren(c); } turn(_dx?: number) { /* it hangs still */ } drop() { /* it hangs still */ } close() { this.el.remove(); }
  play(_t: number, _dt: number, room: Place, ..._: unknown[]) { const w = Math.round(Math.min(room.w * .8, (room.h - 30) * .7046)); if (w !== this.w) { this.w = w; Object.assign(this.frame.style, { width: `${w}px`, height: `${Math.round(w / .7046)}px` }); } const c = `fb ${this.what}`; if (this.el.className !== c) this.el.className = c; return null; }
}
