import Book from "./components/Book";
import Bouquet from "./components/Bouquet";
import Booth from "./components/Booth";
import Coupons from "./components/Coupons";
import Cursor from "./components/Cursor";
import Delights from "./components/Delights";
import Develop from "./components/Develop";
import Envelope from "./components/Envelope";
import Footer from "./components/Footer";
import Hero from "./components/Hero";
import Jar from "./components/Jar";
import Letter from "./components/Letter";
import LiveBooth from "./components/LiveBooth";
import Lightbox from "./components/Lightbox";
import Memory from "./components/Memory";
import Nav from "./components/Nav";
import OpenWhen from "./components/OpenWhen";
import Pile from "./components/Pile";
import Question from "./components/Question";
import Reasons from "./components/Reasons";
import SayIt from "./components/SayIt";
import Smooth from "./components/Smooth";
import Story from "./components/Story";
import Tear from "./components/Tear";
import Words from "./components/Words";

export default function Page() {
  return (
    <>
      <Smooth />
      <Nav />
      <main>
        <Hero />
        <Tear from="hero" seed={1} />
        <Words />
        <Tear from="words" seed={2} />
        <Booth />
        <Tear from="booth" seed={3} />
        <LiveBooth />
        <Tear from="live" seed={11} />
        <Story />
        <Tear from="story" seed={4} />
        <Book />
        <Tear from="book" seed={5} />
        <Pile />
        <Tear from="pile" seed={6} />
        <Memory />
        <Tear from="memory" seed={12} />
        <Jar />
        <Tear from="jar" seed={7} />
        <SayIt />
        <Tear from="sayit" seed={13} />
        <Bouquet />
        <Tear from="bouquet" seed={14} />
        <Reasons />
        <Tear from="reasons" seed={8} />
        <Coupons />
        <Tear from="coupons" seed={15} />
        <OpenWhen />
        <Tear from="openwhen" seed={16} />
        <Letter />
        <Tear from="letter" seed={9} />
        <Question />
      </main>
      <Tear from="question" seed={10} />
      <Footer />
      <Lightbox />
      <Envelope />
      <Cursor />
      <Develop />
      <Delights />
    </>
  );
}
