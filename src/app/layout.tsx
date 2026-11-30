import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { ACCENT_INIT_SCRIPT } from "@/lib/accent";
import { THEME_INIT_SCRIPT } from "@/lib/theme";

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const SITE_NAME = "Rowan Bithal";
const SITE_TAGLINE = "Software Engineer Portfolio";

export const metadata: Metadata = {
  title: {
    default: SITE_NAME,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_TAGLINE,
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
          <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-6">
            <main className="flex-1 py-12">{children}</main>
            <Footer siteName={SITE_NAME} />
          </div>
        </div>
      </body>
    </html>
  );
}
