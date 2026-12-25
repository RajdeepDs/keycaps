export type { CustomKeys, PendingShortcut, Platform, ShortcutDef } from "@keycaps/core";
export {
  type Register,
  type RegisteredShortcuts,
  type ShortcutAction,
  type ShortcutId,
  type ShortcutInfo,
  ShortcutProvider,
  type ShortcutProviderProps,
  useCustomKeys,
  usePendingShortcuts,
  usePlatform,
  useScope,
  useShortcut,
  useShortcutActions,
  useShortcutDef,
  useShortcutRecorder,
  useShortcuts,
} from "./client.js";
export { PlatformScript } from "./platform-script.js";
