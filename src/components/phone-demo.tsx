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
// Matches the page's md breakpoint, where the phone sits beside the write-up.
const SIDE_BY_SIDE_QUERY = "(min-width: 768px)";
// Space kept below the phone for the "Open full screen" link, and at the
// window edges.
const LINK_H = 36;
const EDGE = 16;
const MIN_SCALE = 0.45;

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
 * The element's top in page coordinates as laid out at the top of the page,
 * whatever the current scroll position.
 *
 * The phone's column is `position: sticky`, so its own rect follows the
 * scroll: after a client-side navigation from a scrolled page, the new page
 * mounts while the window is still scrolled, the column is stuck just below
 * the sticky site header, and `rect.top + scrollY` comes out hundreds of pixels too low
 * (shrinking the phone to its minimum). So measure from the nearest
 * ancestor that isn't sticky, plus the element's offset inside the sticky
 * part (which doesn't change while it's stuck).
 */
function pageTop(el: HTMLElement): number {
  let sticky: HTMLElement | null = null;
  for (let n: HTMLElement | null = el; n; n = n.parentElement) {
    if (getComputedStyle(n).position === "sticky") {
      sticky = n;
      break;
    }
  }
  if (!sticky?.parentElement) return el.getBoundingClientRect().top + window.scrollY;
  const inner = el.getBoundingClientRect().top - sticky.getBoundingClientRect().top;
  const parent = sticky.parentElement;
  const parentTop = parent.getBoundingClientRect().top + window.scrollY;
  // The sticky element's resting place: where it starts inside its parent.
  // offsetTop isn't reliable for sticky elements (it includes the stick), so
  // use the parent's padding-top plus the sticky element's margin-top.
  const rest =
    parseFloat(getComputedStyle(parent).paddingTop) +
    parseFloat(getComputedStyle(sticky).marginTop);
  return parentTop + rest + inner;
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
      const slot = slotRef.current;
      const width = slot?.parentElement?.clientWidth ?? DEVICE_W;
      // Beside the write-up (md and up) the phone sits at the top of the page,
      // so fit it between its own top edge and the bottom of the window: the
      // whole phone is visible on load. Its top edge already includes the
      // sticky site header (in flow above <main>), and once stuck the column
      // sits higher (header + 1rem), so it stays fully visible. Stacked (narrower) layouts just fit it
      // to the window height.
      let available = window.innerHeight - 2 * EDGE;
      if (slot && window.matchMedia(SIDE_BY_SIDE_QUERY).matches) {
        const top = pageTop(slot);
        available = window.innerHeight - Math.max(top, EDGE) - EDGE;
      }
      available -= LINK_H;
      setScale(Math.max(MIN_SCALE, Math.min(1, available / DEVICE_H, width / DEVICE_W)));
    };
    fit();
    window.addEventListener("resize", fit);
    // Web fonts can shift the layout after the first fit, and the page around
    // the phone can change size (fonts, images, the grid switching columns).
    document.fonts?.ready.then(fit).catch(() => {});
    const layout = slotRef.current?.closest("article") ?? document.body;
    const ro = new ResizeObserver(fit);
    ro.observe(layout);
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
      ro.disconnect();
      window.removeEventListener("resize", fit);
      window.clearInterval(sync);
    };
  }, [wide]);

  if (!wide) return null;

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        ref={slotRef}
        className="relative shrink-0"
        style={{ width: DEVICE_W * scale, height: DEVICE_H * scale }}
      >
        <div
          className="absolute top-0 left-0 origin-top-left bg-[#111214] shadow-[0_0_0_2px_#3a3b3f,0_30px_70px_rgba(0,0,0,0.28),0_10px_24px_rgba(0,0,0,0.18)] dark:shadow-[0_0_0_2px_#4a4b50,0_30px_70px_rgba(0,0,0,0.6),0_10px_24px_rgba(0,0,0,0.4)]"
          style={{
            width: DEVICE_W,
            height: DEVICE_H,
            padding: BEZEL,
            borderRadius: 48 + BEZEL,
            transform: `scale(${scale})`,
          }}
        >
          <div
            // Shows only until the app paints; matches its light / dark background.
            className="flex flex-col overflow-hidden bg-white dark:bg-[#141414]"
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
