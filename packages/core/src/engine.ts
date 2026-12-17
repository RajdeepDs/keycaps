import {
  ALT,
  type Combo,
  CTRL,
  eventKey,
  isSymbol,
  META,
  matchesCombo,
  parseBinding,
  resolve,
  type Sequence,
  SHIFT,
  signature,
} from "./keys.js";
import { detectPlatform } from "./platform.js";
import type { Platform, ShortcutDef, ShortcutHandler, Shortcuts } from "./types.js";

// Bundlers replace this. Lets development-only checks drop out of production builds.
declare const process: { env: { NODE_ENV?: string } };

export interface KeycapsOptions {
  /** Detected from the browser by default. */
  platform?: Platform;
  /** Milliseconds allowed between the keys of a sequence. Default `1000`. */
  sequenceTimeout?: number;
  /** Set to `false` to turn off shortcuts made only of character keys (WCAG 2.1.4). Default `true`. */
  singleKeyShortcuts?: boolean;
}

export interface Keycaps {
  readonly platform: Platform;
  /** Adds a handler. The most recently added handler for an ID wins. Returns a remove function. */
  on(id: string, handler: ShortcutHandler): () => void;
  /** Activates a scope. Returns a function that deactivates it. */
  pushScope(name: string, options?: { exclusive?: boolean }): () => void;
  /** Listens for `keydown` on `target` (default `window`). Returns a detach function. */
  attach(target?: Pick<EventTarget, "addEventListener" | "removeEventListener">): () => void;
  /** Runs one `keydown` event through the matcher. Returns `true` if a handler ran. */
  handle(event: KeyboardEvent): boolean;
  setOptions(options: Pick<KeycapsOptions, "sequenceTimeout" | "singleKeyShortcuts">): void;
}

interface Binding {
  id: string;
  def: ShortcutDef;
  scope: string;
  sequence: Sequence;
  /** Starts with a key that types a character and has no Ctrl, Alt or Meta. */
  characterKey: boolean;
}

interface ScopeEntry {
  name: string;
  exclusive: boolean;
  tick: number;
}

const NON_TEXT_INPUTS = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "hidden",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

function isEditable(target: unknown): boolean {
  const el = target as HTMLElement | null;
  if (!el?.tagName) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === "TEXTAREA" || el.tagName === "SELECT") return true;
  return el.tagName === "INPUT" && !NON_TEXT_INPUTS.has((el as HTMLInputElement).type);
}

function bindingsOf(def: ShortcutDef): readonly string[] {
  return typeof def.keys === "string" ? [def.keys] : def.keys;
}

