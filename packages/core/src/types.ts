export type Platform = "mac" | "other";

export interface ShortcutDef {
  /** One binding, or alternatives where any one triggers the shortcut. */
  keys: string | readonly string[];
  /** Shown in tooltips, menus and the help sheet. */
  label: string;
  /** Longer text for the help sheet. */
  description?: string;
  /** Group name in the help sheet. */
  group?: string;
  /** Default `"global"`. `"*"` stays active even under an exclusive scope. */
  scope?: string;
  /** Fire while focus is in an input, textarea, select or contenteditable. Default `false`. */
  allowInInput?: boolean;
  /** Call `preventDefault()` when the shortcut fires. Default `true`. */
  preventDefault?: boolean;
  /** Fire again while the key is held down. Default `false`. */
  repeat?: boolean;
  /** Leave out of the help sheet. Default `false`. */
  hidden?: boolean;
}

export type Shortcuts = Readonly<Record<string, ShortcutDef>>;

export type ShortcutHandler = (event: KeyboardEvent) => void;

/** Keys the user chose, by shortcut ID. `null` removes the keys. IDs left out keep their default. */
export type CustomKeys<Id extends string = string> = {
  readonly [K in Id]?: string | readonly string[] | null;
};

/** A shortcut that the sequence in progress can still become. */
export interface PendingShortcut {
  id: string;
  /** The keys left to press, such as `"i"` after `g` of `"g i"`. */
  keys: string;
}
