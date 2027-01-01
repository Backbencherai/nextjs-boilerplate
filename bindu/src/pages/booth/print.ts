import type { Item } from "./keep";
import { toBlob } from "../draw";
import { lying, make } from "./make";

/* A real print: every piece in its true size. Posters get a sheet of their own, small things share one with thin lines to cut along. */
const MM: Record<string, [number, number]> = { A4: [210, 297], A3: [297, 420], A2: [420, 594], A6: [148, 105], Classic: [88, 107], Big: [120, 146] };
const WIDE: Record<string, number> = { A4: 1754, A3: 2480, A2: 2600, A6: 1748, Classic: 1040, Big: 1417 };
/** what fits on a sheet for small things (A4 without its edge), and the room between them, in millimetres */
const ROOM = [192, 279], GAP = 4;
let clean = () => {};
/** everything stands when its photo stands, and lies when it lies */
const mm = (i: Item): [number, number] => { const [w, h] = MM[i.size]; return (i.what === "postcard" ? !lying(i.photo) : lying(i.photo)) ? [h, w] : [w, h]; };
/** how: called after every piece that is ready */
export async function print(items: Item[], how: (done: number, all: number) => void = () => {}) {
  clean(); const html = document.documentElement, root = document.createElement("div"), css = document.createElement("style"), urls: string[] = [], pics: HTMLImageElement[] = []; root.id = "print"; const small: Item[] = [], big: Item[] = []; for (const i of items) if (i.photo) (i.what === "poster" || i.what === "puzzle" ? big : small).push(i);
  css.textContent = `@page { size: A4; margin: 0 } ${[...new Set(big.map((i) => i.size))].map((s) => `@page p${s} { size: ${s}; margin: 0 } .p${s} { page: p${s} } @page l${s} { size: ${s} landscape; margin: 0 } .l${s} { page: l${s} }`).join(" ")}`;
  let done = 0; const picture = async (i: Item) => { const c = await make(i, WIDE[i.size]), b = await toBlob(c, .94); c.width = c.height = 0; how(++done, small.length + big.length); if (!b) throw new Error("no print"); const u = URL.createObjectURL(b); urls.push(u); return u; };
  const put = (to: HTMLElement, u: string, it: Item) => { const im = new Image(), [w, h] = mm(it); im.src = u; im.style.width = `${w}mm`; im.style.height = `${h}mm`; to.appendChild(im); pics.push(im); };
  // one after another: a phone cannot hold ten big sheets at once
  for (const i of big) { const u = await picture(i); for (let k = 0; k < i.n; k++) { const d = document.createElement("div"); d.className = `sheet ${lying(i.photo) ? "l" : "p"}${i.size}`; put(d, u, i); root.appendChild(d); } }
  // the small ones share sheets, row by row, and never touch the edge: no printer gets there
  let d: HTMLElement | null = null, x = 0, y = 0, tall = 0; for (const i of small.sort((a, b) => mm(b)[1] - mm(a)[1])) { const u = await picture(i), [w, h] = mm(i); for (let k = 0; k < i.n; k++) { if (d && x + w > ROOM[0]) { x = 0; y += tall + GAP; tall = 0; } if (!d || y + h > ROOM[1]) { d = document.createElement("div"); d.className = "cuts"; root.appendChild(d); x = y = tall = 0; } put(d, u, i); x += w + GAP; tall = Math.max(tall, h); } }
  document.head.appendChild(css); document.body.appendChild(root); await Promise.all(pics.map((i) => i.decode().catch(() => {}))); let away = 0; const later = () => { clearTimeout(away); away = window.setTimeout(clean, 90000); };
  // Android says it is finished while its print page is still open, so the sheets stay a while
  clean = () => { clearTimeout(away); html.classList.remove("printing"); root.remove(); css.remove(); urls.forEach((u) => URL.revokeObjectURL(u)); removeEventListener("afterprint", later); clean = () => {}; }; addEventListener("afterprint", later); html.classList.add("printing"); window.print();
}
