import type { Metadata, Viewport } from "next";
import { Fraunces, Kalam, Nunito } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";

const display = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], axes: ["SOFT", "WONK", "opsz"], variable: "--f-display" });
const hand = Kalam({ subsets: ["latin", "devanagari"], weight: ["300", "400", "700"], variable: "--f-hand" });
const sans = Nunito({ subsets: ["latin"], weight: ["400", "600", "700", "800"], variable: "--f-sans" });

export const metadata: Metadata = {
  title: "Adarsh × Dewanshi ♡",
  description: "A scrapbook of us: every photo of the two of us, 117 languages, 22,000 I love yous.",
};

export const viewport: Viewport = {
  themeColor: "#f6d6d3",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`locked ${display.variable} ${hand.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
