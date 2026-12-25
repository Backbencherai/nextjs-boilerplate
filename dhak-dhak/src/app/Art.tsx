import { useEffect, useState } from "preact/hooks";
import { file } from "../engine/assets";

const ready = new Map<string, Promise<string>>();
/** a picture that belongs to the site, by its path */
export const art = (path: string) => { let p = ready.get(path); if (!p) { p = file(path).then((b) => URL.createObjectURL(b)); p.catch(() => ready.delete(path)); ready.set(path, p); } return p; };
export function Art({ path, size, alt = "", class: cls = "" }: { path: string; size?: number; alt?: string; class?: string }) {
  const [src, set] = useState(""); useEffect(() => { let here = true; art(path).then((u) => here && set(u)).catch(() => {}); return () => { here = false; }; }, [path]);
  return <img class={`art ${src ? "on" : ""} ${cls}`} src={src || undefined} width={size} height={size} alt={alt} draggable={false} decoding="async" />;
}
