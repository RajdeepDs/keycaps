import { describe, expect, mock, spyOn, test } from "bun:test";
import {
  applyCustomKeys,
  conflictsWith,
  createKeycaps,
  defineShortcuts,
  findConflicts,
} from "../src/index.js";
import { keyEvent, type Press } from "./helpers.js";

const shortcuts = defineShortcuts({
  "palette.open": { keys: "mod+k", label: "Open command menu", allowInInput: true },
  "issue.create": { keys: "c", label: "Create issue" },
  "issue.assign": { keys: "i", label: "Assign to me", scope: "issue" },
  "nav.inbox": { keys: "g i", label: "Go to inbox" },
  "modal.submit": { keys: ["mod+enter", "ctrl+enter"], label: "Submit", scope: "modal" },
  "help.open": { keys: "?", label: "Help", scope: "*" },
  "list.next": { keys: "j", label: "Next", repeat: true },
  "link.copy": { keys: "mod+shift+c", label: "Copy link", preventDefault: false },
});

function setup(platform: "mac" | "other" = "other") {
  const engine = createKeycaps(shortcuts, { platform });
  const press = (p: Press) => {
    const event = keyEvent(p);
    const fired = engine.handle(event);
    return { fired, prevented: event.defaultPrevented };
  };
  return { engine, press };
}

const input = (type = "text") => ({ tagName: "INPUT", type, isContentEditable: false });

