import { useEffect, useState } from "preact/hooks";
import { dance, worlds } from "../content";
import { theDance } from "../app/ways";
import { play } from "../app/sound";
import { mouse } from "../app/state";
import { Top, useWords } from "./parts";

export function GarbaPage() {
  const d = theDance(), r = d.rounds.value, [line, set] = useState(0); useEffect(() => { let i = 0; dance.forEach(([n], k) => { if (r >= n) i = k; }); if (i !== line) { set(i); play("chime", i); } }, [r]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); d.push(e.key === "ArrowRight" ? 1 : -1); } }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, []);
  const words = useWords(dance.map(([, t]) => t));
  return (
    <section class="im garba">
      <Top name={worlds.garba.name} />
      <div class="im-b" ref={words}>
        <p class="sun-r" key={line} aria-live="polite">{dance[line][1]}</p>
        <p class="im-s">{mouse ? "Drag" : "Swipe"} across the world to spin it. Rounds danced: <b>{r}</b></p>
        <div class="im-a"><button type="button" class="go" onClick={() => d.push(1.3)}>One more round</button></div>
      </div>
    </section>
  );
}
