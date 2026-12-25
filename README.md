# keycaps

**Keyboard shortcuts for React, with the UI included.**

A command menu, a help sheet, tooltips, key labels, and a screen where users change their keys. You add the components with the shadcn CLI and own their code. The library behind them is under 6 KB gzipped.

[Documentation](https://keycaps-seven.vercel.app/docs) · [Compared with TanStack Hotkeys](https://keycaps-seven.vercel.app/docs/vs-tanstack-hotkeys) · [Contributing](CONTRIBUTING.md)

---

## What you get

```tsx
<ShortcutCommand id="palette.open" />   // A command menu with every shortcut that can run now
<ShortcutSettings />                    // Users change, remove and reset their own keys
<ShortcutHelp id="help.open" />         // A searchable help sheet, grouped
<ShortcutTooltip id="issue.create">…    // Label and keys on hover or focus
<ShortcutNext />                        // Pause after "g" to see which keys can come next
<ShortcutReveal />                      // Hold Option / Alt to label every button
<ShortcutKbd id="palette.open" />       // ⌘ K  or  Ctrl K
```

All of them read the same definitions, so a changed key changes everywhere.

## The problem

In apps with many shortcuts, each shortcut is written by hand in many places:

```tsx
// 1. The handler
useHotkeys("c", () => openCreateIssue());

// 2. The tooltip
<Tooltip content={<>Create issue <kbd>C</kbd></>}>…</Tooltip>

// 3. The menu item
<MenuItem>Create issue <kbd>C</kbd></MenuItem>

// 4. The help sheet
const help = [{ label: "Create issue", keys: ["C"] } /* …80 more */];
```

Because of this:

- A changed key does not change the tooltip, the menu or the help sheet.
- Two actions can use the same key, and nobody sees the conflict.
- Each place must show `⌘` on Mac and `Ctrl` on Windows again.
- The help sheet is always out of date.

## The solution

```tsx
// shortcuts.ts — the only place where keys are written
export const shortcuts = defineShortcuts({
  "help.open":    { keys: "?",     label: "Keyboard shortcuts", group: "General" },
  "palette.open": { keys: "mod+k", label: "Open command menu",  group: "General", allowInInput: true },
  "issue.create": { keys: "c",     label: "Create issue",       group: "Issues" },
  "issue.assign": { keys: "i",     label: "Assign to me",       group: "Issues", scope: "issue" },
  "nav.inbox":    { keys: "g i",   label: "Go to inbox",        group: "Navigation" },
});
```

```tsx
// Anywhere in your app
useShortcut("issue.create", () => openCreateIssue());

<ShortcutTooltip id="issue.create">
  <Button>New issue</Button>
</ShortcutTooltip>

<MenuItem>Create issue <ShortcutKbd id="issue.create" /></MenuItem>

<ShortcutHelp id="help.open" />   // The full help sheet. Grouped. Always correct.
```

## Features

- **Finished UI.** Seven components, copied into your project with the shadcn CLI. Or build your own on the hooks.
- **Small.** Core and React bindings are under 6 KB gzipped together, with no other dependencies. CI enforces it.
- **One source of truth.** Change a key in one file. All handlers and all UI change too.
- **Remapping.** Users record their own keys. Conflicts are caught, and the keys are saved.
- **Typed IDs.** Autocomplete for every shortcut ID. A typo is a type error.
- **Correct platform display.** `⌘K` on Mac, `Ctrl K` on Windows and Linux. No hydration flicker, also on static pages.
- **Scopes and sequences.** Modal shortcuts win while the modal is open. Linear-style shortcuts such as `g i`.
- **Safe in inputs.** Shortcuts do not fire while the user types or composes with an IME, unless you allow it.
- **Keyboard layouts.** Handles AZERTY, QWERTZ, Dvorak, Russian, Hindi, Windows AltGr and Mac Option keys.
- **Conflict detection.** A warning in development, and `findConflicts` for your tests.
- **Accessible.** `aria-keyshortcuts`, spoken labels, a real dialog, and single-key shortcuts can be turned off (WCAG 2.1.4).

---

## Install

```bash
npm install @keycaps/core @keycaps/react
```

Add the UI components with the shadcn CLI. They are copied into your project, so you own the code and the styles:

```bash
npx shadcn@latest add https://keycaps-seven.vercel.app/r/shortcut-kbd.json
npx shadcn@latest add https://keycaps-seven.vercel.app/r/shortcut-tooltip.json
npx shadcn@latest add https://keycaps-seven.vercel.app/r/shortcut-help.json
npx shadcn@latest add https://keycaps-seven.vercel.app/r/shortcut-reveal.json
npx shadcn@latest add https://keycaps-seven.vercel.app/r/shortcut-command.json
npx shadcn@latest add https://keycaps-seven.vercel.app/r/shortcut-settings.json
npx shadcn@latest add https://keycaps-seven.vercel.app/r/shortcut-next.json
```

They work with both the Radix and the Base UI version of shadcn/ui.

## Quick start

### 1. Define your shortcuts

```ts
// lib/shortcuts.ts
import { defineShortcuts } from "@keycaps/core";

export const shortcuts = defineShortcuts({
  "help.open":    { keys: "?",     label: "Keyboard shortcuts", group: "General" },
  "palette.open": { keys: "mod+k", label: "Open command menu",  group: "General", allowInInput: true },
  "issue.create": { keys: "c",     label: "Create issue",       group: "Issues" },
});
```

### 2. Register the type once

After this, all hooks and components know your shortcut IDs.

```ts
// keycaps.d.ts
import type { shortcuts } from "./lib/shortcuts";

declare module "@keycaps/react" {
  interface Register {
    shortcuts: typeof shortcuts;
  }
}
```

### 3. Add the provider

```tsx
import { PlatformScript, ShortcutProvider } from "@keycaps/react";
import { TooltipProvider } from "@/components/ui/tooltip"; // From shadcn/ui. ShortcutTooltip needs it.
import { shortcuts } from "@/lib/shortcuts";

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <PlatformScript /> {/* Sets data-platform on <html> before paint. Prevents flicker. */}
      </head>
      <body>
        <ShortcutProvider shortcuts={shortcuts}>
          <TooltipProvider>{children}</TooltipProvider>
        </ShortcutProvider>
      </body>
    </html>
  );
}
```

Apps without server rendering (Vite) do not need `<PlatformScript />`.

### 4. Attach handlers

```tsx
import { useShortcut } from "@keycaps/react";

function IssueList() {
  useShortcut("issue.create", () => openCreateIssue());
  return …;
}
```

### 5. Show the shortcuts

```tsx
<ShortcutKbd id="palette.open" />                   // ⌘ K  or  Ctrl K
<ShortcutTooltip id="issue.create">…</ShortcutTooltip>
<ShortcutHelp id="help.open" />                     // Opens with the "help.open" keys
<ShortcutReveal />                                  // Hold Option / Alt to show all shortcuts
```

---

## API

### `defineShortcuts(definitions)`

```ts
type ShortcutDef = {
  keys: string | string[];   // One key combination, or alternatives
  label: string;             // Shown in tooltips, menus and the help sheet
  description?: string;      // Longer text for the help sheet
  group?: string;            // Group name in the help sheet
  scope?: string;            // Default: "global". "*" stays active under exclusive scopes
  allowInInput?: boolean;    // Default: false
  preventDefault?: boolean;  // Default: true
  repeat?: boolean;          // Fire again while the key is held. Default: false
  hidden?: boolean;          // Hide from the help sheet. Default: false
};
```

### Key syntax

| Syntax | Meaning |
|---|---|
| `mod+k` | `⌘ K` on Mac, `Ctrl K` on Windows and Linux |
| `shift+mod+p` | Modifiers join with `+`. Order is not important. |
| `alt+n` | `⌥ N` on Mac, `Alt N` on Windows and Linux |
| `g i` | A sequence. Press `g`, then `i`. |
| `?` | A shifted symbol. Write the symbol, not `shift+/`. |
| `escape`, `enter`, `arrowup`, `space` | Named keys |
| `["mod+enter", "ctrl+enter"]` | Alternatives. Any one of them triggers the shortcut. |

### React

| API | Description |
|---|---|
| `<ShortcutProvider shortcuts sequenceTimeout? singleKeyShortcuts? storageKey? customKeys? onCustomKeysChange?>` | Listens for keys, provides the registry and saves the user's keys |
| `useShortcut(id, handler, { enabled? })` | Attaches a handler. Always uses the latest state. The last mounted handler wins. |
| `useScope(name, { exclusive?, enabled? })` | Activates a scope while mounted |
| `useShortcuts()` | All shortcuts, for a help sheet or settings page |
| `useShortcutActions()` | The shortcuts that can run now, each with `run()` |
| `useCustomKeys()` | Reads, changes and resets the user's keys, and finds conflicts |
| `useShortcutRecorder(onRecord)` | Records the keys the user presses |
| `usePendingShortcuts()` | What the sequence in progress can still become |
| `useShortcutDef(id)` | One shortcut's definition |
| `usePlatform()` | `"mac"`, `"other"`, or `null` during server rendering |
| `<PlatformScript nonce? />` | Sets `data-platform` on `<html>` before the first paint |

### Core

`createKeycaps`, `formatKeys`, `describeKeys`, `ariaKeyShortcuts`, `eventKey`, `bindingFromEvent`, `applyCustomKeys`, `conflictsWith`, `findConflicts` and `detectPlatform` work without React. See the [core docs](https://keycaps-seven.vercel.app/docs/core).

### Components

| Component | Props | Description |
|---|---|---|
| `<ShortcutKbd>` | `id` | Shows the keys of a shortcut for the current platform |
| `<ShortcutTooltip>` | `id`, `children`, `label?` | A tooltip with the label and the keys. Sets `aria-keyshortcuts` and marks the element for the reveal overlay. |
| `<ShortcutHelp>` | `id`, `open?`, `onOpenChange?` | A searchable dialog with all visible shortcuts, grouped |
| `<ShortcutReveal>` | `holdKey?` (default `"alt"`), `delay?` (default `300`) | Hold the key to show badges on all marked elements |
| `<ShortcutCommand>` | `id`, `open?`, `onOpenChange?` | A command menu with every shortcut that can run now |
| `<ShortcutSettings>` | `className?` | A list where users change, remove and reset keys |
| `<ShortcutNext>` | `delay?` (default `300`) | Shows which keys can come next in a sequence |

To mark any element for the reveal overlay without a tooltip, add `data-shortcut="issue.create"`.

---

## Behaviour

The full rules are in the [behaviour docs](https://keycaps-seven.vercel.app/docs/behaviour). In short:

- **Scopes.** `global` is always active. The most recent scope wins. An `exclusive` scope blocks everything below it, including `global`, except shortcuts with `scope: "*"`.
- **Sequences.** 1000 ms between keys. A single key cannot also start a sequence in the same scope.
- **Inputs and IME.** Shortcuts do not fire in text inputs, `textarea`, `select` or `contenteditable`, unless `allowInInput: true`. A focused button or link keeps Enter and Space. IME composition is always ignored.
- **Keyboard layouts.** `event.key` first. For non-Latin layouts and Mac Option characters, the letter from `event.code`. AltGr characters count as plain characters.
- **No handler, no effect.** A shortcut with no mounted handler does not call `preventDefault()`.
- **Conflicts.** In development, warnings for shared keys, sequence clashes, `shift` with symbols, unknown key names, and browser-reserved keys such as `mod+w`.

## Browser support

The latest two versions of Chrome, Edge, Firefox and Safari.

## Roadmap

- **v0.1:** core, React bindings, `ShortcutKbd`, `ShortcutTooltip`, `ShortcutHelp`, `ShortcutReveal`
- **v0.2:** `ShortcutSettings` with saved user keys, `ShortcutCommand`, `ShortcutNext`

## Contributing

Issues and pull requests are welcome. Before you add a large feature, open an issue to discuss it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
