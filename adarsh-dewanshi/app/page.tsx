import Book from "./components/Book";
import Booth from "./components/Booth";
import Cursor from "./components/Cursor";
import Envelope from "./components/Envelope";
import Footer from "./components/Footer";
import Hero from "./components/Hero";
import Jar from "./components/Jar";
import Letter from "./components/Letter";
import Lightbox from "./components/Lightbox";
import Nav from "./components/Nav";
import Pile from "./components/Pile";
import Question from "./components/Question";
import Reasons from "./components/Reasons";
import Smooth from "./components/Smooth";
import Story from "./components/Story";

export default function Page() {
  return (
    <>
      <Smooth />
      <Nav />
      <main>
        <Hero />
        <Story />
        <Booth />
        <Book />
        <Pile />
        <Jar />
        <Reasons />
        <Letter />
        <Question />
      </main>
      <Footer />
      <Lightbox />
      <Envelope />
      <Cursor />
    </>
  );
}
