import type { Metadata, Viewport } from "next";
import { Syne, Instrument_Serif, Inter_Tight } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";

const display = Syne({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--f-display" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--f-serif" });
const sans = Inter_Tight({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--f-sans" });

export const metadata: Metadata = {
  title: "ADASHI — a love story, in motion",
  description: "71 photographs, 117 languages, one heart.",
};

export const viewport: Viewport = {
  themeColor: "#121110",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`locked ${display.variable} ${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
