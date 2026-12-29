import { play } from "../app/sound";
import { WHENS, type When } from "../home/when";

/** seven small skies to choose from. null: the one outside */
export function Hours({ now, pick, label, live = "Like outside" }: { now: When | null; pick: (w: When | null) => void; label: string; live?: string }) {
  const all: [When | null, string][] = [[null, live], ...WHENS]; return <div class="hrs"><div role="radiogroup" aria-label={label}>{all.map(([w, t]) => <button key={t} type="button" role="radio" aria-checked={now === w} aria-label={t} class={w ?? "live"} onClick={() => { if (now !== w) { play("switch"); pick(w); } }}><i /></button>)}</div><p><span>{label}</span><b key={String(now)}>{all.find(([w]) => w === now)?.[1]}</b></p></div>;
}
