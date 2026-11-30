// Accent swatches for the nav's colour picker. The colours themselves live in
// globals.css ([data-accent="…"] blocks and --swatch-* preview tokens).

export const ACCENTS = [
  { id: "pink", label: "Pink" },
  { id: "teal", label: "Teal" },
  { id: "blue", label: "Blue" },
  { id: "amber", label: "Amber" },
  { id: "purple", label: "Purple" },
] as const;

export type AccentId = (typeof ACCENTS)[number]["id"];

export const DEFAULT_ACCENT: AccentId = "pink";
export const ACCENT_STORAGE_KEY = "accent";

export function isAccent(v: unknown): v is AccentId {
  return ACCENTS.some((a) => a.id === v);
}

/**
 * Runs inline in <head> before first paint, so a saved accent never flashes
 * pink. Pink is the default and has no attribute. Storage may be blocked
 * (private mode, disabled cookies), hence the try/catch.
 */
export const ACCENT_INIT_SCRIPT = `try{var a=localStorage.getItem(${JSON.stringify(
  ACCENT_STORAGE_KEY,
)});if(${JSON.stringify(
  ACCENTS.map((a) => a.id).filter((id) => id !== DEFAULT_ACCENT),
)}.indexOf(a)>-1)document.documentElement.setAttribute("data-accent",a)}catch(e){}`;
