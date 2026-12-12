import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_URL } from "@/lib/site";

/*
  The link-preview card shared by every route's opengraph-image.tsx. Colours
  are the dark theme's tokens from globals.css (ImageResponse can't read CSS
  variables). Uses the built-in font so rendering never needs the network.
*/

export const OG_SIZE = { width: 1200, height: 630 };

const BG = "#131313";
const PANEL = "#1B1B1B";
const INK = "#faf5f6";
const MUTED = "#9a9a9a";
const LINE = "#3a3636";
const ACCENT = "#3db19a";

/** Cut at a word boundary so the card never shows half a word. */
function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,.:;]+$/, "")}…`;
}

export function ogImage({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  const host = SITE_URL.replace(/^https?:\/\//, "");
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: BG,
          backgroundImage: `radial-gradient(ellipse at 100% 100%, rgba(61,177,154,0.22) 0%, ${BG} 60%)`,
          color: INK,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {/* A small pixel mark, echoing the site's pixel-grid motif. */}
          <div style={{ display: "flex", flexWrap: "wrap", width: 36, height: 36 }}>
            {[1, 0, 1, 0, 1, 0, 1, 0, 1].map((on, i) => (
              <div
                key={i}
                style={{ width: 12, height: 12, background: on ? ACCENT : PANEL }}
              />
            ))}
          </div>
          <div style={{ fontSize: 30, fontWeight: 600 }}>{SITE_NAME}</div>
          <div
            style={{
              marginLeft: "auto",
              fontSize: 22,
              color: ACCENT,
              textTransform: "uppercase",
              letterSpacing: 4,
            }}
          >
            {eyebrow}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              fontSize: title.length > 32 ? 64 : 80,
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: -1.5,
              maxWidth: 1000,
            }}
          >
            {title}
          </div>
          {description ? (
            <div style={{ fontSize: 30, lineHeight: 1.4, color: MUTED, maxWidth: 980 }}>
              {clip(description, 140)}
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            borderTop: `2px solid ${LINE}`,
            paddingTop: 22,
            fontSize: 22,
            color: MUTED,
          }}
        >
          {host}
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
