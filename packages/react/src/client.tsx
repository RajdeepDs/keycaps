"use client";

import {
  applyCustomKeys,
  bindingFromEvent,
  type CustomKeys,
  conflictsWith,
  createKeycaps,
  detectPlatform,
  type Keycaps,
  type PendingShortcut,
  type Platform,
  type ShortcutDef,
  type Shortcuts,
} from "@keycaps/core";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

/**
 * Register your shortcuts once to type every ID:
 *
 * ```ts
 * declare module "@keycaps/react" {
 *   interface Register {
 *     shortcuts: typeof shortcuts;
 *   }
 * }
 * ```
 */
// biome-ignore lint/suspicious/noEmptyInterface: filled in by module augmentation
export interface Register {}

export type RegisteredShortcuts = Register extends { shortcuts: infer S extends Shortcuts }
  ? S
  : Shortcuts;

export type ShortcutId = Extract<keyof RegisteredShortcuts, string>;

export interface ShortcutInfo extends Omit<ShortcutDef, "keys"> {
  id: ShortcutId;
  keys: readonly string[];
}

type Keys = string | readonly string[];

interface ContextValue {
  engine: Keycaps;
  /** With the user's keys applied. */
  shortcuts: Shortcuts;
  defaults: Shortcuts;
  custom: CustomKeys;
  change(next: (current: CustomKeys) => CustomKeys): void;
}

const KeycapsContext = createContext<ContextValue | null>(null);

function useKeycapsContext(hook: string): ContextValue {
  const value = useContext(KeycapsContext);
  if (!value) throw new Error(`keycaps: ${hook} must be used inside <ShortcutProvider>`);
  return value;
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export interface ShortcutProviderProps {
  /** The object from `defineShortcuts`. Keep it at module level so it does not change. */
  shortcuts: RegisteredShortcuts;
  /** Milliseconds allowed between the keys of a sequence. Default `1000`. */
  sequenceTimeout?: number;
  /** Set to `false` to turn off shortcuts made only of character keys (WCAG 2.1.4). Default `true`. */
  singleKeyShortcuts?: boolean;
  /** Keys the user chose. Pass it to keep them in your own store. */
  customKeys?: CustomKeys<ShortcutId>;
  /** Called when the user changes keys. Gets only the keys that differ from the defaults. */
  onCustomKeysChange?: (customKeys: CustomKeys<ShortcutId>) => void;
  /** Saves the user's keys in `localStorage` under this name. Not used with `customKeys`. */
  storageKey?: string;
  children?: ReactNode;
}

const NO_KEYS: CustomKeys = {};

function readStorage(name: string): CustomKeys {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(name) ?? "{}");
    return saved && typeof saved === "object" ? (saved as CustomKeys) : NO_KEYS;
  } catch {
    return NO_KEYS; // Blocked storage or damaged JSON.
  }
}

export function ShortcutProvider({
  shortcuts,
  sequenceTimeout = 1000,
  singleKeyShortcuts = true,
  customKeys,
  onCustomKeysChange,
  storageKey,
  children,
}: ShortcutProviderProps) {
  const engine = useMemo(() => createKeycaps(shortcuts), [shortcuts]);

  const [own, setOwn] = useState(NO_KEYS);
  const given: CustomKeys = customKeys ?? own;
  // Compared by value, so an object written inline does not change the keys on every render.
  const json = JSON.stringify(given);
  // biome-ignore lint/correctness/useExhaustiveDependencies: json stands for given
  const custom = useMemo(() => given, [json]);
  const current = useMemo(() => applyCustomKeys(shortcuts, custom), [shortcuts, custom]);

  useIsomorphicLayoutEffect(() => {
    if (storageKey && !customKeys) setOwn(readStorage(storageKey));
  }, [storageKey, !customKeys]);
  // Not a new engine: that would mount every scope again and could change their order.
  useIsomorphicLayoutEffect(() => engine.setShortcuts(current), [engine, current]);

  const latest = useRef({ custom, customKeys, onCustomKeysChange, storageKey });
  useIsomorphicLayoutEffect(() => {
    latest.current = { custom, customKeys, onCustomKeysChange, storageKey };
  });
  const change = useCallback((update: (current: CustomKeys) => CustomKeys) => {
    const now = latest.current;
    const next = update(now.custom);
    now.custom = next; // For a second change before the next render.
    if (!now.customKeys) {
      setOwn(next);
      try {
        if (now.storageKey) localStorage.setItem(now.storageKey, JSON.stringify(next));
      } catch {
        // Blocked or full storage. The keys still work until the page closes.
      }
    }
    now.onCustomKeysChange?.(next as CustomKeys<ShortcutId>);
  }, []);

  useEffect(() => engine.attach(), [engine]);
  useEffect(() => {
    engine.setOptions({ sequenceTimeout, singleKeyShortcuts });
  }, [engine, sequenceTimeout, singleKeyShortcuts]);

  // <PlatformScript /> sets this before the first paint when the page is server-rendered.
  // Apps without server rendering get it here, before the browser paints.
  useIsomorphicLayoutEffect(() => {
    const root = document.documentElement;
    if (!root.hasAttribute("data-platform")) root.setAttribute("data-platform", engine.platform);
  }, [engine]);

  const value = useMemo(
    () => ({ engine, shortcuts: current, defaults: shortcuts, custom, change }),
    [engine, current, shortcuts, custom, change],
  );
  return <KeycapsContext.Provider value={value}>{children}</KeycapsContext.Provider>;
}

