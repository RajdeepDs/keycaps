"use client";

import {
  type ShortcutAction,
  type ShortcutId,
  useScope,
  useShortcut,
  useShortcutActions,
} from "@keycaps/react";
import { useEffect, useRef, useState } from "react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ShortcutKbd } from "@/components/ui/shortcut-kbd";

/** Scope that is active while the command menu is open. Page shortcuts stop. */
export const COMMAND_SCOPE = "keycaps.command";

/**
 * A command menu with every shortcut that can run now. Opens with the shortcut `id`,
 * or control it with `open` and `onOpenChange`.
 */
export function ShortcutCommand({
  id,
  open,
  onOpenChange,
  title = "Command menu",
  placeholder = "Search commands",
}: {
  id: ShortcutId;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: string;
  placeholder?: string;
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isOpen = open ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;
  const chosen = useRef<ShortcutAction | null>(null);
  useShortcut(id, () => setOpen(true));

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogContent
        // No motion: the menu is opened and closed from the keyboard, many times a day.
        className="top-1/4 translate-y-0 gap-0 overflow-hidden p-0 data-closed:animate-none data-open:animate-none sm:max-w-lg"
        showCloseButton={false}
      >
        <AfterClose
          run={() => {
            chosen.current?.run();
            chosen.current = null;
          }}
        />
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <DialogDescription className="sr-only">Search for a command to run.</DialogDescription>
        {isOpen && (
          <CommandBody
            id={id}
            placeholder={placeholder}
            onChoose={(action) => {
              chosen.current = action;
              setOpen(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Calls `run` when the dialog is gone and has put the focus back, so an action can move the focus.
 * Works the same on Radix and Base UI, which have different props for this.
 */
function AfterClose({ run }: { run: () => void }) {
  const latest = useRef(run);
  useEffect(() => {
    latest.current = run;
  });
  useEffect(
    () => () => {
      setTimeout(() => latest.current());
    },
    [],
  );
  return null;
}

function CommandBody({
  id,
  placeholder,
  onChoose,
}: {
  id: ShortcutId;
  placeholder: string;
  onChoose: (action: ShortcutAction) => void;
}) {
  // What the page could do when the menu opened. The exclusive scope below turns it all off.
  const current = useShortcutActions();
  const [actions] = useState(current);
  useScope(COMMAND_SCOPE, { exclusive: true });

  const groups = new Map<string, ShortcutAction[]>();
  for (const action of actions) {
    if (action.hidden || action.id === id) continue;
    const group = action.group ?? "Other";
    groups.set(group, [...(groups.get(group) ?? []), action]);
  }

  return (
    <Command>
      <CommandInput placeholder={placeholder} aria-label={placeholder} />
      <CommandList>
        <CommandEmpty>No commands found.</CommandEmpty>
        {[...groups].map(([group, items]) => (
          <CommandGroup key={group} heading={group}>
            {items.map((action) => (
              <CommandItem
                key={action.id}
                value={`${action.label} ${action.id}`}
                keywords={[group, action.description ?? ""]}
                onSelect={() => onChoose(action)}
              >
                {action.label}
                <CommandShortcut className="tracking-normal">
                  <ShortcutKbd id={action.id} />
                </CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
    </Command>
  );
}
