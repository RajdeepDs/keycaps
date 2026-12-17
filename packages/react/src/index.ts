export type { Platform, ShortcutDef } from "@keycaps/core";
export {
  type Register,
  type RegisteredShortcuts,
  type ShortcutId,
  type ShortcutInfo,
  ShortcutProvider,
  type ShortcutProviderProps,
  usePlatform,
  useScope,
  useShortcut,
  useShortcutDef,
  useShortcuts,
} from "./client.js";
export { PlatformScript } from "./platform-script.js";
