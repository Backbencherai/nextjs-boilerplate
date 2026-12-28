import { HomeScreen } from "../home/Home";
import { FilmScreen, Veil } from "../story/Screen";
import { flat, home, way } from "./director";
import { mode, page, toast } from "./state";

export function App() {
  const m = mode.value, p = page.value, t = toast.value; void p; void flat;
  return <><div id="yt" aria-hidden="true" />{(m === "open" || m === "fly") && way.value && <FilmScreen />}{m === "home" && home.value && <HomeScreen />}{t && <p class="ts" role="status" key={t.id}>{t.text}</p>}<Veil /></>;
}
