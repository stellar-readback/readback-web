import "@fontsource/b612/400.css";
import "@fontsource/b612/700.css";
import "@fontsource/b612-mono/400.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Frame } from "@/components/Frame";
import { MESSAGES } from "@/lib/messages";

export const metadata: Metadata = {
  title: { default: "Readback: read a Stellar transaction before you sign it", template: "%s | Readback" },
  description: "Paste a Stellar transaction and read what it does in plain words. Your browser does the reading.",
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#d3dedf" }, { media: "(prefers-color-scheme: dark)", color: "#1b2a33" }],
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <noscript>
          <div className="notice" role="status">
            <p lang="en">{MESSAGES.en.noscript}</p>
            <p lang="es">{MESSAGES.es.noscript}</p>
            <p lang="fr">{MESSAGES.fr.noscript}</p>
          </div>
        </noscript>
        <Frame>{children}</Frame>
      </body>
    </html>
  );
}
