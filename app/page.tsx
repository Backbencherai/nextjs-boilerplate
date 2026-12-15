import LoveFlower from "./components/LoveFlower";
import Story from "./components/Story";
import LanguageWall from "./components/LanguageWall";
import LoveCards from "./components/LoveCards";
import Reasons from "./components/Reasons";
import Bouquet from "./components/Bouquet";
import Gallery from "./components/Gallery";
import HeartMosaic from "./components/HeartMosaic";
import Scratch from "./components/Scratch";
import Letter from "./components/Letter";
import HoldHeart from "./components/HoldHeart";
import Finale from "./components/Finale";
import Ambient from "./components/Ambient";
import Nav from "./components/Nav";
import Intro from "./components/Intro";
import SmoothScroll from "./components/SmoothScroll";
import Assemble from "./components/Assemble";
import SectionNav from "./components/SectionNav";
import Cursor from "./components/Cursor";

export default function Home() {
  return (
    <main>
      <Intro />
      <Assemble />
      <SmoothScroll />
      <Cursor />
      <Ambient />
      <Nav />
      <SectionNav />
      <LoveFlower />
      <Story />
      <LanguageWall />
      <LoveCards />
      <Reasons />
      <Bouquet />
      <Gallery />
      <HeartMosaic />
      <Scratch />
      <Letter />
      <HoldHeart />
      <Finale />
    </main>
  );
}
