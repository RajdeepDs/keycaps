"use client";

import {
  type ShortcutId,
  type ShortcutInfo,
  useScope,
  useShortcut,
  useShortcuts,
} from "@keycaps/react";
import { useDeferredValue, useId, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ShortcutKbd } from "@/components/ui/shortcut-kbd";

/** Scope that is active while the help sheet is open. Page shortcuts stop. */
export const HELP_SCOPE = "keycaps.help";

/**
 * A dialog with every visible shortcut, grouped. Opens with the shortcut `id`,
 * or control it with `open` and `onOpenChange`.
 */
export function ShortcutHelp({
  id,
  open,
  onOpenChange,
  title = "Keyboard shortcuts",
}: {
  id: ShortcutId;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: string;
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isOpen = open ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;
  useShortcut(id, () => setOpen(true));

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogContent className="gap-0 p-0 sm:max-w-2xl">
        <DialogHeader className="border-b p-4 pr-12">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">
            Every keyboard shortcut in this app, grouped.
          </DialogDescription>
        </DialogHeader>
        {isOpen && <HelpBody id={id} />}
      </DialogContent>
    </Dialog>
  );
}

function HelpBody({ id }: { id: ShortcutId }) {
  useScope(HELP_SCOPE, { exclusive: true });
  const shortcuts = useShortcuts();
  const baseId = useId();
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query.trim().toLowerCase());

  const groups = new Map<string, ShortcutInfo[]>();
  for (const s of shortcuts) {
    if (s.hidden || s.keys.length === 0) continue;
    const text = `${s.label} ${s.description ?? ""} ${s.group ?? ""}`.toLowerCase();
    if (deferred && !text.includes(deferred)) continue;
    const group = s.group ?? "Other";
    groups.set(group, [...(groups.get(group) ?? []), s]);
  }

  return (
    <>
      <div className="border-b p-3">
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search shortcuts"
          aria-label="Search shortcuts"
        />
      </div>
      <div className="max-h-[min(60vh,32rem)] overflow-y-auto overscroll-contain p-4">
        {groups.size === 0 ? (
          <p className="py-8 text-center text-muted-foreground text-sm">
            No shortcuts match “{query}”.
          </p>
        ) : (
          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {[...groups].map(([group, items], i) => (
              <section key={group} aria-labelledby={`${baseId}-${i}`}>
                <h3
                  id={`${baseId}-${i}`}
                  className="mb-2 font-medium text-muted-foreground text-xs uppercase tracking-wide"
                >
                  {group}
                </h3>
                <dl className="divide-y">
                  {items.map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-4 py-2">
                      <dt className="min-w-0 text-sm">
                        {s.label}
                        {s.description && (
                          <span className="block text-muted-foreground text-xs">
                            {s.description}
                          </span>
                        )}
                      </dt>
                      <dd className="shrink-0">
                        <ShortcutKbd id={s.id} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>
        )}
      </div>
      {shortcuts.some((s) => s.id === id && s.keys.length > 0) && (
        <p className="flex items-center gap-1.5 border-t p-3 text-muted-foreground text-xs">
          Press <ShortcutKbd id={id} /> to open this list anytime.
        </p>
      )}
    </>
  );
}
