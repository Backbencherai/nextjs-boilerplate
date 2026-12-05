import type { Metadata, Viewport } from "next";
import "@fontsource/outfit/latin-600.css";
import "@fontsource/outfit/latin-700.css";
import "@fontsource/outfit/latin-800.css";
import "@fontsource/outfit/latin-900.css";
import "@fontsource/nunito/latin-600.css";
import "@fontsource/nunito/latin-700.css";
import "@fontsource/nunito/latin-800.css";
import "@fontsource/nunito/latin-900.css";
import "@fontsource-variable/inter/wght.css";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import { Shell } from "@/components/Shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sky for Two · Adarsh ❤ Dewanshi",
  description: "Fly two planes together in one live sky: the real sun and moon, live weather and wind, festivals and news. Any couple can make their own sky and share the code.",
  applicationName: "Sky for Two",
  appleWebApp: { capable: true, title: "Sky for Two", statusBarStyle: "black-translucent" },
  other: { "apple-mobile-web-app-capable": "yes", "format-detection": "telephone=no" },
  icons: { icon: [{ url: "/icon-192.png", sizes: "192x192" }, { url: "/icon.svg" }], apple: "/apple-touch-icon.png" },
};
export const viewport: Viewport = { themeColor: "#0d1638", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
