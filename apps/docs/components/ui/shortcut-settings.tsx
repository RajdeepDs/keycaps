"use client";

import {
  type ShortcutId,
  type ShortcutInfo,
  useCustomKeys,
  useShortcutRecorder,
  useShortcuts,
} from "@keycaps/react";
import { RotateCcw } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ShortcutKeys } from "@/components/ui/shortcut-keys";
import { cn } from "@/lib/utils";

/**
 * A list where users change the keys of every visible shortcut. Put it on your settings page.
 * Set `storageKey` or `customKeys` on the provider to save what they choose.
 */
export function ShortcutSettings({ className }: { className?: string }) {
  const baseId = useId();
  const { customKeys, resetKeys } = useCustomKeys();
  const shortcuts = useShortcuts();
  const groups = new Map<string, ShortcutInfo[]>();
  for (const s of shortcuts) {
    if (s.hidden) continue;
    const group = s.group ?? "Other";
    groups.set(group, [...(groups.get(group) ?? []), s]);
  }

  return (
    <div data-slot="shortcut-settings" className={cn("w-full space-y-6 text-sm", className)}>
      <div className="flex items-center justify-between gap-4">
        <p className="text-muted-foreground">
          Choose a shortcut, then press the new keys. Backspace removes them, Escape cancels.
        </p>
        <Button
          variant="outline"
          size="sm"
          aria-disabled={Object.keys(customKeys).length === 0}
          className="aria-disabled:opacity-50"
          onClick={() => resetKeys()}
        >
          Reset all
        </Button>
      </div>
      {[...groups].map(([group, items], i) => (
        <section key={group} aria-labelledby={`${baseId}-${i}`}>
          <h3 id={`${baseId}-${i}`} className="mb-1 font-medium text-muted-foreground text-xs">
            {group}
          </h3>
          <ul className="divide-y">
            {items.map((s) => (
              <Row key={s.id} shortcut={s} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Row({ shortcut }: { shortcut: ShortcutInfo }) {
  const { id, label, description, keys } = shortcut;
  const { customKeys, defaultKeys, setKeys, findConflicts } = useCustomKeys();
  const labels = new Map(useShortcuts().map((s) => [s.id, s.label]));
  const button = useRef<HTMLButtonElement>(null);
  const [clash, setClash] = useState<{
    keys: string | readonly string[];
    ids: ShortcutId[];
  } | null>(null);

  const assign = (next: string | readonly string[] | null, ids: ShortcutId[] = []) => {
    if (next !== null && ids.length > 0) return setClash({ keys: next, ids });
    setClash(null);
    setKeys(id, next);
  };
  const recorder = useShortcutRecorder((next) => assign(next, next ? findConflicts(id, next) : []));

  const reset = () => {
    button.current?.focus(); // The reset button is about to go away.
    const original = defaultKeys(id);
    // Defaults may share keys on purpose. Only keys the user gave to something else clash.
    assign(
      original,
      findConflicts(id, original).filter((other) => other in customKeys),
    );
  };

  const replace = () => {
    if (!clash) return;
    button.current?.focus();
    for (const other of clash.ids) setKeys(other, null);
    assign(clash.keys);
  };

  return (
    <li className="py-2">
      <div className="flex items-center justify-between gap-4">
        <span className="min-w-0">
          {label}
          {description && (
            <span className="block text-muted-foreground text-xs">{description}</span>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {id in customKeys && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Reset keys for ${label}`}
              onClick={reset}
            >
              <RotateCcw />
            </Button>
          )}
          <Button
            ref={button}
            variant="outline"
            size="sm"
            className={cn("min-w-24", recorder.recording && "border-ring ring-3 ring-ring/50")}
            onBlur={recorder.cancel}
            onClick={(e) => {
              e.currentTarget.focus(); // Safari does not focus a clicked button.
              setClash(null);
              if (recorder.recording) recorder.cancel();
              else recorder.start();
            }}
          >
            <span className="sr-only">Change keys for {label}: </span>
            {recorder.recording && !recorder.keys ? (
              "Press keys…"
            ) : (
              <>
                <ShortcutKeys keys={recorder.recording ? recorder.keys : (keys[0] ?? "")} />
                {!recorder.recording && keys.length === 0 && (
                  <span className="text-muted-foreground">None</span>
                )}
              </>
            )}
          </Button>
        </span>
      </div>
      <span role="status" className="sr-only">
        {recorder.recording && "Press the new keys. Backspace removes them, Escape cancels."}
      </span>
      <div role="alert">
        {clash && (
          <p className="mt-2 flex flex-wrap items-center justify-end gap-2 text-destructive text-xs">
            <ShortcutKeys keys={clash.keys} />
            already used by {clash.ids.map((other) => labels.get(other)).join(", ")}
            <Button variant="outline" size="xs" onClick={replace}>
              Use here instead
            </Button>
          </p>
        )}
      </div>
    </li>
  );
}
