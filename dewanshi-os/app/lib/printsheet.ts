// A real print: the photos at their true size on paper, with thin lines to cut along.

import { full, focus, captions } from "../content";
import { loadImage } from "./asset";
import { loadFont } from "./fonts";
import { findSize, grab, polaroid, toBlob } from "./polaroid";
import type { Item, Shot } from "./boothdb";

/** the handwriting, ready to write `text` with */
export async function handFont(text: string) {
  const probe = document.createElement("span");
  probe.className = "hand";
  document.body.appendChild(probe);
  const ff = getComputedStyle(probe).fontFamily;
  probe.remove();
  await Promise.all([loadFont(`700 66px ${ff}`, text), loadFont(`400 28px ${ff}`)]);
  return ff;
}

/** the finished picture for one line of an order, ready for paper */
export async function render(item: Item, shots: Map<string, Shot>): Promise<Blob | null> {
  const [where, id] = item.src.split(":");
  if (where === "shot") return shots.get(id)?.blob ?? null;
  const img = await loadImage(full(id));
  const c = grab(img, 1, 930, false, focus(id));
  const caption = item.caption || captions[id] || "us";
  return toBlob(polaroid(c, caption, await handFont(caption), null));
}

let clean = () => {};

export function printSheet(list: { blob: Blob; size: string; qty: number }[]) {
  const html = document.documentElement;
  clean();
  const root = document.createElement("div");
  root.id = "print-root";
  const urls: string[] = [];
  const imgs: HTMLImageElement[] = [];
  for (const p of list) {
    const url = URL.createObjectURL(p.blob);
    urls.push(url);
    const s = findSize(p.size);
    const two = p.size === "double" ? 2 : 1;
    for (let k = 0; k < p.qty * two; k++) {
      const i = new Image();
      i.src = url;
      i.style.width = `${s.w / two}in`;
      i.style.height = `${s.h}in`;
      root.appendChild(i);
      imgs.push(i);
    }
  }
  document.body.appendChild(root);
  let away = 0;
  clean = () => {
    clearTimeout(away);
    html.classList.remove("printing");
    root.remove();
    urls.forEach((u) => URL.revokeObjectURL(u));
    window.removeEventListener("afterprint", later);
    clean = () => {};
  };
  // Android says "done" while its print screen is still open and draws the sheet again when the
  // paper size changes, so the sheet stays (hidden) for a while
  const later = () => {
    clearTimeout(away);
    away = window.setTimeout(clean, 90000);
  };
  window.addEventListener("afterprint", later);
  html.classList.add("printing");
  return Promise.all(imgs.map((i) => i.decode().catch(() => {}))).then(() => window.print());
}
