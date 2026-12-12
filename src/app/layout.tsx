import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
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
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT + ACCENT_INIT_SCRIPT }} />
      </head>
      <body className={mono.variable}>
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
