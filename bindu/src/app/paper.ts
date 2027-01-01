import { bitmap } from "../engine/assets";

/* The pages are cut out of the same paper that lies on the table: its fibres, and the shadow of the same tree. */
const draw = async (path: string, n: number, dot: (r: number, g: number, b: number) => [number, number, number, number]) => { const im = await bitmap(path, false), c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(im, 0, 0, n, n); im.close(); const d = g.getImageData(0, 0, n, n), a = d.data; for (let i = 0; i < a.length; i += 4) { const q = dot(a[i], a[i + 1], a[i + 2]); a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; a[i + 3] = q[3]; } g.putImageData(d, 0, 0); return c; };
const out = async (c: HTMLCanvasElement) => { const b = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", .86)); if (!b) throw new Error("no paper"); return `url("${URL.createObjectURL(b)}")`; };
let tile: Promise<HTMLCanvasElement> | null = null;
/** white paper without an end, for everything that is drawn and not only shown */
export const grain = () => (tile ??= draw("/art/paper.webp", 512, (_r, _g, b) => { const v = Math.max(0, Math.min(255, 249 + (b - 206) * .5)); return [v, v, v, 255]; }).catch((e) => { tile = null; throw e; }));
let done: Promise<void> | null = null;
export const prepare = () => (done ??= (async () => {
  const s = document.documentElement.style; s.setProperty("--grain", await out(await grain())); const l = await draw("/art/leaves.webp", 512, (r) => [74, 40, 14, Math.round((255 - r) * .17)]); s.setProperty("--leaves", await out(l)); l.width = l.height = 0; document.documentElement.classList.add("paper");
})().catch(() => { done = null; }));
