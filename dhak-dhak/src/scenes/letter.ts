import { wideOf, type Line } from "../lib/pen";
import { PAPER } from "../shape/desk";
export type Text = { hello: string; text: string[]; word: string; times: number; end: string[]; sign: string };
/** the letter on the paper: a greeting, a few lines, the name three times next to the photo, and who wrote it */
export function lay(t: Text): { lines: Line[]; spot: { x: number; y: number; a: number } } {
  const L = -PAPER.w / 2 + .085, R = PAPER.w / 2 - .075, W = R - L, lines: Line[] = []; let y = PAPER.h / 2 - .165;
  const four = t.text.length > 3; lines.push({ text: t.hello, x: L, y, size: .150, max: W * .7 }); y -= .098; for (const s of t.text) { lines.push({ text: s, x: L, y, size: four ? .084 : .094, max: W }); y -= four ? .066 : .078; }
  const top = y - .070; for (let i = 0; i < t.times; i++) lines.push({ text: t.word, x: L, y: top - i * .118, size: .150, max: W * .50 });
  y = top - t.times * .118 - .030; const foot = -PAPER.h / 2 + .115, sign = Math.min(wideOf(t.sign) * .165, W * .5); const end = t.end.map((s) => { const row = { text: s, x: L, y, size: .094, max: Math.min(W * (y > -.38 ? .5 : .62), y < foot + .15 ? W - sign - .05 : W) }; y -= .078; return row; }), one = Math.min(.094, ...end.map((r) => r.max / Math.max(.1, wideOf(r.text)))); for (const r of end) lines.push({ ...r, size: one }); lines.push({ text: t.sign, x: R, y: foot, size: .165, max: W * .5, align: "right" });
  return { lines, spot: { x: .245, y: top - .150, a: -.055 } };
}

/** a text in this many lines, all of them about equally long */
export function wrap(text: string, n: number): string[] {
  const w = text.split(/\s+/).filter(Boolean), fold = (max: number) => { const out: string[] = []; let l = ""; for (const q of w) { const t = l ? `${l} ${q}` : q; if (l && wideOf(t) > max) { out.push(l); l = q; } else l = t; } if (l) out.push(l); return out; };
  let lo = Math.max(0, ...w.map(wideOf)), hi = Math.max(lo, wideOf(text)); for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (fold(m).length <= n) hi = m; else lo = m; } return fold(hi + 1e-6);
}
