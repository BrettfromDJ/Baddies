import "@fontsource-variable/hanken-grotesk";
import "@fontsource-variable/aleo";
import "@fontsource-variable/quicksand";
import "@fontsource/gorditas/700.css";
import "@fontsource-variable/shantell-sans/full.css";
import "@fontsource/space-mono/700.css";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/libre-caslon-condensed/500.css";
import type { Metadata, Viewport } from "next";
import { APP_NAME, TAGLINE } from "@/lib/config";
import { SKIN_SCRIPT } from "@/lib/skin";
import "./globals.css";
import "./skins/blocks.css";
import "./skins/boutique.css";
import "./skins/groovy.css";
import "./skins/bloomy.css";
import "./skins/charm.css";

export const metadata: Metadata = {
  title: APP_NAME,
  description: TAGLINE,
  applicationName: APP_NAME,
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#9cbcff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-skin="charm" suppressHydrationWarning>
      <body><script dangerouslySetInnerHTML={{ __html: SKIN_SCRIPT }} />{children}</body>
    </html>
  );
}
