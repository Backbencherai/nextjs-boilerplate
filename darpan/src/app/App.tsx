import { FilmScreen, Veil } from "../story/Screen";
import { way } from "./director";
import { mode, toast } from "./state";

export function App() {
  const m = mode.value, t = toast.value;
  return <><div id="yt" aria-hidden="true" />{(m === "open" || m === "fly") && way.value && <FilmScreen />}
    {t && <p class="ts" role="status" key={t.id}>{t.text}</p>}<Veil /></>;
}
