"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { ShortcutTooltip } from "@/components/ui/shortcut-tooltip";

export function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <ShortcutTooltip id="theme.toggle" side="bottom">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Switch light and dark"
        className="text-muted-foreground"
        onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      >
        <Sun aria-hidden className="dark:hidden" />
        <Moon aria-hidden className="not-dark:hidden" />
      </Button>
    </ShortcutTooltip>
  );
}
