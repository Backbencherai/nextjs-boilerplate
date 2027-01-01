import { FlatHome, HomeScreen } from "../home/Home";
import { BeadsPage } from "../pages/Beads";
import { BoothPage } from "../pages/Booth";
import { CarromPage } from "../pages/Carrom";
import { DeedPage } from "../pages/Deed";
import { LettersPage } from "../pages/Letters";
import { PhotosPage } from "../pages/Photos";
import { PrintsPage } from "../pages/Prints";
import { TunePage } from "../pages/Tune";
import { YoursPage } from "../pages/Yours";
import { FilmScreen, Veil } from "../story/Screen";
import { flat, home } from "./director";
import { mode, page, toast } from "./state";

export function App() {
  const m = mode.value, t = toast.value, p = m === "home" ? page.value : null;
  return <><div id="yt" aria-hidden="true" />{m === "film" && <FilmScreen />}{m === "home" && (home.value ? <HomeScreen /> : flat.value && <FlatHome />)}
    {p?.id === "photos" && <PhotosPage n={p.n} all={p.all} />}{p?.id === "letters" && <LettersPage n={p.n} />}{p?.id === "deed" && <DeedPage />}{p?.id === "booth" && <BoothPage kept={p.shot} />}{p?.id === "prints" && <PrintsPage photo={p.photo} straight={p.orders} />}{p?.id === "carrom" && <CarromPage code={p.code} />}{p?.id === "beads" && <BeadsPage code={p.code} />}{p?.id === "tune" && <TunePage code={p.code} />}{p?.id === "yours" && <YoursPage />}
    {t && <p class="ts" role="status" key={t.id}>{t.text}</p>}<Veil /></>;
}
