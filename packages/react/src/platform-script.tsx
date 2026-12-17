import { PLATFORM_SCRIPT } from "@keycaps/core";

/**
 * Put in `<head>`. Sets `data-platform="mac" | "other"` on `<html>` before the first paint,
 * so server-rendered keys show `⌘` or `Ctrl` without a flicker.
 *
 * This file has no "use client" directive on purpose: it renders as a server component
 * and its script is never rendered again on the client.
 */
export function PlatformScript({ nonce }: { nonce?: string }) {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: a constant script string, no user input
  return <script nonce={nonce} dangerouslySetInnerHTML={{ __html: PLATFORM_SCRIPT }} />;
}
