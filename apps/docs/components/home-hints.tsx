"use client";

import { ShortcutKbd } from "@/components/ui/shortcut-kbd";

export function HomeHints() {
  return (
    <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-muted-foreground text-sm">
      <span className="inline-flex items-center gap-1.5">
        <ShortcutKbd id="help.open" /> all shortcuts
      </span>
      <span className="inline-flex items-center gap-1.5">
        <ShortcutKbd id="search.open" /> search
      </span>
      <span className="inline-flex items-center gap-1.5">
        <ShortcutKbd id="nav.docs" /> docs
      </span>
    </p>
  );
}
