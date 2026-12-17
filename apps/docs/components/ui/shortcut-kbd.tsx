"use client";

import { describeKeys, formatKeys, type Platform } from "@keycaps/core";
import { type ShortcutId, useShortcutDef } from "@keycaps/react";
import { Fragment } from "react";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";

// Both platforms render. CSS keyed on <html data-platform> shows one, so server-rendered
// HTML is right before hydration and nothing flickers. Without data-platform, "other" shows.
const visibleOn: Record<Platform, string> = {
  mac: "[html:not([data-platform=mac])_&]:hidden",
  other: "[html[data-platform=mac]_&]:hidden",
};

function Keys({
  keys,
  platform,
  className,
}: {
  keys: string | readonly string[];
  platform: Platform;
  className?: string;
}) {
  return (
    <span
      data-slot="shortcut-kbd"
      className={cn("inline-flex items-center gap-1", visibleOn[platform], className)}
    >
      <span className="sr-only">{describeKeys(keys, platform)}</span>
      <span aria-hidden className="inline-flex items-center gap-1">
        {formatKeys(keys, platform).map((step, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: steps never reorder
          <Fragment key={i}>
            {i > 0 && <span className="text-muted-foreground text-xs">then</span>}
            <KbdGroup>
              {step.map((token) => (
                <Kbd key={token}>{token}</Kbd>
              ))}
            </KbdGroup>
          </Fragment>
        ))}
      </span>
    </span>
  );
}

/** The keys of a shortcut: `⌘ K` on Mac, `Ctrl K` on Windows and Linux. */
export function ShortcutKbd({ id, className }: { id: ShortcutId; className?: string }) {
  const { keys } = useShortcutDef(id);
  return (
    <>
      <Keys keys={keys} platform="mac" className={className} />
      <Keys keys={keys} platform="other" className={className} />
    </>
  );
}
