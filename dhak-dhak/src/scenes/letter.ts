import type { Line } from "../lib/pen";
import { PAPER } from "../shape/desk";
export type Text = { hello: string; text: string[]; word: string; times: number; end: string[]; sign: string };
/** the letter on the paper: a greeting, a few lines, the name three times next to the photo, and who wrote it */
export function lay(t: Text): { lines: Line[]; spot: { x: number; y: number; a: number } } {
  const L = -PAPER.w / 2 + .085, R = PAPER.w / 2 - .075, W = R - L, lines: Line[] = []; let y = PAPER.h / 2 - .165;
  lines.push({ text: t.hello, x: L, y, size: .150, max: W * .7 }); y -= .098; for (const s of t.text) { lines.push({ text: s, x: L, y, size: .094, max: W }); y -= .078; }
  const top = y - .070; for (let i = 0; i < t.times; i++) lines.push({ text: t.word, x: L, y: top - i * .118, size: .150, max: W * .50 });
  y = top - t.times * .118 - .030; for (const s of t.end) { lines.push({ text: s, x: L, y, size: .094, max: W * (y > -.38 ? .5 : .62) }); y -= .078; } lines.push({ text: t.sign, x: R, y: -PAPER.h / 2 + .115, size: .165, max: W * .5, align: "right" });
  return { lines, spot: { x: .245, y: top - .150, a: -.055 } };
}
