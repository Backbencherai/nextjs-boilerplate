import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Inter, Caveat } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";

const serif = Bodoni_Moda({ variable: "--font-serif", subsets: ["latin"], style: ["normal", "italic"], weight: ["400", "500", "600"] });
const sans = Inter({ variable: "--font-sans", subsets: ["latin"] });
const hand = Caveat({ variable: "--font-hand", subsets: ["latin"], weight: ["400", "600"] });

export const metadata: Metadata = {
  title: "22,000 times I love you",
  description: "“I love you”, written 22,000 times in 117 languages and grown into one flower.",
};

export const viewport: Viewport = {
  themeColor: "#2a0711",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${hand.variable}`}>
      <body>{children}</body>
    </html>
  );
}
