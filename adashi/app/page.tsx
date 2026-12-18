import Chapters from "./components/Chapters";
import Cursor from "./components/Cursor";
import Flipbook from "./components/Flipbook";
import Footer from "./components/Footer";
import Hero from "./components/Hero";
import Letter from "./components/Letter";
import Lightbox from "./components/Lightbox";
import Loader from "./components/Loader";
import Manifesto from "./components/Manifesto";
import Moments from "./components/Moments";
import Nav from "./components/Nav";
import Reasons from "./components/Reasons";
import Ring from "./components/Ring";
import SayIt from "./components/SayIt";
import Smooth from "./components/Smooth";
import Wall from "./components/Wall";

export default function Page() {
  return (
    <>
      <Smooth />
      <Nav />
      <main>
        <Hero />
        <Manifesto />
        <Chapters />
        <Ring />
        <Moments />
        <Reasons />
        <Flipbook />
        <Wall />
        <Letter />
        <SayIt />
      </main>
      <Footer />
      <Lightbox />
      <Loader />
      <Cursor />
      <div className="grain" aria-hidden />
    </>
  );
}
