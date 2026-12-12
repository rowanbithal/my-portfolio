import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { Palette } from "@/components/palette/palette";
import { ACCENT_INIT_SCRIPT } from "@/lib/accent";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

// The site's main face, self-hosted (OFL, from @fontsource/ia-writer-mono 5.3.1).
// Regular and bold only: nothing on the site sets italic.
const iaWriter = localFont({
  src: [
    { path: "./fonts/ia-writer-mono/ia-writer-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/ia-writer-mono/ia-writer-mono-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-ia-writer-mono",
  display: "swap",
  fallback: ["monospace"],
});

export const metadata: Metadata = {
  // Resolves relative canonical, Open Graph and image URLs to absolute ones.
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  openGraph: {
    siteName: SITE_NAME,
    locale: "en_GB",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // The inline script sets data-theme and data-accent before React
    // hydrates, so the attributes can differ from the server HTML.
    <html lang="en" className={`${mono.variable} ${iaWriter.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT + ACCENT_INIT_SCRIPT }} />
      </head>
      <body>
        <div className="flex min-h-dvh flex-col">
          {/* Full-width sticky band; its contents share the column below. */}
          <Nav siteName={SITE_NAME} />
          <div className="site-container flex flex-1 flex-col">
            <main className="flex-1 py-12">{children}</main>
            <Footer siteName={SITE_NAME} />
          </div>
        </div>
        <Palette />
      </body>
    </html>
  );
}
