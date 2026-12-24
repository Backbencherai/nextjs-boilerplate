import type { ComponentChildren } from "preact";
import { mode, nav } from "./state";
import { film, flat, home } from "./director";
import { FilmScreen } from "../film/Screen";
import { HomeScreen } from "../places/Screen";
import { FlatDance, FlatFilm, FlatHome, FlatPhotos, FlatRings } from "../places/Flat";
import { GarbaPage } from "../pages/Garba";
import { LawsPage } from "../pages/Laws";
import { LetterPage, LettersPage } from "../pages/Letters";
import { MenuPage } from "../pages/Menu";
import { MomentsPage } from "../pages/Moments";
import { MoonPage } from "../pages/Moon";
import { PrintsPage } from "../pages/Prints";
import { RingsPage } from "../pages/Rings";
import { RoofPage, SkyPage } from "../pages/Roof";
import { SunPage } from "../pages/Sun";
import { YoursPage } from "../pages/Yours";

const PAGES: Record<string, () => ComponentChildren> = { sun: () => <SunPage />, garba: () => <GarbaPage />, moments: () => <MomentsPage />, earth: () => <RoofPage />, stars: () => <SkyPage />, rings: () => <RingsPage />, menu: () => <MenuPage />, letter: () => <LetterPage />, letters: () => <LettersPage />, laws: () => <LawsPage />, moon: () => <MoonPage />, prints: () => <PrintsPage />, yours: () => <YoursPage /> };
/** what leans on three dimensions has a page of its own for phones without them */
const FLAT: typeof PAGES = { garba: () => <FlatDance />, moments: () => <FlatPhotos />, earth: () => <FlatPhotos roof />, stars: () => <FlatPhotos roof />, rings: () => <FlatRings /> };
export function App() {
  const p = nav.value.page;
  return (
    <>
      <div id="yt" aria-hidden="true" />
      {mode.value === "film" && film.value && <FilmScreen />}
      {mode.value === "home" && home.value && <HomeScreen />}
      {flat.value && mode.value === "film" && <FlatFilm />}
      {flat.value && mode.value === "home" && <FlatHome />}
      {mode.value === "home" && p && ((flat.value && FLAT[p.id]) || PAGES[p.id])?.()}
    </>
  );
}
