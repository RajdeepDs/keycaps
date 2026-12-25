import { generateOGImage } from "fumadocs-ui/og";
import { appName } from "@/lib/shared";

export const alt = "Keycaps: keyboard shortcuts for React, with the UI included.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The preview image for the home page and any page without its own. */
export default function Image() {
  return generateOGImage({
    title: "Keyboard shortcuts with the UI included.",
    description: "Command menu, help sheet, tooltips and settings for React. Under 6 KB.",
    site: appName,
  });
}
