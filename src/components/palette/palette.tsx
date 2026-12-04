import { buildPaletteData } from "@/lib/palette/build-data";
import { CommandPalette } from "./command-palette";

/**
 * Server wrapper, mounted once in the root layout. It builds the palette's
 * data (projects, posts, site copy) at build time and hands it to the
 * client palette, which listens for ⌘K / Ctrl+K / "/" and the nav button.
 */
export function Palette() {
  return <CommandPalette data={buildPaletteData()} />;
}
