"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// Logical phone screen (roughly a 6.1" phone) plus the bezel around it.
// Keep in sync with the frame in demos/marketroom/public/index.html.
const SCREEN_W = 393;
const SCREEN_H = 852;
const BEZEL = 12;
const DEVICE_W = SCREEN_W + BEZEL * 2;
const DEVICE_H = SCREEN_H + BEZEL * 2;
// Status-bar strip at the top of the screen that holds the camera pill, so
// the pill never covers the app's own top bar.
const STATUS_H = 48;

// Wider than a phone: show the frame. Phones get a link to the full-screen app.
const WIDE_QUERY = "(min-width: 501px)";

function subscribeWide(onChange: () => void) {
  const mq = window.matchMedia(WIDE_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

// Background colour at the top of the app, so the status strip matches the
// screen the app is showing (light or dark).
function topColour(doc: Document): string | null {
  let el = doc.elementFromPoint(doc.documentElement.clientWidth / 2, 1);
  while (el) {
    const c = getComputedStyle(el).backgroundColor;
    if (c && c !== "transparent" && c !== "rgba(0, 0, 0, 0)") return c;
    el = el.parentElement;
  }
  return null;
}

/**
 * The MarketRoom demo inside a phone-shaped frame, scaled down to fit short
 * windows. Renders nothing on phone-width screens.
 */
export function PhoneDemo({ src }: { src: string }) {
  const wide = useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE_QUERY).matches,
    () => false,
  );
  const [scale, setScale] = useState(1);
  const [statusBg, setStatusBg] = useState<string | null>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!wide) return;
    const fit = () => {
      const width = slotRef.current?.parentElement?.clientWidth ?? DEVICE_W;
      setScale(
        Math.max(0.3, Math.min(1, (window.innerHeight - 48) / DEVICE_H, width / DEVICE_W)),
      );
    };
    fit();
    window.addEventListener("resize", fit);
    const sync = window.setInterval(() => {
      try {
        const doc = frameRef.current?.contentDocument;
        const c = doc && topColour(doc);
        if (c) setStatusBg(c);
      } catch {
        // Not readable yet (or cross-origin); keep the default.
      }
    }, 500);
    return () => {
      window.removeEventListener("resize", fit);
      window.clearInterval(sync);
    };
  }, [wide]);

  if (!wide) return null;

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        ref={slotRef}
        className="relative shrink-0"
        style={{ width: DEVICE_W * scale, height: DEVICE_H * scale }}
      >
        <div
          className="absolute top-0 left-0 origin-top-left bg-[#111214] shadow-[0_0_0_2px_#3a3b3f,0_30px_70px_rgba(0,0,0,0.28),0_10px_24px_rgba(0,0,0,0.18)]"
          style={{
            width: DEVICE_W,
            height: DEVICE_H,
            padding: BEZEL,
            borderRadius: 48 + BEZEL,
            transform: `scale(${scale})`,
          }}
        >
          <div
            className="flex flex-col overflow-hidden bg-white"
            style={{ width: SCREEN_W, height: SCREEN_H, borderRadius: 48 }}
          >
            <div
              aria-hidden
              className="relative shrink-0 transition-colors"
              style={{ height: STATUS_H, background: statusBg ?? undefined }}
            >
              <div className="absolute top-[11px] left-1/2 h-[34px] w-[120px] -translate-x-1/2 rounded-full bg-black" />
            </div>
            <iframe
              ref={frameRef}
              src={src}
              title="MarketRoom demo"
              className="block min-h-0 w-full flex-1 border-0"
            />
          </div>
        </div>
      </div>
      <a
        href={src}
        target="_blank"
        rel="noopener"
        className="font-mono text-sm text-(--color-muted) hover:text-(--color-accent) hover:underline"
      >
        Open full screen ↗
      </a>
    </div>
  );
}
