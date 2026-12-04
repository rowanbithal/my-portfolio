/*
  Tiny pixel-art icons for "Outside of code", drawn on a 9×9 grid in the
  pixel-grid palette: A = accent, P = muted at 45%, B = faint, . = empty.
  Decorative (aria-hidden). Inside a `group` card, the cells lift one after
  another on hover, a small wave; motion-safe only.
*/

const ART = {
  flag: [
    ".........",
    ".PABABAB.",
    ".PBABABA.",
    ".PABABAB.",
    ".PBABABA.",
    ".P.......",
    ".P.......",
    ".P.......",
    "PPP......",
  ],
  glove: [
    "...AAAA..",
    "..AAAAAA.",
    ".AAAAAAAA",
    ".AAAAAAAA",
    "AABAAAAAA",
    "AAABAAAAA",
    ".AAAAAAA.",
    "..PPPPP..",
    "..PPPPP..",
  ],
  knight: [
    "....AA...",
    "...AAAA..",
    "..AAAAAA.",
    ".AABAAAA.",
    "AAAAAAAA.",
    "AAA.AAAA.",
    "...AAAAA.",
    "..AAAAAA.",
    ".PPPPPPP.",
  ],
} as const;

export type PixelArt = keyof typeof ART;

const CELL: Record<string, string> = {
  A: "bg-(--color-accent)",
  P: "bg-(--color-muted)/45",
  B: "bg-(--color-faint)",
};

export function PixelIcon({ art, className = "w-12" }: { art: PixelArt; className?: string }) {
  const rows = ART[art];
  return (
    <div aria-hidden className={`grid grid-cols-9 gap-px ${className}`}>
      {rows.flatMap((row, y) =>
        row.split("").map((c, x) => (
          <span
            key={`${x}-${y}`}
            className={`aspect-square rounded-[1px] ${
              c === "." ? "" : `${CELL[c]} transition-transform duration-200 ease-out motion-safe:group-hover:-translate-y-0.5`
            }`}
            style={c === "." ? undefined : { transitionDelay: `${x * 35}ms` }}
          />
        )),
      )}
    </div>
  );
}
