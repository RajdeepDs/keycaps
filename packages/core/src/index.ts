import type { ShortcutDef } from "./types.js";

export { createKeycaps, type Keycaps, type KeycapsOptions } from "./engine.js";
export {
  ariaKeyShortcuts,
  bindingFromEvent,
  describeKeys,
  eventKey,
  formatKeys,
  type KeyEventLike,
} from "./keys.js";
export { detectPlatform, PLATFORM_SCRIPT } from "./platform.js";
export type { Platform, ShortcutDef, ShortcutHandler, Shortcuts } from "./types.js";

/**
 * Creates the typed shortcut registry. Each key of the object is a shortcut ID.
 *
 * ```ts
 * export const shortcuts = defineShortcuts({
 *   "issue.create": { keys: "c", label: "Create issue", group: "Issues" },
 * });
 * ```
 */
export function defineShortcuts<const T extends Record<string, ShortcutDef>>(shortcuts: T): T {
  return shortcuts;
}
