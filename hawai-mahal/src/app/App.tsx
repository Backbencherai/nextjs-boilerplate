import { HomeScreen } from "../home/Home";
import { AirScreen, Veil } from "../story/Screen";
import { flat, home, way } from "./director";
import { mode, page, toast } from "./state";

export function App() {
  const m = mode.value, p = page.value, t = toast.value;
  return <><div id="yt" aria-hidden="true" />{(m === "open" || m === "fly") && way.value && <AirScreen />}{m === "home" && !flat.value && home.value && <HomeScreen />}{m === "home" && p && null}{t && <p class="ts" role="status" key={t.id}>{t.text}</p>}<Veil /></>;
}
