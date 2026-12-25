---
"@keycaps/core": minor
"@keycaps/react": minor
---

Let users change keys, run shortcuts from a command menu, and see the next keys of a sequence.

- `ShortcutProvider` takes `storageKey`, or `customKeys` and `onCustomKeysChange`. New hooks: `useCustomKeys`, `useShortcutRecorder`, `useShortcutActions` and `usePendingShortcuts`.
- Core adds `applyCustomKeys`, `conflictsWith` and `findConflicts`, and `trigger`, `setShortcuts`, `available`, `pending` and `subscribe` on the engine.
- New components: `ShortcutSettings`, `ShortcutCommand` and `ShortcutNext`.

Fixes:

- Enter and Space activate a focused button, link or input instead of firing a shortcut. Arrow keys work in a focused radio button or range input.
- `singleKeyShortcuts={false}` also turns off `space`.
- `mod+1` works on French keyboards, and punctuation such as `mod+[` works on Russian and other non-Latin keyboards.
- A key name that does not exist, such as `mod+entr`, gives a warning in development.
