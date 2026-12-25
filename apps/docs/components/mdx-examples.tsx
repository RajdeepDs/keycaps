"use client";

import { Search } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { ShortcutCommand } from "@/components/ui/shortcut-command";
import { ShortcutHelp } from "@/components/ui/shortcut-help";
import { ShortcutSettings } from "@/components/ui/shortcut-settings";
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

export function HelpExample() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ShortcutTooltip id="help.open">
        <Button variant="outline" onClick={() => setOpen(true)}>
          Show all shortcuts
        </Button>
      </ShortcutTooltip>
      <ShortcutHelp id="help.open" open={open} onOpenChange={setOpen} />
    </>
  );
}

export function CommandExample() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ShortcutTooltip id="command.open">
        <Button variant="outline" onClick={() => setOpen(true)}>
          Command menu
        </Button>
      </ShortcutTooltip>
      <ShortcutCommand id="command.open" open={open} onOpenChange={setOpen} />
    </>
  );
}

export function SettingsExample() {
  return <ShortcutSettings />;
}

/** The key <ShortcutReveal /> listens for: Alt, which Mac keyboards label Option. */
export function HoldKey() {
  return (
    <Kbd>
      <span className="[html[data-platform=mac]_&]:hidden">Alt</span>
      <span className="[html:not([data-platform=mac])_&]:hidden">⌥ Option</span>
    </Kbd>
  );
}
