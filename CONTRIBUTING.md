# Contributing

Issues and pull requests are welcome. Before you add a large feature, open an issue to discuss it.

## Setup

You need [Bun](https://bun.sh) 1.3 or later.

```bash
bun install
bun run dev          # Builds the packages in watch mode and starts the docs at localhost:3000
```

## Checks

```bash
bun run lint         # Biome
bun run typecheck    # Packages, type tests and the docs app
bun run test         # Unit tests
bun run size         # Bundle size budgets
bun run build && bun run e2e   # Browser tests (Playwright) against the production docs build
```

CI runs all of these on every pull request.

## Repository layout

| Path | What it is |
| --- | --- |
| `packages/core` | `@keycaps/core`: parsing, matching, scopes, sequences, formatting |
| `packages/react` | `@keycaps/react`: provider and hooks |
| `apps/docs` | The docs site, the demo, the key inspector and the component registry (`components/ui/shortcut-*.tsx`) |

## Keyboard layouts

The layout tests in `packages/core/test/fixtures.json` describe real key presses. If a shortcut misbehaves on your layout, run `bun run dev`, open the key inspector at `localhost:3000/inspector`, press the shortcut, copy the fixture and add it to that file in a pull request.

## Releases

Every pull request that changes a published package needs a changeset: run `bun changeset`. Merging to `main` opens a "Version Packages" pull request. Merging that one publishes to npm.
