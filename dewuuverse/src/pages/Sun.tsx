import { signal } from "@preact/signals";
import { useEffect } from "preact/hooks";
import { reasons } from "../content";
import { home } from "../app/director";
import { go } from "../app/state";
import { play } from "../app/sound";
import { buzz } from "../lib/haptic";
import { load, save } from "../lib/store";
import { Top, useWords } from "./parts";

/* The sun is she. Every touch makes it flare up and say another reason. */
const n = signal(load("dv-reason", -1));
let last = 0;
export function shine() { const now = performance.now(); if (now - last < 420) return; last = now; n.value = (n.value + 1) % reasons.length; save("dv-reason", n.value); play("flare"); buzz([10, 30, 16]); if (home.value) home.value.flare = 1; }
export function SunPage() {
  useEffect(() => { if (n.value < 0) { const t = setTimeout(shine, 900); return () => clearTimeout(t); } }, []); const i = Math.max(0, n.value), words = useWords(reasons);
  return (
    <section class="im sun">
      <Top name="You" />
      <div class="im-b" ref={words}>
        <p class="sun-r" key={i} aria-live="polite">{reasons[i]}</p>
        <p class="im-s">Reason {i + 1} of {reasons.length}. The other {(22000 - reasons.length).toLocaleString("en-US")} I tell you in person.</p>
        <div class="im-a"><button type="button" class="go" onClick={shine}>Touch the sun</button><button type="button" class="go two" onClick={() => { play("page"); go({ page: { id: "letter" } }); }}>Read my letter</button></div>
      </div>
    </section>
  );
}
