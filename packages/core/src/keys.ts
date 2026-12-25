import type { Platform } from "./types.js";

export const CTRL = 1;
export const ALT = 2;
export const SHIFT = 4;
export const META = 8;
/** `mod`: Command on Mac, Control elsewhere. Replaced by `resolve()`. */
const MOD = 16;

/** One key press: a lowercase key name and a modifier bit mask. */
export interface Combo {
  key: string;
  mods: number;
}

/** A parsed binding. More than one combo means a sequence such as `g i`. */
export type Sequence = Combo[];

/** The parts of a `KeyboardEvent` that keycaps reads. */
export type KeyEventLike = Pick<
  KeyboardEvent,
  "key" | "code" | "ctrlKey" | "altKey" | "shiftKey" | "metaKey"
> & {
  getModifierState?: (key: string) => boolean;
};

const MODIFIERS: Record<string, number> = {
  ctrl: CTRL,
  control: CTRL,
  alt: ALT,
  option: ALT,
  opt: ALT,
  shift: SHIFT,
  meta: META,
  cmd: META,
  command: META,
  mod: MOD,
};

const ALIASES: Record<string, string> = {
  esc: "escape",
  return: "enter",
  up: "arrowup",
  down: "arrowdown",
  left: "arrowleft",
  right: "arrowright",
  del: "delete",
  plus: "+",
};

/**
 * Parses a binding such as `"shift+mod+p"` or `"g i"`.
 * Throws on invalid syntax, so a typo fails on page load, not silently.
 */
export function parseBinding(binding: string): Sequence {
  const steps = binding.trim().split(/\s+/);
  return steps.map((step) => parseCombo(step, binding));
}

function parseCombo(step: string, binding: string): Combo {
  // "+" is the separator, so "mod++" means mod and the "+" key.
  const parts =
    step === "+"
      ? ["+"]
      : step.endsWith("++")
        ? [...step.slice(0, -2).split("+"), "+"]
        : step.split("+");
  const raw = (parts.pop() ?? "").toLowerCase();
  let mods = 0;
  for (const part of parts) {
    const bit = MODIFIERS[part.toLowerCase()];
    if (!bit) throw new Error(`keycaps: unknown modifier "${part}" in "${binding}"`);
    mods |= bit;
  }
  const key = ALIASES[raw] ?? raw;
  if (!key || MODIFIERS[key]) throw new Error(`keycaps: "${binding}" has no key`);
  return { key, mods };
}

/** Replaces `mod` with Command on Mac and Control elsewhere. */
export function resolve(sequence: Sequence, platform: Platform): Sequence {
  const mod = platform === "mac" ? META : CTRL;
  return sequence.map(({ key, mods }) => ({
    key,
    mods: mods & MOD ? (mods & ~MOD) | mod : mods,
  }));
}

export function signature(sequence: Sequence): string {
  return sequence.map((c) => `${c.mods}:${c.key}`).join(" ");
}

const MODIFIER_KEYS = /^(Shift|Control|Alt|AltGraph|Meta|CapsLock|Fn)$/;

const NAMED_KEY = /^[A-Z][A-Za-z0-9]+$/;
const PHYSICAL = /^(?:Key([A-Z])|Digit([0-9]))$/;
/** Punctuation keys by position on a US keyboard, for layouts that type letters there. */
const PUNCTUATION: Record<string, string> = {
  BracketLeft: "[",
  BracketRight: "]",
  Semicolon: ";",
  Quote: "'",
  Backquote: "`",
  Comma: ",",
  Period: ".",
};

/**
 * The key name keycaps matches on, or `null` for a press of a modifier alone.
 *
 * 1. `event.key` when it is ASCII, so AZERTY, QWERTZ and Dvorak match by the
 *    printed letter, not the position.
 * 2. Otherwise (Russian, Hindi, Mac Option characters like `π`, dead keys),
 *    the letter or digit from `event.code`. Non-Latin layouts also type letters on
 *    some punctuation keys, so `х` on a Russian keyboard is `[`.
 * 3. AZERTY types `&` on the 1 key. With Ctrl, Alt or Command held, that key is `1`.
 */
export function eventKey(event: KeyEventLike): string | null {
  const key = event.key;
  // Chrome sends keydown without `key` when it autofills a field.
  if (!key || MODIFIER_KEYS.test(key)) return null;
  if (key === " ") return "space";
  const physical = PHYSICAL.exec(event.code);
  if (key.length === 1 && key.charCodeAt(0) < 128) {
    // "-", "+" and "=" stay as they are, so the browser's zoom keys keep working.
    const digit =
      physical?.[2] &&
      eventMods(event) & (CTRL | ALT | META) &&
      !event.shiftKey &&
      !/[-+=a-z0-9]/i.test(key);
    return digit ? (physical[2] as string) : key.toLowerCase();
  }
  const noCharacter = key === "Dead" || key === "Unidentified";
  if (NAMED_KEY.test(key) && !noCharacter) return key.toLowerCase();
  if (physical) return (physical[1] ?? physical[2] ?? "").toLowerCase();
  if (noCharacter) return null;
  // From Greek onwards. Latin letters such as "ö" keep their own name.
  const punctuation = !event.shiftKey && key.charCodeAt(0) >= 0x370 && PUNCTUATION[event.code];
  return punctuation || key.toLowerCase();
}

/** Digits and punctuation. Their Shift state depends on the layout. */
export function isSymbol(key: string): boolean {
  return key.length === 1 && !(key >= "a" && key <= "z");
}

