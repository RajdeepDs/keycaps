# @keycaps/react

## 0.2.0

### Minor Changes

- [#4](https://github.com/RajdeepDs/keycaps/pull/4) [`a22feb7`](https://github.com/RajdeepDs/keycaps/commit/a22feb77f2805dedc5cbb30fee2ef9903095496c) Thanks [@RajdeepDs](https://github.com/RajdeepDs)! - Let users change keys, run shortcuts from a command menu, and see the next keys of a sequence.
  
  - `ShortcutProvider` takes `storageKey`, or `customKeys` and `onCustomKeysChange`. New hooks: `useCustomKeys`, `useShortcutRecorder`, `useShortcutActions` and `usePendingShortcuts`.
  - Core adds `applyCustomKeys`, `conflictsWith` and `findConflicts`, and `trigger`, `setShortcuts`, `available`, `pending` and `subscribe` on the engine.
  - New components: `ShortcutSettings`, `ShortcutCommand` and `ShortcutNext`.
  
  Fixes:
  
  - Enter and Space activate a focused button, link or input instead of firing a shortcut. Arrow keys work in a focused radio button or range input.
  - `singleKeyShortcuts={false}` also turns off `space`.
  - `mod+1` works on French keyboards, and punctuation such as `mod+[` works on Russian and other non-Latin keyboards.
  - A key name that does not exist, such as `mod+entr`, gives a warning in development.

### Patch Changes

- Updated dependencies [[`a22feb7`](https://github.com/RajdeepDs/keycaps/commit/a22feb77f2805dedc5cbb30fee2ef9903095496c)]:
  - @keycaps/core@0.2.0

## 0.1.2

### Patch Changes

- [`0064984`](https://github.com/RajdeepDs/keycaps/commit/00649842447a44a36f0b01a2a5bd7ca37c90eed4) Thanks [@RajdeepDs](https://github.com/RajdeepDs)! - Point the homepage and documentation links at the documentation site, https://keycaps-seven.vercel.app.
- Updated dependencies [[`0064984`](https://github.com/RajdeepDs/keycaps/commit/00649842447a44a36f0b01a2a5bd7ca37c90eed4)]:
  - @keycaps/core@0.1.2

## 0.1.1

### Patch Changes

- [`f333c66`](https://github.com/RajdeepDs/keycaps/commit/f333c66e9f3169a57ddbd7a4456de0b380d6d3a0) Thanks [@RajdeepDs](https://github.com/RajdeepDs)! - Point the homepage and documentation links at the GitHub repository. They pointed at keycaps.dev, which is not the project's site.
- Updated dependencies [[`f333c66`](https://github.com/RajdeepDs/keycaps/commit/f333c66e9f3169a57ddbd7a4456de0b380d6d3a0)]:
  - @keycaps/core@0.1.1
