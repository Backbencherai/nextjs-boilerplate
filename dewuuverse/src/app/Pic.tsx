import { useEffect, useRef, useState } from "preact/hooks";
import { decode, file } from "../engine/assets";
import { facePos, ratio } from "../photos";

/* Small copies of the big photos are made right here, one after another, when they are needed. */
const small = new Map<string, Promise<string>>();
let line: Promise<unknown> = Promise.resolve();

export function thumb(id: string, h = 520): Promise<string> {
  const key = `${id}@${h}`;
  let p = small.get(key);
  if (!p) {
    p = line.then(async () => {
      const f = await file(`/photos/${id}.webp`), b = await createImageBitmap(f, { resizeHeight: h, resizeQuality: "high" }).catch(() => decode(f));
      // not every browser makes it smaller while it decodes
      const c = document.createElement("canvas"), g = c.getContext("2d")!, k = Math.min(1, h / b.height); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); g.imageSmoothingQuality = "high"; g.drawImage(b, 0, 0, c.width, c.height); if ("close" in b) b.close();
      const out = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.88)); if (!out) throw new Error("no picture");
      return URL.createObjectURL(out);
    });
    line = p.catch(() => small.delete(key));
    small.set(key, p);
  }
  return p;
}

type Props = { id: string; h?: number; alt?: string; box?: number; class?: string; now?: boolean };
/** a photo that loads when it comes near the screen. box: shape it is cut to (width / height) */
export function Pic({ id, h = 520, alt = "", box, class: cls = "", now }: Props) {
  const el = useRef<HTMLImageElement>(null), [src, setSrc] = useState("");
  useEffect(() => {
    let here = true; setSrc("");
    const go = () => thumb(id, h).then((u) => here && setSrc(u)).catch(() => {});
    if (now) { void go(); return () => { here = false; }; }
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); void go(); } }, { rootMargin: "300px 500px" });
    if (el.current) io.observe(el.current);
    return () => { here = false; io.disconnect(); };
  }, [id, h]);
  const r = ratio(id);
  return <img ref={el} class={`pic ${src ? "on" : ""} ${cls}`} src={src || undefined} alt={alt} width={Math.round(h * r)} height={h} decoding="async" draggable={false} style={box ? { aspectRatio: String(box), objectFit: "cover", objectPosition: facePos(id, box) } : undefined} />;
}
