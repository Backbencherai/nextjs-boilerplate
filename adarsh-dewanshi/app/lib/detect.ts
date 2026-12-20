import { ALIASES } from "../data/aliases";
import { LANGUAGES } from "../data/languages";

// Which of the 117 is this? Accents, punctuation and capitals don't matter,
// a typo or two is forgiven, and "i love you so much" still counts as English.

export const norm = (s: string) =>
  s
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{M}+/gu, "")
    .replace(/['’`´ʻʼ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

type Cand = { n: string; lang: string };
let CANDS: Cand[] | null = null;
const cands = () => (CANDS ??= [...LANGUAGES, ...ALIASES].map((l) => ({ n: norm(l.text), lang: l.lang })).filter((c) => c.n.length > 0));

// little words that often come after it
const TAIL = new Set([
  "too",
  "so",
  "much",
  "sm",
  "smm",
  "very",
  "always",
  "forever",
  "more",
  "lots",
  "lot",
  "a",
  "baby",
  "babe",
  "babu",
  "jaan",
  "jaanu",
  "adarsh",
  "mucho",
  "beaucoup",
]);

function lev(a: string, b: string) {
  const s = Array.from(a);
  const t = Array.from(b);
  let prev = Array.from({ length: t.length + 1 }, (_, j) => j);
  for (let i = 1; i <= s.length; i++) {
    const cur = [i];
    for (let j = 1; j <= t.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (s[i - 1] === t[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[t.length];
}

export type Found = { langs: string[]; text: string; close: boolean };

export function detect(input: string): Found | null {
  const words = norm(input).split(" ").filter(Boolean);
  while (words.length > 1 && TAIL.has(words[words.length - 1])) words.pop();
  const q = words.join(" ");
  if (!q) return null;
  const list = cands();
  let close = false;

  // 1. exactly one of them
  let hit = list.find((c) => c.n === q);

  // 2. one of them inside a longer message
  if (!hit) {
    let longest = 0;
    for (const c of list) {
      if (c.n.length < 3 || c.n.length <= longest) continue;
      const inside = c.n.includes(" ") || q.includes(" ") ? ` ${q} `.includes(` ${c.n} `) : q.includes(c.n);
      if (inside) {
        hit = c;
        longest = c.n.length;
      }
    }
  }

  // 3. nearly one of them (a typo, a missing letter)
  if (!hit) {
    let best = 1;
    const ql = Array.from(q).length;
    for (const c of list) {
      const cl = Array.from(c.n).length;
      if (Math.abs(cl - ql) > Math.max(2, ql * 0.3)) continue;
      const d = lev(q, c.n);
      const L = Math.max(ql, cl);
      const r = d / L;
      if ((L <= 5 ? d <= 1 : r <= 0.28) && r < best) {
        best = r;
        hit = c;
      }
    }
    close = !!hit;
  }
  if (!hit) return null;

  // every language that writes it exactly the same way, in the order of the 117
  const same = new Set(list.filter((c) => c.n === hit!.n).map((c) => c.lang));
  const langs = LANGUAGES.map((l) => l.lang).filter((l, i, all) => same.has(l) && all.indexOf(l) === i);
  const main = LANGUAGES.find((l) => l.lang === langs[0]);
  return { langs, text: main?.text ?? input, close };
}
