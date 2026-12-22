import { generateOGImage } from "fumadocs-ui/og";
import { appName } from "@/lib/shared";

export const alt = "keycaps: define each keyboard shortcut once. Use it everywhere.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The preview image for the home page and any page without its own. */
export default function Image() {
  return generateOGImage({
    title: "Define each keyboard shortcut once. Use it everywhere.",
    description: "Typed keyboard shortcuts for React.",
    site: appName,
  });
}
