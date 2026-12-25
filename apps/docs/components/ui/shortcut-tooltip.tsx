"use client";

import { ariaKeyShortcuts } from "@keycaps/core";
import { type ShortcutId, usePlatform, useShortcutDef } from "@keycaps/react";
import { Slot } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { ShortcutKbd } from "@/components/ui/shortcut-kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/**
 * A tooltip with the shortcut's label and keys. Also sets `aria-keyshortcuts` on the
 * trigger and marks it for <ShortcutReveal />.
 */
export function ShortcutTooltip({
  id,
  children,
  label,
  side,
  align,
}: {
  id: ShortcutId;
  /** One element that can hold a ref, such as a button. */
  children: ReactNode;
  /** Defaults to the shortcut's label. */
  label?: ReactNode;
} & Pick<ComponentProps<typeof TooltipContent>, "side" | "align">) {
  const def = useShortcutDef(id);
  // null during server rendering and hydration, so the attribute never mismatches.
  const platform = usePlatform();
  return (
    <Tooltip>
      <TooltipTrigger
        asChild
        data-shortcut={id}
        aria-keyshortcuts={(platform && ariaKeyShortcuts(def.keys, platform)) || undefined}
      >
        {/* The shadcn CLI needs an element here to adapt the trigger to Base UI. */}
        <Slot.Root>{children}</Slot.Root>
      </TooltipTrigger>
      <TooltipContent side={side} align={align}>
        {label ?? def.label}
        <ShortcutKbd id={id} />
      </TooltipContent>
    </Tooltip>
  );
}
