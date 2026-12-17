"use client";

import { useShortcut } from "@keycaps/react";
import { useSearchContext } from "fumadocs-ui/contexts/search";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { ShortcutHelp } from "@/components/ui/shortcut-help";
import { ShortcutReveal } from "@/components/ui/shortcut-reveal";

/** Handlers for the site-wide shortcuts in lib/shortcuts.ts. */
export function SiteShortcuts() {
  const router = useRouter();
  const search = useSearchContext();
  const { resolvedTheme, setTheme } = useTheme();

  useShortcut("search.open", () => search.setOpenSearch(!search.open));
  useShortcut("theme.toggle", () => setTheme(resolvedTheme === "dark" ? "light" : "dark"));
  useShortcut("nav.home", () => router.push("/"));
  useShortcut("nav.docs", () => router.push("/docs"));
  useShortcut("nav.inspector", () => router.push("/inspector"));

  return (
    <>
      <ShortcutHelp id="help.open" />
      <ShortcutReveal />
    </>
  );
}
