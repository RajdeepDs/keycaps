# keycaps

**Define each keyboard shortcut once. Use it everywhere.**

keycaps is a typed keyboard shortcut system for React apps. You define all shortcuts in one file. The handlers, the key labels, the tooltips, the help sheet and the command palette all read from that one definition.

[Documentation](https://github.com/RajdeepDs/keycaps/tree/main/apps/docs/content/docs) · [Contributing](CONTRIBUTING.md)

---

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

- **Typed IDs.** Autocomplete for every shortcut ID. A typo is a type error.
- **One source of truth.** Change a key in one file. All handlers and all UI change too.
- **Correct platform display.** `⌘K` on Mac, `Ctrl K` on Windows and Linux. No hydration flicker.
- **Scopes.** Modal shortcuts win while the modal is open. Page shortcuts stop.
- **Sequences.** Linear-style shortcuts such as `g i`.
- **Safe in inputs.** Shortcuts do not fire while the user types or composes with an IME, unless you allow it.
- **Keyboard layouts.** Works with AZERTY, QWERTZ, Dvorak, Russian, Hindi, Windows AltGr and Mac Option keys.
- **Conflict detection.** A warning in development when two shortcuts use the same keys in the same scope.
- **Reveal overlay.** Hold a key to show the shortcut of every button on the screen.
- **Accessible.** `aria-keyshortcuts`, spoken labels, a real dialog, and single-key shortcuts can be turned off (WCAG 2.1.4).
- **Small.** The core has zero dependencies and is under 3 KB gzipped.

---

## Install

```bash
npm install @keycaps/core @keycaps/react
```

Add the UI components with the shadcn CLI. They are copied into your project, so you own the code and the styles:

```bash
npx shadcn@latest add https://raw.githubusercontent.com/RajdeepDs/keycaps/main/apps/docs/public/r/shortcut-kbd.json
npx shadcn@latest add https://raw.githubusercontent.com/RajdeepDs/keycaps/main/apps/docs/public/r/shortcut-tooltip.json
npx shadcn@latest add https://raw.githubusercontent.com/RajdeepDs/keycaps/main/apps/docs/public/r/shortcut-help.json
npx shadcn@latest add https://raw.githubusercontent.com/RajdeepDs/keycaps/main/apps/docs/public/r/shortcut-reveal.json
```

The components are built on the Radix version of shadcn/ui.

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
import { shortcuts } from "@/lib/shortcuts";

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <PlatformScript /> {/* Sets data-platform on <html> before paint. Prevents flicker. */}
      </head>
      <body>
        <ShortcutProvider shortcuts={shortcuts}>{children}</ShortcutProvider>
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
| `<ShortcutProvider shortcuts sequenceTimeout? singleKeyShortcuts?>` | Listens for keys and provides the registry |
| `useShortcut(id, handler, { enabled? })` | Attaches a handler. Always uses the latest state. The last mounted handler wins. |
| `useScope(name, { exclusive?, enabled? })` | Activates a scope while mounted |
| `useShortcuts()` | All shortcuts, for a command palette or settings page |
| `useShortcutDef(id)` | One shortcut's definition |
| `usePlatform()` | `"mac"`, `"other"`, or `null` during server rendering |
| `<PlatformScript nonce? />` | Sets `data-platform` on `<html>` before the first paint |

### Core

`createKeycaps`, `formatKeys`, `describeKeys`, `ariaKeyShortcuts`, `eventKey`, `bindingFromEvent` and `detectPlatform` work without React. See the [core docs](https://github.com/RajdeepDs/keycaps/blob/main/apps/docs/content/docs/core.mdx).

### Components

| Component | Props | Description |
|---|---|---|
| `<ShortcutKbd>` | `id` | Shows the keys of a shortcut for the current platform |
| `<ShortcutTooltip>` | `id`, `children`, `label?` | A tooltip with the label and the keys. Sets `aria-keyshortcuts` and marks the element for the reveal overlay. |
| `<ShortcutHelp>` | `id`, `open?`, `onOpenChange?` | A searchable dialog with all visible shortcuts, grouped |
| `<ShortcutReveal>` | `holdKey?` (default `"alt"`), `delay?` (default `300`) | Hold the key to show badges on all marked elements |

To mark any element for the reveal overlay without a tooltip, add `data-shortcut="issue.create"`.

---

## Behaviour

The full rules are in the [behaviour docs](https://github.com/RajdeepDs/keycaps/blob/main/apps/docs/content/docs/behaviour.mdx). In short:

- **Scopes.** `global` is always active. The most recent scope wins. An `exclusive` scope blocks everything below it, including `global`, except shortcuts with `scope: "*"`.
- **Sequences.** 1000 ms between keys. A single key cannot also start a sequence in the same scope.
- **Inputs and IME.** Shortcuts do not fire in text inputs, `textarea`, `select` or `contenteditable`, unless `allowInInput: true`. IME composition is always ignored.
- **Keyboard layouts.** `event.key` first. For non-Latin layouts and Mac Option characters, the letter from `event.code`. AltGr characters count as plain characters.
- **No handler, no effect.** A shortcut with no mounted handler does not call `preventDefault()`.
- **Conflicts.** In development, warnings for shared keys, sequence clashes, `shift` with symbols, and browser-reserved keys such as `mod+w`.

## Browser support

The latest two versions of Chrome, Edge, Firefox and Safari.

## Roadmap

- **v0.1:** core, React bindings, `ShortcutKbd`, `ShortcutTooltip`, `ShortcutHelp`, `ShortcutReveal`
- **v0.2:** user remapping, a "record shortcut" input, saved user preferences
- **v0.3:** adapters for command palettes such as cmdk
- **Later:** bindings for Vue, Svelte and Solid

## Contributing

Issues and pull requests are welcome. Before you add a large feature, open an issue to discuss it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
