"use client";

import { type ShortcutId, useShortcutDef } from "@keycaps/react";
import { ShortcutKeys } from "@/components/ui/shortcut-keys";

/** The keys of a shortcut. Renders nothing if the user removed them. */
export function ShortcutKbd({ id, className }: { id: ShortcutId; className?: string }) {
  return <ShortcutKeys keys={useShortcutDef(id).keys} className={className} />;
}
