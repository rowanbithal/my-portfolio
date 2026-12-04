import type { ReactNode } from "react";

/*
  Small building blocks from docs/STYLE_GUIDE.md, borrowed from the
  reference and set in the site's own fonts. All colour comes from the
  accent / neutral tokens, so the accent picker recolours everything.
*/

/** Outline icons, 24px grid, stroke 1.75, currentColor. */
export function Icon({
  name,
  className = "h-6 w-6",
}: {
  name: "user" | "wrench" | "rocket" | "newspaper" | "compass" | "arrow-up-right" | "arrow-right";
  className?: string;
}) {
  const paths: Record<typeof name, ReactNode> = {
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
      </>
    ),
    wrench: (
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    ),
    rocket: (
      <>
        <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
        <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
        <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
        <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
      </>
    ),
    newspaper: (
      <>
        <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
        <path d="M18 14h-8M15 18h-5M10 6h8v4h-8V6Z" />
      </>
    ),
    compass: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z" />
      </>
    ),
    "arrow-up-right": <path d="M7 17 17 7M8 7h9v9" />,
    "arrow-right": <path d="M5 12h14M13 6l6 6-6 6" />,
  };
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {paths[name]}
    </svg>
  );
}

/** Small accent square, then uppercase tracked label. */
export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={`flex items-center gap-2 font-mono text-xs tracking-[0.14em] text-(--color-accent) uppercase ${className}`}
    >
      <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-[1px] bg-(--color-accent)" />
      {children}
    </p>
  );
}

/**
 * The accent action line at the bottom of a card that is itself a link
 * (so this is a span, not a second link). Pair it with `group` on the card.
 */
export function CardAction({
  children,
  icon = "arrow-up-right",
}: {
  children: ReactNode;
  icon?: "arrow-up-right" | "arrow-right";
}) {
  return (
    <span className="inline-flex items-center gap-1 font-mono text-xs text-(--color-accent)">
      {children}
      <Icon
        name={icon}
        className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
      />
    </span>
  );
}
