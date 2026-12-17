// Type tests. Run with `tsc -p test-d`. Every @ts-expect-error must be a real error.
import { defineShortcuts } from "@keycaps/core";
import { type ShortcutId, ShortcutProvider, useShortcut, useShortcutDef } from "@keycaps/react";

const shortcuts = defineShortcuts({
  "issue.create": { keys: "c", label: "Create issue" },
  "palette.open": { keys: ["mod+k", "ctrl+k"], label: "Open command menu" },
});

declare module "@keycaps/react" {
  interface Register {
    shortcuts: typeof shortcuts;
  }
}

const ok: ShortcutId = "issue.create";
// @ts-expect-error: not a registered ID
const typo: ShortcutId = "issue.craete";

export function Component() {
  useShortcut("palette.open", (event) => event.preventDefault());
  // @ts-expect-error: not a registered ID
  useShortcut("palette.opne", () => {});
  useShortcutDef("issue.create");
  return (
    <>
      <ShortcutProvider shortcuts={shortcuts} />
      {/* @ts-expect-error: the provider must get the registered shortcuts */}
      <ShortcutProvider shortcuts={{ other: { keys: "x", label: "x" } }} />
    </>
  );
}

// @ts-expect-error: label is required
defineShortcuts({ a: { keys: "a" } });

export { ok, typo };
