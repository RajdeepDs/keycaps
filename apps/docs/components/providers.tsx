"use client";

import { ShortcutProvider } from "@keycaps/react";
import { RootProvider } from "fumadocs-ui/provider/next";
import type { ReactNode } from "react";
import { SiteShortcuts } from "@/components/site-shortcuts";
import { ShortcutKbd } from "@/components/ui/shortcut-kbd";
import { TooltipProvider } from "@/components/ui/tooltip";
import { shortcuts } from "@/lib/shortcuts";

// Fumadocs has its own search and theme keys. keycaps handles both instead, so the
// search button shows the keys from lib/shortcuts.ts and nothing fires twice.
const searchHotKey = [{ display: <ShortcutKbd id="search.open" />, key: () => false }];

export function Providers({ children }: { children: ReactNode }) {
  return (
    // Longer than the default, so there is time to read <ShortcutNext />.
    <ShortcutProvider shortcuts={shortcuts} sequenceTimeout={2500}>
      <RootProvider search={{ hotKey: searchHotKey }} theme={{ hotKey: false }}>
        <TooltipProvider delayDuration={300}>
          {children}
          <SiteShortcuts />
        </TooltipProvider>
      </RootProvider>
    </ShortcutProvider>
  );
}