export function eventMods(event: KeyEventLike): number {
  let mods =
    (event.ctrlKey ? CTRL : 0) |
    (event.altKey ? ALT : 0) |
    (event.shiftKey ? SHIFT : 0) |
    (event.metaKey ? META : 0);
  // Windows reports AltGr as Ctrl+Alt. A character typed with AltGr is a plain character.
  if (event.ctrlKey && event.altKey && event.getModifierState?.("AltGraph")) {
    mods &= ~(CTRL | ALT);
  }
  return mods;
}

/** Whether a resolved combo matches an event whose key is `key` (from `eventKey`). */
export function matchesCombo(combo: Combo, event: KeyEventLike, key: string): boolean {
  if (combo.key !== key) return false;
  let mods = eventMods(event);
  // "?" is Shift+/ on US layouts but Shift+, on AZERTY. Match the symbol, not the Shift.
  if (isSymbol(key) && !(combo.mods & SHIFT)) mods &= ~SHIFT;
  return mods === combo.mods;
}

/** Turns an event back into binding syntax, e.g. `"mod+shift+p"`. Useful for recording shortcuts. */
export function bindingFromEvent(event: KeyEventLike, platform: Platform): string | null {
  const key = eventKey(event);
  if (key === null) return null;
  const mods = eventMods(event);
  const mod = platform === "mac" ? META : CTRL;
  const parts: string[] = [];
  if (mods & mod) parts.push("mod");
  if (mods & CTRL & ~mod) parts.push("ctrl");
  if (mods & ALT) parts.push("alt");
  if (mods & SHIFT && !isSymbol(key)) parts.push("shift");
  if (mods & META & ~mod) parts.push("meta");
  parts.push(key === "+" ? "plus" : key);
  return parts.join("+");
}

// ---------------------------------------------------------------------------
// Display

/** [Mac display, other display, spoken, aria-keyshortcuts, spoken on Mac if different] */
type Names = [mac: string, other: string, spoken: string, aria: string, macSpoken?: string];

const MOD_NAMES: [bit: number, names: Names][] = [
  [CTRL, ["⌃", "Ctrl", "Control", "Control"]],
  [ALT, ["⌥", "Alt", "Alt", "Alt", "Option"]],
  [SHIFT, ["⇧", "Shift", "Shift", "Shift"]],
  [META, ["⌘", "Meta", "Meta", "Meta", "Command"]],
];

const KEY_NAMES: Record<string, Names> = {
  escape: ["Esc", "Esc", "Escape", "Escape"],
  enter: ["↩", "Enter", "Enter", "Enter", "Return"],
  tab: ["⇥", "Tab", "Tab", "Tab"],
  backspace: ["⌫", "Backspace", "Backspace", "Backspace"],
  delete: ["⌦", "Del", "Delete", "Delete"],
  arrowup: ["↑", "↑", "Up Arrow", "ArrowUp"],
  arrowdown: ["↓", "↓", "Down Arrow", "ArrowDown"],
  arrowleft: ["←", "←", "Left Arrow", "ArrowLeft"],
  arrowright: ["→", "→", "Right Arrow", "ArrowRight"],
  pageup: ["PgUp", "PgUp", "Page Up", "PageUp"],
  pagedown: ["PgDn", "PgDn", "Page Down", "PageDown"],
};

// Keys not listed here display as the key, capitalized. Screen readers already speak
// symbols like "?" correctly, so they need no spoken name.
function keyName(key: string): Names {
  const known = KEY_NAMES[key];
  if (known) return known;
  const name = key.charAt(0).toUpperCase() + key.slice(1);
  return [name, name, name, name];
}

/** The combos of the first binding. Empty when the user removed the keys. */
function first(keys: string | readonly string[], platform: Platform): Sequence {
  const binding = typeof keys === "string" ? keys : keys[0];
  return binding === undefined ? [] : resolve(parseBinding(binding), platform);
}

type Field = "display" | "spoken" | "aria";

function comboTokens(combo: Combo, field: Field, platform: Platform): string[] {
  const pick = (n: Names) =>
    field === "aria"
      ? n[3]
      : field === "spoken"
        ? (platform === "mac" && n[4]) || n[2]
        : n[platform === "mac" ? 0 : 1];
  const tokens: string[] = [];
  for (const [bit, names] of MOD_NAMES) if (combo.mods & bit) tokens.push(pick(names));
  tokens.push(pick(keyName(combo.key)));
  return tokens;
}

/**
 * The display keys of the first binding, one array per step.
 * `"mod+k"` → `[["⌘", "K"]]` on Mac, `[["Ctrl", "K"]]` elsewhere. `"g i"` → `[["G"], ["I"]]`.
 * `[]` when there is no binding.
 */
export function formatKeys(keys: string | readonly string[], platform: Platform): string[][] {
  return first(keys, platform).map((c) => comboTokens(c, "display", platform));
}

/** A spoken label for screen readers, e.g. `"Command K"` or `"G then I"`. */
export function describeKeys(keys: string | readonly string[], platform: Platform): string {
  return first(keys, platform)
    .map((c) => comboTokens(c, "spoken", platform).join(" "))
    .join(" then ");
}

/**
 * The value for the `aria-keyshortcuts` attribute, e.g. `"Meta+K"`.
 * Sequences cannot be expressed in ARIA and are left out.
 */
export function ariaKeyShortcuts(keys: string | readonly string[], platform: Platform): string {
  const bindings = typeof keys === "string" ? [keys] : keys;
  return bindings
    .map((b) => resolve(parseBinding(b), platform))
    .filter((seq) => seq.length === 1)
    .map((seq) => comboTokens(seq[0] as Combo, "aria", platform).join("+"))
    .join(" ");
}
