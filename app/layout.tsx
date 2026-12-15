import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Geist_Mono, Dancing_Script, Space_Grotesk } from "next/font/google";
import "./globals.css";

const serif = Cormorant_Garamond({ variable: "--font-serif", subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"] });
const mono = Geist_Mono({ variable: "--font-mono", subsets: ["latin"] });
const script = Dancing_Script({ variable: "--font-script", subsets: ["latin"] });
const sans = Space_Grotesk({ variable: "--font-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "22,000 times I love you · 117 languages",
  description: "I wrote “I love you” 22,000 times in 117 languages and grew them into one flower.",
};

export const viewport: Viewport = {
  themeColor: "#07030a",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${serif.variable} ${mono.variable} ${script.variable} ${sans.variable}`}>{children}</body>
    </html>
  );
}
