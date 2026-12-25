"use client";

import { usePendingShortcuts, useShortcuts } from "@keycaps/react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ShortcutKeys } from "@/components/ui/shortcut-keys";

/**
 * Pause after the first key of a sequence to see which keys can come next.
 * Set `sequenceTimeout` on the provider to 2000 or more, so there is time to read.
 *
 * The panel is a visual aid only. Screen reader users get the same information
 * from the help sheet.
 */
export function ShortcutNext({ delay = 300 }: { delay?: number }) {
  const pending = usePendingShortcuts();
  const shortcuts = new Map(useShortcuts().map((s) => [s.id, s]));
  const active = pending.length > 0;
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setShown(true), delay);
    return () => {
      clearTimeout(timer);
      setShown(false);
    };
  }, [active, delay]);

  if (!shown || !active) return null;
  return createPortal(
    <div
      aria-hidden
      data-slot="shortcut-next"
      className="fade-in-0 pointer-events-none fixed inset-x-4 bottom-4 z-[100] mx-auto flex w-fit max-w-2xl animate-in flex-wrap gap-x-6 gap-y-2 rounded-lg border bg-popover px-4 py-3 text-popover-foreground text-sm shadow-md duration-150 motion-reduce:animate-none"
    >
      {pending.map(({ id, keys }) => (
        <span key={`${id} ${keys}`} className="inline-flex items-center gap-2">
          <ShortcutKeys keys={keys} />
          {shortcuts.get(id)?.label}
        </span>
      ))}
    </div>,
    document.body,
  );
}
