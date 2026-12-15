import LoveFlower from "./components/LoveFlower";
import Story from "./components/Story";
import LanguageWall from "./components/LanguageWall";
import LoveCards from "./components/LoveCards";
import Bouquet from "./components/Bouquet";
import Gallery from "./components/Gallery";
import HeartMosaic from "./components/HeartMosaic";
import Letter from "./components/Letter";
import Finale from "./components/Finale";
import Ambient from "./components/Ambient";
import Nav from "./components/Nav";

export default function Home() {
  return (
    <main>
      <Ambient />
      <Nav />
      <LoveFlower />
      <Story />
      <LanguageWall />
      <LoveCards />
      <Bouquet />
      <Gallery />
      <HeartMosaic />
      <Letter />
      <Finale />
    </main>
  );
}
