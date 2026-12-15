import LoveFlower from "./components/LoveFlower";
import Story from "./components/Story";
import LanguageWall from "./components/LanguageWall";
import LoveCards from "./components/LoveCards";
import Reasons from "./components/Reasons";
import Bouquet from "./components/Bouquet";
import Gallery from "./components/Gallery";
import HeartMosaic from "./components/HeartMosaic";
import Letter from "./components/Letter";
import Finale from "./components/Finale";
import Ambient from "./components/Ambient";
import Nav from "./components/Nav";
import Intro from "./components/Intro";
import MusicPlayer from "./components/MusicPlayer";
import SmoothScroll from "./components/SmoothScroll";

export default function Home() {
  return (
    <main>
      <Intro />
      <SmoothScroll />
      <MusicPlayer />
      <Ambient />
      <Nav />
      <LoveFlower />
      <Story />
      <LanguageWall />
      <LoveCards />
      <Reasons />
      <Bouquet />
      <Gallery />
      <HeartMosaic />
      <Letter />
      <Finale />
    </main>
  );
}
