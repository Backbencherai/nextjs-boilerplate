import type { Metadata, Viewport } from "next";
import { Fraunces, Kalam, Plus_Jakarta_Sans } from "next/font/google";
import Dawn from "./os/Dawn";
import "./globals.css";
import "./apps.css";
import "./os/live.css";
import "./os/home.css";
import "./os/forever.css";
import "./paper/paper.css";
import "./make/made.css";
import "./make/maker.css";
import "./apps/phone.css";
import "./apps/words.css";
import "./apps/prints.css";
import "./apps/story.css";
import "./apps/wide.css";

const ui = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--f-ui" });
const serif = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], axes: ["SOFT", "opsz"], variable: "--f-serif" });
const hand = Kalam({ subsets: ["latin", "devanagari"], weight: ["400", "700"], variable: "--f-hand" });

export const metadata: Metadata = {
  title: "DewanshiOS",
  // what a chat shows above the link: the same words for our site and for one somebody made here
  description: "Tap to open it.",
  openGraph: { title: "Someone made this for you ♥", description: "Tap to open it.", type: "website" },
  twitter: { card: "summary", title: "Someone made this for you ♥", description: "Tap to open it." },
};

export const viewport: Viewport = {
  themeColor: "#14101a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/* Before anything is drawn: how much may move, and whether this is our own first page (a link somebody made or sent has a # in it) */
const FIRST = `(function(e,m){try{m=localStorage.getItem("dos-motion")}catch(_){}
if(m?m==="less":matchMedia("(prefers-reduced-motion: reduce)").matches)e.setAttribute("data-calm","");
e.dataset.way=location.hash.length>1?"link":"os"})(document.documentElement)`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning className={`${ui.variable} ${serif.variable} ${hand.variable}`}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: FIRST }} />
        <Dawn />
        {children}
      </body>
    </html>
  );
}
