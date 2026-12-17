"use client";

import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ShortcutTooltip } from "@/components/ui/shortcut-tooltip";

export function Preview({ children }: { children: ReactNode }) {
  return (
    <div
      data-preview
      className="not-prose my-6 flex min-h-28 flex-wrap items-center justify-center gap-4 rounded-xl border bg-card p-6"
    >
      {children}
    </div>
  );
}

export function TooltipExample() {
  return (
    <ShortcutTooltip id="search.open">
      <Button variant="outline">
        <Search aria-hidden />
        Search
      </Button>
    </ShortcutTooltip>
  );
}
