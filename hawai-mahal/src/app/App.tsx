import { HomeScreen } from "../home/Home";
import { AirScreen, Veil } from "../story/Screen";
import { flat, home, way } from "./director";
import { LettersPage } from "../pages/Letters";
import { MenuPage } from "../pages/Menu";
import { PhotosPage } from "../pages/Photos";
import { WordsPage } from "../pages/Words";
import { mode, page, toast, type Page } from "./state";

function Open({ p }: { p: Page }) {
  switch (p.id) {
    case "photos": return <PhotosPage n={p.n} />;
    case "letters": return <LettersPage n={p.n} />;
    case "words": return <WordsPage n={p.n} />;
    case "menu": return <MenuPage />;
    default: return null;
  }
}

export function App() {
  const m = mode.value, p = page.value, t = toast.value;
  return <><div id="yt" aria-hidden="true" />{(m === "open" || m === "fly") && way.value && <AirScreen />}{m === "home" && !flat.value && home.value && <HomeScreen />}{m === "home" && p && <Open p={p} />}{t && <p class="ts" role="status" key={t.id}>{t.text}</p>}<Veil /></>;
}