/**
 * Attaches a handler to a shortcut. The handler always sees the latest props and state;
 * re-renders do not register it again. If several components handle the same ID, the one
 * mounted last wins.
 */
export function useShortcut(
  id: ShortcutId,
  handler: (event: KeyboardEvent) => void,
  options: { enabled?: boolean } = {},
): void {
  const { engine } = useKeycapsContext("useShortcut");
  const enabled = options.enabled ?? true;
  const latest = useRef(handler);
  useIsomorphicLayoutEffect(() => {
    latest.current = handler;
  });
  useEffect(() => {
    if (!enabled) return;
    return engine.on(id, (event) => latest.current(event));
  }, [engine, id, enabled]);
}

/**
 * Activates a scope while the component is mounted. The most recently activated scope wins.
 * An exclusive scope blocks every scope below it, including `global`.
 */
export function useScope(name: string, options: { exclusive?: boolean; enabled?: boolean } = {}) {
  const { engine } = useKeycapsContext("useScope");
  const { exclusive = false, enabled = true } = options;
  useEffect(() => {
    if (!enabled) return;
    return engine.pushScope(name, { exclusive });
  }, [engine, name, exclusive, enabled]);
}

/** Every shortcut, for building a help sheet or a settings page. `keys` is empty if the user removed them. */
export function useShortcuts(): ShortcutInfo[] {
  const { shortcuts } = useKeycapsContext("useShortcuts");
  return useMemo(
    () =>
      Object.entries(shortcuts).map(([id, def]) => ({
        ...def,
        id: id as ShortcutId,
        keys: typeof def.keys === "string" ? [def.keys] : def.keys,
      })),
    [shortcuts],
  );
}

/** The definition of one shortcut. */
export function useShortcutDef(id: ShortcutId): ShortcutDef {
  const { shortcuts } = useKeycapsContext("useShortcutDef");
  const def = shortcuts[id];
  if (!def) throw new Error(`keycaps: unknown shortcut "${id}"`);
  return def;
}

export interface ShortcutAction extends ShortcutInfo {
  /** Runs the shortcut's handler. Returns `false` if it is no longer mounted. */
  run(): boolean;
}

/** The shortcuts that can run now: a handler is mounted and the scope is active. For a command palette. */
export function useShortcutActions(): ShortcutAction[] {
  const { engine } = useKeycapsContext("useShortcutActions");
  const all = useShortcuts();
  const available = useSyncExternalStore(engine.subscribe, engine.available, engine.available);
  return useMemo(
    () =>
      all
        .filter((s) => available.includes(s.id))
        .map((s) => ({ ...s, run: () => engine.trigger(s.id) })),
    [all, available, engine],
  );
}

/** What the sequence in progress can still become. Empty when there is none. */
export function usePendingShortcuts(): readonly (PendingShortcut & { id: ShortcutId })[] {
  const { engine } = useKeycapsContext("usePendingShortcuts");
  return useSyncExternalStore(
    engine.subscribe,
    engine.pending,
    engine.pending,
  ) as readonly (PendingShortcut & { id: ShortcutId })[];
}

