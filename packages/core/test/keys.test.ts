import { describe, expect, test } from "bun:test";
import {
  ariaKeyShortcuts,
  bindingFromEvent,
  describeKeys,
  eventKey,
  formatKeys,
  type Platform,
} from "../src/index.js";
import { matchesCombo, parseBinding, resolve } from "../src/keys.js";
import fixtures from "./fixtures.json" with { type: "json" };
import { keyEvent } from "./helpers.js";

describe("parseBinding", () => {
  test("modifiers in any order, case-insensitive", () => {
    expect(parseBinding("shift+mod+P")).toEqual(parseBinding("Mod+Shift+p"));
  });
  test("sequences", () => {
    expect(parseBinding("g i").map((c) => c.key)).toEqual(["g", "i"]);
  });
  test("aliases and the plus key", () => {
    expect(parseBinding("esc")[0]?.key).toBe("escape");
    expect(parseBinding("mod++")[0]?.key).toBe("+");
    expect(parseBinding("+")[0]?.key).toBe("+");
    expect(parseBinding("mod+plus")[0]?.key).toBe("+");
  });
  test.each(["", "mod+", "shift", "hyper+k", "ctrl+shift"])("rejects %p", (bad) => {
    expect(() => parseBinding(bad)).toThrow(/keycaps/);
  });
});

describe("resolve", () => {
  test("mod is Command on Mac and Control elsewhere", () => {
    const [mac] = resolve(parseBinding("mod+k"), "mac");
    const [other] = resolve(parseBinding("mod+k"), "other");
    expect(mac).toEqual(parseBinding("meta+k")[0] as never);
    expect(other).toEqual(parseBinding("ctrl+k")[0] as never);
  });
});

describe("eventKey", () => {
  test("ignores modifier presses and autofill events", () => {
    expect(eventKey(keyEvent({ key: "Shift" }))).toBeNull();
    expect(eventKey(keyEvent({ key: "Meta" }))).toBeNull();
    expect(eventKey({ code: "" } as KeyboardEvent)).toBeNull();
  });
  test("a dead key without a letter position has no name", () => {
    expect(eventKey(keyEvent({ key: "Dead", code: "BracketLeft" }))).toBeNull();
  });
  test("named keys", () => {
    expect(eventKey(keyEvent({ key: "ArrowUp" }))).toBe("arrowup");
    expect(eventKey(keyEvent({ key: " " }))).toBe("space");
  });
});

describe("layouts", () => {
  for (const c of fixtures.cases) {
    test(`${c.layout} (${c.platform}): ${c.binding}`, () => {
      const event = keyEvent({
        key: c.event.key,
        code: c.event.code,
        ctrl: "ctrlKey" in c.event && c.event.ctrlKey,
        alt: "altKey" in c.event && c.event.altKey,
        shift: "shiftKey" in c.event && c.event.shiftKey,
        meta: "metaKey" in c.event && c.event.metaKey,
        altGraph: "altGraph" in c.event && c.event.altGraph,
      });
      const platform = c.platform as Platform;
      const [combo] = resolve(parseBinding(c.binding), platform);
      const key = eventKey(event);
      expect(key).not.toBeNull();
      expect(matchesCombo(combo as never, event, key as string)).toBe(true);
      expect(bindingFromEvent(event, platform)).toBe(c.binding);
    });
  }

  test("a letter does not match with Shift held", () => {
    const [combo] = parseBinding("c");
    const event = keyEvent({ key: "C", code: "KeyC", shift: true });
    expect(matchesCombo(combo as never, event, "c")).toBe(false);
  });

  test("Ctrl+Alt without AltGr is not stripped", () => {
    const [combo] = parseBinding("ctrl+alt+k");
    const event = keyEvent({ key: "k", code: "KeyK", ctrl: true, alt: true });
    expect(matchesCombo(combo as never, event, "k")).toBe(true);
  });
});

describe("formatting", () => {
  test("formatKeys", () => {
    expect(formatKeys("mod+k", "mac")).toEqual([["⌘", "K"]]);
    expect(formatKeys("mod+k", "other")).toEqual([["Ctrl", "K"]]);
    expect(formatKeys("shift+mod+p", "mac")).toEqual([["⇧", "⌘", "P"]]);
    expect(formatKeys("shift+mod+p", "other")).toEqual([["Ctrl", "Shift", "P"]]);
    expect(formatKeys("g i", "mac")).toEqual([["G"], ["I"]]);
    expect(formatKeys(["escape", "q"], "other")).toEqual([["Esc"]]);
  });
  test("a shortcut without keys formats to nothing", () => {
    expect(formatKeys([], "mac")).toEqual([]);
    expect(describeKeys([], "mac")).toBe("");
    expect(ariaKeyShortcuts([], "mac")).toBe("");
  });
  test("describeKeys", () => {
    expect(describeKeys("mod+k", "mac")).toBe("Command K");
    expect(describeKeys("mod+k", "other")).toBe("Control K");
    expect(describeKeys("alt+n", "mac")).toBe("Option N");
    expect(describeKeys("g i", "other")).toBe("G then I");
    expect(describeKeys("?", "other")).toBe("?");
    expect(describeKeys("space", "other")).toBe("Space");
  });
  test("ariaKeyShortcuts", () => {
    expect(ariaKeyShortcuts("mod+k", "mac")).toBe("Meta+K");
    expect(ariaKeyShortcuts(["mod+enter", "ctrl+enter"], "mac")).toBe("Meta+Enter Control+Enter");
    expect(ariaKeyShortcuts("g i", "mac")).toBe("");
    expect(ariaKeyShortcuts("shift+arrowup", "other")).toBe("Shift+ArrowUp");
  });
});
