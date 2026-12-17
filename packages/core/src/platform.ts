import type { Platform } from "./types.js";

const MAC = /mac|iphone|ipad|ipod/i;

export function detectPlatform(): Platform {
  if (typeof navigator === "undefined") return "other";
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  return MAC.test(nav.userAgentData?.platform || nav.platform || nav.userAgent) ? "mac" : "other";
}

/**
 * Inline script that sets `data-platform="mac" | "other"` on `<html>` before the first paint.
 * Kept in ES5 syntax so it runs before any polyfill or bundle.
 */
export const PLATFORM_SCRIPT = `(function(){var n=navigator,p=(n.userAgentData&&n.userAgentData.platform)||n.platform||n.userAgent;document.documentElement.setAttribute("data-platform",${MAC}.test(p)?"mac":"other")})()`;
