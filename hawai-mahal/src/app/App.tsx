import { FlatHome, HomeScreen } from "../home/Home";
import { AirScreen, Veil } from "../story/Screen";
import { flat, home, way } from "./director";
import { BoothPage } from "../pages/Booth";
import { DeedPage } from "../pages/Deed";
import { LettersPage } from "../pages/Letters";
import { MenuPage } from "../pages/Menu";
import { PhotosPage } from "../pages/Photos";
import { PrintsPage } from "../pages/Prints";
import { WordsPage } from "../pages/Words";
import { YoursPage } from "../pages/Yours";
import { mode, page, toast, type Page } from "./state";

function Open({ p }: { p: Page }) {
  switch (p.id) {
    case "photos": return <PhotosPage n={p.n} />;
    case "letters": return <LettersPage n={p.n} />;
    case "words": return <WordsPage n={p.n} />;
    case "booth": return <BoothPage />;
    case "deed": return <DeedPage />;
    case "prints": return <PrintsPage photo={p.photo} straight={p.orders} />;
    case "menu": return <MenuPage />;
    case "yours": return <YoursPage />;
  }
}

export function App() {
  const m = mode.value, p = page.value, t = toast.value;
  return <><div id="yt" aria-hidden="true" />{(m === "open" || m === "fly") && way.value && <AirScreen />}{m === "home" && (flat.value ? <FlatHome /> : home.value && <HomeScreen />)}{m === "home" && p && <Open p={p} />}{t && <p class="ts" role="status" key={t.id}>{t.text}</p>}<Veil /></>;
}
