// Accent swatches for the nav's colour picker. The colours themselves live in
// globals.css ([data-accent="…"] blocks and --swatch-* preview tokens).

// The first entry is the default: it has no data-accent attribute and is
// never stored, so the base tokens in globals.css apply.
export const ACCENTS = [
  { id: "teal", label: "Teal" },
  { id: "pink", label: "Pink" },
  { id: "blue", label: "Blue" },
  { id: "amber", label: "Amber" },
  { id: "purple", label: "Purple" },
] as const;

export type AccentId = (typeof ACCENTS)[number]["id"];

export const DEFAULT_ACCENT: AccentId = "teal";
export const ACCENT_STORAGE_KEY = "accent";

export function isAccent(v: unknown): v is AccentId {
  return ACCENTS.some((a) => a.id === v);
}

/**
 * Runs inline in <head> before first paint, so a saved accent never flashes
 * teal. Teal is the default and has no attribute; any other stored id
 * (including "pink", the old default) is applied as data-accent. Storage may be blocked
 * (private mode, disabled cookies), hence the try/catch.
 */
export const ACCENT_INIT_SCRIPT = `try{var a=localStorage.getItem(${JSON.stringify(
  ACCENT_STORAGE_KEY,
)});if(${JSON.stringify(
  ACCENTS.map((a) => a.id).filter((id) => id !== DEFAULT_ACCENT),
)}.indexOf(a)>-1)document.documentElement.setAttribute("data-accent",a)}catch(e){}`;
