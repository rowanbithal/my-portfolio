import { ogAlt, ogImageFor } from "@/lib/page-metadata";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = ogAlt("/about");

export default function Image() {
  return ogImageFor("/about");
}
