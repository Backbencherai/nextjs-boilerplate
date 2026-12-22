import type { Metadata, Viewport } from "next";
import { Fraunces, Kalam, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import "./apps.css";
import "./os/live.css";
import "./os/forever.css";
import "./apps/phone.css";
import "./apps/words.css";
import "./apps/prints.css";
import "./apps/story.css";

const ui = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--f-ui" });
const serif = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], axes: ["SOFT", "opsz"], variable: "--f-serif" });
const hand = Kalam({ subsets: ["latin", "devanagari"], weight: ["400", "700"], variable: "--f-hand" });

export const metadata: Metadata = {
  title: "DewanshiOS",
  description: "A whole operating system made for Dewanshi: our photos, our song, 117 languages and 22,000 I love yous, one app at a time.",
};

export const viewport: Viewport = {
  themeColor: "#14101a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" className={`${ui.variable} ${serif.variable} ${hand.variable}`}>
      <body>{children}</body>
    </html>
  );
}
