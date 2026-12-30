import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { ChatProvider } from "@/components/Chat";
import { Footer } from "@/components/Chrome";
import { Header } from "@/components/Header";
import { introGuard } from "@/lib/intro-guard";
import { site } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} | Courts, pitches and tracks`, template: `%s | ${site.name}` },
  description: "Sports courts, pitches and tracks planned to regulation size and built from the soil up. Explore 15 sports in 3D and see what fits your plot.",
  openGraph: { siteName: site.name, type: "website", locale: "en_IN" },
};
export const viewport: Viewport = { themeColor: "#0a1420" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN" className={archivo.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: introGuard }} />
        <ChatProvider>
          <Header />
          {children}
          <Footer />
        </ChatProvider>
      </body>
    </html>
  );
}
