import { FlatHome, HomeScreen } from "../home/Home";
import { FilmScreen, Veil } from "../story/Screen";
import { flat, home, way } from "./director";
import { mode, toast } from "./state";

export function App() {
  const m = mode.value, t = toast.value;
  return <><div id="yt" aria-hidden="true" />{(m === "open" || m === "fly") && way.value && <FilmScreen />}{m === "home" && (home.value ? <HomeScreen /> : flat.value && <FlatHome />)}
    {t && <p class="ts" role="status" key={t.id}>{t.text}</p>}<Veil /></>;
}
