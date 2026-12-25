import { useEffect, useRef, useState } from "preact/hooks";
import { file } from "../engine/assets";
import { photo, place, ratio } from "../photos";

/* Small copies of the big photos are made right here, one after another, when they are needed. */
const small = new Map<string, Promise<string>>(); let line: Promise<unknown> = Promise.resolve();
export function thumb(id: string, h = 520): Promise<string> {
  const key = `${id}@${h}`; let p = small.get(key); if (!p) {
    p = line.then(async () => { const b = await createImageBitmap(await file(`/photos/${id}.webp`)), c = document.createElement("canvas"), g = c.getContext("2d")!, k = Math.min(1, h / b.height); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); g.imageSmoothingQuality = "high"; g.drawImage(b, 0, 0, c.width, c.height); b.close(); const out = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", .9)); if (!out) throw new Error("no picture"); return URL.createObjectURL(out); });
    line = p.catch(() => small.delete(key)); small.set(key, p);
  } return p;
}
/** a photo that loads when it comes near the screen. box: the shape it is cut to (width by height) */
export function Pic({ id, h = 520, box, class: cls = "", now }: { id: string; h?: number; box?: number; class?: string; now?: boolean }) {
  const el = useRef<HTMLImageElement>(null), [src, set] = useState("");
  useEffect(() => { let here = true; set(""); const go = () => void thumb(id, h).then((u) => here && set(u)).catch(() => {}); if (now) { go(); return () => { here = false; }; } const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: "300px" }); if (el.current) io.observe(el.current); return () => { here = false; io.disconnect(); }; }, [id, h]);
  return <img ref={el} class={`art ${src ? "on" : ""} ${cls}`} src={src || undefined} alt={photo(id).note} width={Math.round(h * ratio(id))} height={h} decoding="async" draggable={false} style={box ? { aspectRatio: String(box), objectFit: "cover", objectPosition: place(id, box) } : undefined} />;
}
