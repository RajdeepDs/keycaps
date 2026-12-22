"use client";

import { ShortcutProvider } from "@keycaps/react";
import { RootProvider } from "fumadocs-ui/provider/next";
import { createContext, type ReactNode, useContext, useMemo, useState } from "react";
import { SiteShortcuts } from "@/components/site-shortcuts";
import { ShortcutKbd } from "@/components/ui/shortcut-kbd";
import { TooltipProvider } from "@/components/ui/tooltip";
import { shortcuts } from "@/lib/shortcuts";

// Fumadocs has its own search and theme keys. keycaps handles both instead, so the
// search button shows the keys from lib/shortcuts.ts and nothing fires twice.
const searchHotKey = [{ display: <ShortcutKbd id="search.open" />, key: () => false }];

const CreateKeysContext = createContext<[string, (keys: string) => void] | null>(null);

/** The keys of "issue.create", which visitors can change in the home page demo. */
export function useCreateKeys() {
  const value = useContext(CreateKeysContext);
  if (!value) throw new Error("useCreateKeys must be used inside <Providers>");
  return value;
}

export function Providers({ children }: { children: ReactNode }) {
  const [keys, setKeys] = useState<string>(shortcuts["issue.create"].keys);
  // One changed definition for the whole site, so the help sheet follows too.
  const current = useMemo(
    () =>
      ({
        ...shortcuts,
        "issue.create": { ...shortcuts["issue.create"], keys },
      }) as typeof shortcuts,
    [keys],
  );
  const createKeys = useMemo<[string, (keys: string) => void]>(() => [keys, setKeys], [keys]);

  return (
    <CreateKeysContext value={createKeys}>
      <ShortcutProvider shortcuts={current}>
        <RootProvider search={{ hotKey: searchHotKey }} theme={{ hotKey: false }}>
          <TooltipProvider delayDuration={300}>
            {children}
            <SiteShortcuts />
          </TooltipProvider>
        </RootProvider>
      </ShortcutProvider>
    </CreateKeysContext>
  );
}