const sameKeys = (a: Keys, b: Keys) => [a].flat().join("\n") === [b].flat().join("\n");

/** Read and change the keys the user chose. */
export function useCustomKeys() {
  const { engine, shortcuts, defaults, custom, change } = useKeycapsContext("useCustomKeys");
  return useMemo(
    () => ({
      /** Only the keys that differ from the defaults. */
      customKeys: custom as CustomKeys<ShortcutId>,
      /** The keys from your definitions. */
      defaultKeys: (id: ShortcutId): Keys => defaults[id]?.keys ?? [],
      /** Changes the keys of one shortcut. `null` removes them. */
      setKeys(id: ShortcutId, keys: Keys | null) {
        change(({ [id]: _, ...rest }) => {
          const original = defaults[id]?.keys;
          return keys !== null && original && sameKeys(keys, original)
            ? rest
            : { ...rest, [id]: keys };
        });
      },
      /** Puts back the default keys of one shortcut, or of all of them. */
      resetKeys(id?: ShortcutId) {
        change((all) => {
          if (id === undefined) return NO_KEYS;
          const { [id]: _, ...rest } = all;
          return rest;
        });
      },
      /** IDs that already use these keys where both shortcuts could be active. */
      findConflicts: (id: ShortcutId, keys: Keys) =>
        conflictsWith(shortcuts, id, keys, engine.platform) as ShortcutId[],
    }),
    [engine, shortcuts, defaults, custom, change],
  );
}

/** How long the recorder waits for the next key of a sequence. */
const RECORD_PAUSE = 800;

/**
 * Records keys the user presses. While recording, no shortcut fires.
 *
 * Keys with Ctrl, Alt or Command and named keys such as F2 finish at once. After a character key
 * the recorder waits for the next one, so `g i` can be recorded. Escape cancels, Tab cancels and
 * moves the focus, and Backspace or Delete calls `onRecord(null)` to remove the keys.
 */
export function useShortcutRecorder(onRecord: (keys: string | null) => void) {
  const { engine } = useKeycapsContext("useShortcutRecorder");
  const [recording, setRecording] = useState(false);
  const [keys, setKeys] = useState("");
  const latest = useRef(onRecord);
  useIsomorphicLayoutEffect(() => {
    latest.current = onRecord;
  });

  useEffect(() => {
    if (!recording) return;
    let steps: string[] = [];
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = (result: string | null) => {
      setRecording(false);
      latest.current(result);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Tab" && !event.ctrlKey && !event.altKey && !event.metaKey) {
        setRecording(false);
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      // Firefox clicks a focused button when Space is released, even if the press was prevented.
      window.addEventListener("keyup", (e) => e.preventDefault(), { capture: true, once: true });
      const binding = bindingFromEvent(event, engine.platform);
      if (event.repeat || event.isComposing || event.keyCode === 229 || !binding) return;
      if (steps.length === 0) {
        if (binding === "escape") return setRecording(false);
        if (binding === "backspace" || binding === "delete") return finish(null);
      }
      steps = [...steps, binding];
      setKeys(steps.join(" "));
      clearTimeout(timer);
      // ponytail: a sequence cannot start with a chord ("mod+k mod+c"). Wait here too if users ask.
      const character = /^(shift\+)?(.|space|plus)$/u.test(binding);
      if (!character) return finish(steps.join(" "));
      timer = setTimeout(() => finish(steps.join(" ")), RECORD_PAUSE);
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [recording, engine]);

  const start = useCallback(() => {
    setKeys("");
    setRecording(true);
  }, []);
  const cancel = useCallback(() => setRecording(false), []);
  return { recording, /** Pressed so far, such as `"g"`. */ keys, start, cancel };
}

const subscribeNever = () => () => {};
const getServerPlatform = () => null;

/**
 * The user's platform, or `null` during server rendering and hydration.
 * Use it for values that must not cause a hydration mismatch, such as `aria-keyshortcuts`.
 * For visible keys, use CSS with `data-platform` instead, so nothing flickers.
 */
export function usePlatform(): Platform | null {
  return useSyncExternalStore(subscribeNever, detectPlatform, getServerPlatform);
}
