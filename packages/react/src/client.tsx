"use client";

import {
  createKeycaps,
  detectPlatform,
  type Keycaps,
  type Platform,
  type ShortcutDef,
  type Shortcuts,
} from "@keycaps/core";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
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

interface ContextValue {
  engine: Keycaps;
  shortcuts: Shortcuts;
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
  children?: ReactNode;
}

export function ShortcutProvider({
  shortcuts,
  sequenceTimeout = 1000,
  singleKeyShortcuts = true,
  children,
}: ShortcutProviderProps) {
  const engine = useMemo(() => createKeycaps(shortcuts), [shortcuts]);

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

  const value = useMemo(() => ({ engine, shortcuts }), [engine, shortcuts]);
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

/** Every shortcut, for building a command palette, a help sheet or a settings page. */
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