describe("handlers", () => {
  test("fires the handler and prevents the default", () => {
    const { engine, press } = setup();
    const fn = mock();
    engine.on("issue.create", fn);
    expect(press({ key: "c" })).toEqual({ fired: true, prevented: true });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  test("does not prevent the default when no handler is mounted", () => {
    const { press } = setup();
    expect(press({ key: "k", ctrl: true })).toEqual({ fired: false, prevented: false });
  });

  test("respects preventDefault: false", () => {
    const { engine, press } = setup();
    engine.on("link.copy", () => {});
    expect(press({ key: "C", shift: true, ctrl: true })).toEqual({ fired: true, prevented: false });
  });

  test("the most recently added handler wins, and removal falls back", () => {
    const { engine, press } = setup();
    const a = mock();
    const b = mock();
    engine.on("issue.create", a);
    const offB = engine.on("issue.create", b);
    press({ key: "c" });
    expect([a.mock.calls.length, b.mock.calls.length]).toEqual([0, 1]);
    offB();
    press({ key: "c" });
    expect([a.mock.calls.length, b.mock.calls.length]).toEqual([1, 1]);
  });

  test("throws for an unknown ID", () => {
    const { engine } = setup();
    expect(() => engine.on("nope", () => {})).toThrow(/unknown shortcut "nope"/);
  });

  test("mod resolves per platform", () => {
    const mac = setup("mac");
    mac.engine.on("palette.open", () => {});
    expect(mac.press({ key: "k", meta: true }).fired).toBe(true);
    expect(mac.press({ key: "k", ctrl: true }).fired).toBe(false);
  });

  test("ignores events another handler already prevented", () => {
    const { engine } = setup();
    const fn = mock();
    engine.on("issue.create", fn);
    const event = keyEvent({ key: "c" });
    event.preventDefault();
    expect(engine.handle(event)).toBe(false);
    expect(fn).not.toHaveBeenCalled();
  });
});

describe("inputs, IME and repeat", () => {
  test("does not fire while typing, unless allowInInput", () => {
    const { engine, press } = setup();
    const create = mock();
    const palette = mock();
    engine.on("issue.create", create);
    engine.on("palette.open", palette);
    press({ key: "c", target: input() });
    press({ key: "c", target: { tagName: "DIV", isContentEditable: true } });
    press({ key: "c", target: { tagName: "TEXTAREA" } });
    press({ key: "k", ctrl: true, target: input() });
    expect(create).not.toHaveBeenCalled();
    expect(palette).toHaveBeenCalledTimes(1);
  });

  test("fires on non-text inputs like checkboxes", () => {
    const { engine, press } = setup();
    engine.on("issue.create", () => {});
    expect(press({ key: "c", target: input("checkbox") }).fired).toBe(true);
  });

  test("ignores IME composition", () => {
    const { engine, press } = setup();
    engine.on("issue.create", () => {});
    expect(press({ key: "c", composing: true }).fired).toBe(false);
  });

  test("ignores key repeat unless the shortcut allows it", () => {
    const { engine, press } = setup();
    engine.on("issue.create", () => {});
    engine.on("list.next", () => {});
    expect(press({ key: "c", repeat: true }).fired).toBe(false);
    expect(press({ key: "j", repeat: true }).fired).toBe(true);
  });
});

describe("focused controls keep their own keys", () => {
  const local = defineShortcuts({
    play: { keys: "space", label: "Play" },
    open: { keys: "enter", label: "Open", allowInInput: true },
    send: { keys: "mod+enter", label: "Send" },
    down: { keys: "arrowdown", label: "Down" },
    create: { keys: "c", label: "Create" },
  });
  const press = (html: string, p: Press) => {
    const engine = createKeycaps(local, { platform: "other" });
    for (const id of Object.keys(local)) engine.on(id, () => {});
    const box = document.createElement("div");
    box.innerHTML = html;
    return engine.handle(keyEvent({ ...p, target: box.firstElementChild }));
  };
  const space = { key: " ", code: "Space" };

  test.each([
    ["<button>x</button>", space],
    ["<button>x</button>", { key: "Enter" }],
    ['<a href="/x">x</a>', { key: "Enter" }],
    ["<summary>x</summary>", space],
    ['<input type="checkbox">', space],
    ['<input type="range">', { key: "ArrowDown" }],
  ])("%s", (html, p) => {
    expect(press(html, p)).toBe(false);
  });

  test.each([
    ["<button>x</button>", { key: "c" }],
    ["<button>x</button>", { key: "Enter", ctrl: true }],
    ["<button>x</button>", { key: "ArrowDown" }],
    ["<div>x</div>", space],
    ['<input type="text">', { key: "Enter" }],
  ])("%s still lets other shortcuts fire", (html, p) => {
    expect(press(html, p)).toBe(true);
  });
});

describe("trigger, available and pending", () => {
  test("trigger runs the last handler without a key press", () => {
    const { engine } = setup();
    const fn = mock();
    expect(engine.trigger("issue.create")).toBe(false);
    engine.on("issue.create", fn);
    expect(engine.trigger("issue.create")).toBe(true);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  test("available lists shortcuts with a handler and an active scope", () => {
    const { engine } = setup();
    expect(engine.available()).toEqual([]);
    engine.on("issue.create", () => {});
    const off = engine.on("issue.assign", () => {});
    expect(engine.available()).toEqual(["issue.create"]);
    const pop = engine.pushScope("issue");
    expect(engine.available()).toEqual(["issue.create", "issue.assign"]);
    expect(engine.available()).toBe(engine.available());
    off();
    pop();
    expect(engine.available()).toEqual(["issue.create"]);
  });

  test("pending lists the keys that are left, and tells subscribers", () => {
    const { engine, press } = setup();
    engine.on("nav.inbox", () => {});
    const listener = mock();
    const unsubscribe = engine.subscribe(listener);
    press({ key: "g" });
    expect(engine.pending()).toEqual([{ id: "nav.inbox", keys: "i" }]);
    press({ key: "i" });
    expect(engine.pending()).toEqual([]);
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    press({ key: "g" });
    expect(listener).toHaveBeenCalledTimes(2);
  });

  test("pending empties itself after the timeout", async () => {
    const engine = createKeycaps(shortcuts, { platform: "other", sequenceTimeout: 20 });
    engine.on("nav.inbox", () => {});
    engine.handle(keyEvent({ key: "g" }));
    expect(engine.pending()).toHaveLength(1);
    await Bun.sleep(60);
    expect(engine.pending()).toEqual([]);
  });
});

describe("custom keys", () => {
  test("setShortcuts changes the keys and keeps handlers and scopes", () => {
    const { engine, press } = setup();
    engine.on("issue.create", () => {});
    engine.on("issue.assign", () => {});
    engine.pushScope("issue");
    engine.setShortcuts(applyCustomKeys(shortcuts, { "issue.create": "n", "issue.assign": "g a" }));
    expect(press({ key: "c" }).fired).toBe(false);
    expect(press({ key: "n" }).fired).toBe(true);
    press({ key: "g" });
    expect(press({ key: "a" }).fired).toBe(true);
  });

  test("null removes the keys, but trigger still works", () => {
    const { engine, press } = setup();
    engine.on("issue.create", () => {});
    engine.setShortcuts(applyCustomKeys(shortcuts, { "issue.create": null }));
    expect(press({ key: "c" }).fired).toBe(false);
    expect(engine.trigger("issue.create")).toBe(true);
  });

  test("ignores saved keys that are unknown or damaged", () => {
    const saved = JSON.parse(
      '{"issue.create":"mdo+k","nav.inbox":5,"help.open":[1],"list.next":"","gone":"x","toString":"x"}',
    );
    expect(applyCustomKeys(shortcuts, saved)).toEqual(shortcuts);
  });

  test("conflictsWith finds equal keys and sequence starts where scopes overlap", () => {
    const find = (id: string, keys: string) => conflictsWith(shortcuts, id, keys, "other");
    expect(find("issue.create", "mod+k")).toEqual(["palette.open"]);
    expect(find("issue.create", "ctrl+k")).toEqual(["palette.open"]);
    expect(find("issue.create", "g")).toEqual(["nav.inbox"]);
    expect(find("list.next", "c x")).toEqual(["issue.create"]);
    expect(find("issue.create", "i")).toEqual(["issue.assign"]);
    expect(find("issue.create", "c")).toEqual([]);
    expect(find("modal.submit", "i")).toEqual([]); // "modal" and "issue" are separate
  });
});

describe("sequences", () => {
  test("g then i", () => {
    const { engine, press } = setup();
    const fn = mock();
    engine.on("nav.inbox", fn);
    expect(press({ key: "g" }).fired).toBe(false);
    expect(press({ key: "i" }).fired).toBe(true);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  test("times out", () => {
    const { engine, press } = setup();
    const fn = mock();
    engine.on("nav.inbox", fn);
    press({ key: "g", timeStamp: 10_000 });
    press({ key: "i", timeStamp: 11_500 });
    expect(fn).not.toHaveBeenCalled();
  });

  test("a modifier press does not break the sequence", () => {
    const { engine, press } = setup();
    const fn = mock();
    engine.on("nav.inbox", fn);
    press({ key: "g" });
    press({ key: "Shift" });
    press({ key: "i" });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  test("a broken sequence handles the key as a fresh press", () => {
    const { engine, press } = setup();
    engine.on("nav.inbox", () => {});
    const create = mock();
    engine.on("issue.create", create);
    press({ key: "g" });
    expect(press({ key: "c" }).fired).toBe(true);
    expect(create).toHaveBeenCalledTimes(1);
  });

  test("a sequence in a higher scope does not hide one with the same first key below", () => {
    const local = defineShortcuts({
      "page.inbox": { keys: "g i", label: "Inbox", scope: "page" },
      "nav.docs": { keys: "g d", label: "Docs" },
    });
    const engine = createKeycaps(local, { platform: "other" });
    const inbox = mock();
    const docs = mock();
    engine.on("page.inbox", inbox);
    engine.on("nav.docs", docs);
    engine.pushScope("page");
    engine.handle(keyEvent({ key: "g" }));
    engine.handle(keyEvent({ key: "d" }));
    engine.handle(keyEvent({ key: "g" }));
    engine.handle(keyEvent({ key: "i" }));
    expect(docs).toHaveBeenCalledTimes(1);
    expect(inbox).toHaveBeenCalledTimes(1);
  });

  test("a sequence in progress in a higher scope beats a single key below", () => {
    const local = defineShortcuts({
      "modal.go": { keys: "g o", label: "Go", scope: "modal" },
      "global.g": { keys: "g", label: "G" },
    });
    const engine = createKeycaps(local, { platform: "other" });
    const go = mock();
    const g = mock();
    engine.on("modal.go", go);
    engine.on("global.g", g);
    engine.pushScope("modal");
    engine.handle(keyEvent({ key: "g" }));
    engine.handle(keyEvent({ key: "o" }));
    expect(go).toHaveBeenCalledTimes(1);
    expect(g).not.toHaveBeenCalled();
  });

  test("focus moving into an input resets the sequence", () => {
    const { engine, press } = setup();
    const fn = mock();
    engine.on("nav.inbox", fn);
    press({ key: "g" });
    press({ key: "i", target: input() });
    press({ key: "i" });
    expect(fn).not.toHaveBeenCalled();
  });
});

describe("scopes", () => {
  test("scoped shortcuts only fire while the scope is active", () => {
    const { engine, press } = setup();
    engine.on("issue.assign", () => {});
    expect(press({ key: "i" }).fired).toBe(false);
    const pop = engine.pushScope("issue");
    expect(press({ key: "i" }).fired).toBe(true);
    pop();
    expect(press({ key: "i" }).fired).toBe(false);
  });

  test("an exclusive scope blocks global but not '*'", () => {
    const { engine, press } = setup();
    engine.on("issue.create", () => {});
    engine.on("help.open", () => {});
    engine.on("modal.submit", () => {});
    engine.pushScope("modal", { exclusive: true });
    expect(press({ key: "c" }).fired).toBe(false);
    expect(press({ key: "?", shift: true }).fired).toBe(true);
    expect(press({ key: "Enter", ctrl: true }).fired).toBe(true);
  });

  test("the same scope pushed twice stays active until both are removed", () => {
    const { engine, press } = setup();
    engine.on("issue.assign", () => {});
    const a = engine.pushScope("issue");
    const b = engine.pushScope("issue");
    a();
    expect(press({ key: "i" }).fired).toBe(true);
    b();
    expect(press({ key: "i" }).fired).toBe(false);
  });

  test("a higher scope wins over a lower one with the same keys", () => {
    const local = defineShortcuts({
      "page.close": { keys: "escape", label: "Close page" },
      "modal.close": { keys: "escape", label: "Close modal", scope: "modal" },
    });
    const engine = createKeycaps(local, { platform: "other" });
    const page = mock();
    const modal = mock();
    engine.on("page.close", page);
    engine.on("modal.close", modal);
    engine.pushScope("modal");
    engine.handle(keyEvent({ key: "Escape" }));
    expect(modal).toHaveBeenCalledTimes(1);
    expect(page).not.toHaveBeenCalled();
  });

  test("scopes pushed in one tick are ordered parent below child", async () => {
    const local = defineShortcuts({
      "page.x": { keys: "x", label: "Page", scope: "page" },
      "modal.x": { keys: "x", label: "Modal", scope: "modal" },
    });
    const engine = createKeycaps(local, { platform: "other" });
    const page = mock();
    const modal = mock();
    engine.on("page.x", page);
    engine.on("modal.x", modal);
    // A component tree mounts children first: the modal's effect runs before the page's.
    engine.pushScope("modal");
    engine.pushScope("page");
    engine.handle(keyEvent({ key: "x" }));
    expect(modal).toHaveBeenCalledTimes(1);

    // A scope pushed later (the user opens something) goes on top.
    await Promise.resolve();
    engine.pushScope("page");
    engine.handle(keyEvent({ key: "x" }));
    expect(page).toHaveBeenCalledTimes(1);
  });
});

describe("singleKeyShortcuts: false (WCAG 2.1.4)", () => {
  test("turns off character-key shortcuts and sequences, keeps modifier and named keys", () => {
    const local = defineShortcuts({
      a: { keys: "c", label: "a" },
      b: { keys: "g i", label: "b" },
      c: { keys: "mod+k", label: "c" },
      d: { keys: "escape", label: "d" },
      e: { keys: "shift+c", label: "e" },
      f: { keys: "space", label: "f" },
    });
    const engine = createKeycaps(local, { platform: "other", singleKeyShortcuts: false });
    for (const id of Object.keys(local)) engine.on(id, () => {});
    const press = (p: Press) => engine.handle(keyEvent(p));
    expect(press({ key: "c" })).toBe(false);
    expect(press({ key: "g" }) || press({ key: "i" })).toBe(false);
    expect(press({ key: "C", shift: true })).toBe(false);
    expect(press({ key: " ", code: "Space" })).toBe(false);
    expect(press({ key: "k", ctrl: true })).toBe(true);
    expect(press({ key: "Escape" })).toBe(true);
    engine.setOptions({ singleKeyShortcuts: true });
    expect(press({ key: "c" })).toBe(true);
  });
});

describe("attach", () => {
  test("listens on the target and detaches", () => {
    const { engine } = setup();
    const fn = mock();
    engine.on("issue.create", fn);
    const detach = engine.attach(window);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "c", code: "KeyC" }));
    detach();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "c", code: "KeyC" }));
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe("findConflicts", () => {
  test("same keys in the same scope", () => {
    const messages = findConflicts({
      a: { keys: "mod+k", label: "a" },
      b: { keys: "ctrl+k", label: "b" },
    });
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("on Windows and Linux");
  });

  test("same keys in different scopes are fine", () => {
    expect(
      findConflicts({
        a: { keys: "escape", label: "a" },
        b: { keys: "escape", label: "b", scope: "modal" },
      }),
    ).toEqual([]);
  });

  test("alternatives of one shortcut that resolve to the same keys are fine", () => {
    expect(findConflicts({ a: { keys: ["mod+enter", "ctrl+enter"], label: "a" } })).toEqual([]);
  });

  test("a key that starts a sequence", () => {
    const [message] = findConflicts({
      a: { keys: "g", label: "a" },
      b: { keys: "g i", label: "b" },
    });
    expect(message).toContain("can never fire");
  });

  test("shift with a symbol, and browser-reserved keys", () => {
    const messages = findConflicts({
      a: { keys: "shift+/", label: "a" },
      b: { keys: "mod+w", label: "b" },
    });
    expect(messages.some((m) => m.includes('"?" instead of "shift+/"'))).toBe(true);
    expect(messages.some((m) => m.includes("reserves on Mac"))).toBe(true);
  });

  test("a key name that does not exist", () => {
    const messages = findConflicts({ a: { keys: "mod+entr", label: "a" } });
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain('"entr" is not a known key name');
    const fine = ["f12", "ö", "arrowup", "mod++", "mediaplaypause", "pagedown"];
    expect(findConflicts({ a: { keys: fine, label: "a" } })).toEqual([]);
  });

  test("createKeycaps warns once per message in development", () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {});
    const conflicting = { a: { keys: "q", label: "a" }, b: { keys: "q", label: "b" } };
    createKeycaps(conflicting, { platform: "other" });
    createKeycaps(conflicting, { platform: "other" });
    expect(warn).toHaveBeenCalledTimes(2); // one message per platform, not repeated
    warn.mockRestore();
  });
});
