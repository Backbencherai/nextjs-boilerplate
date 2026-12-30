import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { ChatProvider } from "@/components/Chat";
import { Footer } from "@/components/Chrome";
import { Header } from "@/components/Header";
import { Reveal } from "@/components/Reveal";
import { introGuard } from "@/lib/intro-guard";
import { site } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} | Sports Court & Turf Construction, Mumbai`, template: `%s | ${site.name}` },
  description: "Sports Infrastructure India (SII) plans, designs, builds and helps operate sports courts, turfs, arenas, clubhouses, gyms and play areas across India. Based in Mumbai.",
  openGraph: { siteName: site.name, type: "website", locale: "en_IN", images: ["/img/share.jpg"] },
};
export const viewport: Viewport = { themeColor: "#0a1b33", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN" className={archivo.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: introGuard }} />
        <noscript><style>{".hero,.build{height:auto}.layers{display:block}.layers li{opacity:1}.hero-bar .tabs,.lights,.designer,.planner,.enquiry,.chat-fab{display:none}"}</style></noscript>
        <a className="skip" href="#main">Skip to content</a>
        <ChatProvider>
          <Header />
          {children}
          <Footer />
        </ChatProvider>
        <Reveal />
      </body>
    </html>
  );
}