export function createKeycaps(shortcuts: Shortcuts, options: KeycapsOptions = {}): Keycaps {
  const platform = options.platform ?? detectPlatform();
  let sequenceTimeout = options.sequenceTimeout ?? 1000;
  let singleKeyShortcuts = options.singleKeyShortcuts ?? true;

  const bindings: Binding[] = [];
  for (const [id, def] of Object.entries(shortcuts)) {
    const seen = new Set<string>();
    for (const raw of bindingsOf(def)) {
      const sequence = resolve(parseBinding(raw), platform);
      // ["mod+enter", "ctrl+enter"] is one binding on Windows and Linux.
      const sig = signature(sequence);
      if (seen.has(sig)) continue;
      seen.add(sig);
      const head = sequence[0] as Combo;
      bindings.push({
        id,
        def,
        scope: def.scope ?? "global",
        sequence,
        characterKey: head.key.length === 1 && !(head.mods & (CTRL | ALT | META)),
      });
    }
  }

  if (process.env.NODE_ENV !== "production") {
    for (const message of findConflicts(shortcuts)) warnOnce(message);
  }

  const handlers = new Map<string, ShortcutHandler[]>();
  const scopes: ScopeEntry[] = [];
  let tick = 0;
  let tickOpen = false;
  let pending: { bindings: Binding[]; step: number; at: number } | null = null;

  /** Scope names from highest to lowest priority. */
  function activeScopes(): string[] {
    const names: string[] = [];
    for (let i = scopes.length - 1; i >= 0; i--) {
      const entry = scopes[i] as ScopeEntry;
      if (!names.includes(entry.name)) names.push(entry.name);
      if (entry.exclusive) return [...names, "*"];
    }
    return [...names, "global", "*"];
  }

  function handle(event: KeyboardEvent): boolean {
    // IME composition (Japanese, Chinese, Korean). 229 covers Safari, which sets isComposing late.
    if (event.isComposing || event.keyCode === 229 || event.defaultPrevented) return false;
    const key = eventKey(event);
    if (key === null) return false; // A modifier alone. Keep any pending sequence.

    if (pending && event.timeStamp - pending.at > sequenceTimeout) pending = null;
    const step = pending?.step ?? 0;
    const target = event.composedPath?.()[0] ?? event.target;
    const typing = isEditable(target);
    const pool =
      pending?.bindings ??
      bindings.filter((b) => handlers.has(b.id) && (singleKeyShortcuts || !b.characterKey));

    // Walk scopes from highest to lowest. Sequences that continue are collected from every
    // scope down to the first one with a complete match, so a page's "g i" does not hide a
    // global "g d". A complete match fires only if no higher scope has a sequence in progress.
    const continuing: Binding[] = [];
    for (const scope of activeScopes()) {
      const hits = pool.filter(
        (b) =>
          b.scope === scope &&
          (!typing || b.def.allowInInput) &&
          (!event.repeat || b.def.repeat) &&
          matchesCombo(b.sequence[step] as Combo, event, key),
      );
      const done = hits.find((b) => b.sequence.length === step + 1);
      if (done && continuing.length === 0) {
        pending = null;
        const list = handlers.get(done.id);
        const handler = list?.[list.length - 1];
        if (!handler) return false;
        if (done.def.preventDefault !== false) event.preventDefault();
        handler(event);
        return true;
      }
      for (const b of hits) if (b.sequence.length > step + 1) continuing.push(b);
      if (done) break;
    }

    if (continuing.length > 0) {
      pending = { bindings: continuing, step: step + 1, at: event.timeStamp };
      return false;
    }

    if (pending) {
      // The sequence broke. Treat this key as a fresh press.
      pending = null;
      return handle(event);
    }
    return false;
  }

  return {
    platform,
    handle,
    on(id, handler) {
      if (!(id in shortcuts)) throw new Error(`keycaps: unknown shortcut "${id}"`);
      const list = handlers.get(id) ?? [];
      list.push(handler);
      handlers.set(id, list);
      return () => {
        const i = list.indexOf(handler);
        if (i >= 0) list.splice(i, 1);
        if (list.length === 0 && handlers.get(id) === list) handlers.delete(id);
      };
    },
    pushScope(name, { exclusive = false } = {}) {
      // Component trees (React, Vue, Svelte) run child effects before parent effects.
      // Scopes pushed in the same microtask come from one mount, so each later push is a
      // parent of the earlier ones and goes below them. A modal inside a page stays on top.
      if (!tickOpen) {
        tick++;
        tickOpen = true;
        queueMicrotask(() => {
          tickOpen = false;
        });
      }
      const entry: ScopeEntry = { name, exclusive, tick };
      let i = scopes.length;
      while (i > 0 && (scopes[i - 1] as ScopeEntry).tick === tick) i--;
      scopes.splice(i, 0, entry);
      pending = null;
      return () => {
        const j = scopes.indexOf(entry);
        if (j >= 0) scopes.splice(j, 1);
        pending = null;
      };
    },
    attach(target = window) {
      const listener = (event: Event) => {
        handle(event as KeyboardEvent);
      };
      target.addEventListener("keydown", listener);
      return () => target.removeEventListener("keydown", listener);
    },
    setOptions(next) {
      sequenceTimeout = next.sequenceTimeout ?? sequenceTimeout;
      singleKeyShortcuts = next.singleKeyShortcuts ?? singleKeyShortcuts;
    },
  };
}

const RESERVED = new Set(["w", "t", "n"]);

/** Problems in a shortcut map, checked for both Mac and other platforms. Used in development. */
export function findConflicts(shortcuts: Shortcuts): string[] {
  const messages = new Set<string>();
  for (const platform of ["mac", "other"] as const) {
    const where = platform === "mac" ? "on Mac" : "on Windows and Linux";
    const owner = new Map<string, { id: string; raw: string }>();
    const all: { id: string; raw: string; scope: string; sig: string }[] = [];

    for (const [id, def] of Object.entries(shortcuts)) {
      const scope = def.scope ?? "global";
      for (const raw of bindingsOf(def)) {
        const sequence = resolve(parseBinding(raw), platform);
        const sig = signature(sequence);
        const key = `${scope} ${sig}`;
        const prev = owner.get(key);
        if (prev && prev.id !== id) {
          messages.add(
            `keycaps: "${prev.id}" (${prev.raw}) and "${id}" (${raw}) use the same keys in scope "${scope}" ${where}.`,
          );
        }
        owner.set(key, { id, raw });
        all.push({ id, raw, scope, sig });

        for (const combo of sequence) {
          if (combo.mods & SHIFT && isSymbol(combo.key)) {
            messages.add(
              `keycaps: "${id}" uses "${raw}". Shift with a digit or symbol depends on the keyboard layout. Write the symbol itself, for example "?" instead of "shift+/".`,
            );
          }
        }
        const head = sequence[0] as Combo;
        const browserMod = platform === "mac" ? META : CTRL;
        if (
          sequence.length === 1 &&
          RESERVED.has(head.key) &&
          (head.mods === browserMod || head.mods === (browserMod | SHIFT))
        ) {
          messages.add(
            `keycaps: "${id}" uses "${raw}", which the browser reserves ${where}. It will not reach the page.`,
          );
        }
      }
    }

    for (const a of all) {
      for (const b of all) {
        if (a.scope === b.scope && a.id !== b.id && b.sig.startsWith(`${a.sig} `)) {
          messages.add(
            `keycaps: "${a.id}" (${a.raw}) is the start of "${b.id}" (${b.raw}) in scope "${a.scope}". "${b.id}" can never fire.`,
          );
        }
      }
    }
  }
  return [...messages];
}

const warned = new Set<string>();
function warnOnce(message: string) {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(message);
}
