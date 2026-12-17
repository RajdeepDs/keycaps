import { afterEach, describe, expect, mock, test } from "bun:test";
import { defineShortcuts } from "@keycaps/core";
import { act, type ReactNode, StrictMode, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import {
  PlatformScript,
  ShortcutProvider,
  usePlatform,
  useScope,
  useShortcut,
  useShortcuts,
} from "../src/index.js";

const shortcuts = defineShortcuts({
  "issue.create": { keys: "c", label: "Create issue", group: "Issues" },
  "modal.x": { keys: "x", label: "Modal x", scope: "modal" },
  "page.x": { keys: "x", label: "Page x", scope: "page" },
  "help.open": { keys: ["?", "shift+h"], label: "Help", hidden: true },
});

let root: Root | null = null;
let container: HTMLElement | null = null;

function render(ui: ReactNode) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root?.render(<StrictMode>{ui}</StrictMode>));
}

function press(key: string) {
  act(() => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  });
}

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  document.documentElement.removeAttribute("data-platform");
});

describe("useShortcut", () => {
  test("calls the latest handler without registering again", () => {
    const calls: number[] = [];
    let increment = () => {};
    function Counter() {
      const [count, setCount] = useState(0);
      increment = () => setCount((c) => c + 1);
      useShortcut("issue.create", () => calls.push(count));
      return null;
    }
    render(
      <ShortcutProvider shortcuts={shortcuts}>
        <Counter />
      </ShortcutProvider>,
    );
    press("c");
    act(() => increment());
    press("c");
    expect(calls).toEqual([0, 1]);
  });

  test("enabled: false turns the handler off", () => {
    const fn = mock();
    function Comp({ enabled }: { enabled: boolean }) {
      useShortcut("issue.create", fn, { enabled });
      return null;
    }
    render(
      <ShortcutProvider shortcuts={shortcuts}>
        <Comp enabled={false} />
      </ShortcutProvider>,
    );
    press("c");
    expect(fn).not.toHaveBeenCalled();
  });

  test("stops on unmount", () => {
    const fn = mock();
    let hide = () => {};
    function Comp() {
      useShortcut("issue.create", fn);
      return null;
    }
    function App() {
      const [shown, setShown] = useState(true);
      hide = () => setShown(false);
      return <ShortcutProvider shortcuts={shortcuts}>{shown && <Comp />}</ShortcutProvider>;
    }
    render(<App />);
    act(() => hide());
    press("c");
    expect(fn).not.toHaveBeenCalled();
  });

  test("throws outside the provider", () => {
    function Comp() {
      useShortcut("issue.create", () => {});
      return null;
    }
    const original = console.error;
    console.error = () => {};
    try {
      container = document.createElement("div");
      root = createRoot(container);
      expect(() => act(() => root?.render(<Comp />))).toThrow("inside <ShortcutProvider>");
    } finally {
      console.error = original;
    }
  });
});

describe("useScope", () => {
  test("a nested scope mounted with its parent stays on top, also in StrictMode", () => {
    const page = mock();
    const modal = mock();
    function Modal() {
      useScope("modal", { exclusive: true });
      useShortcut("modal.x", modal);
      return null;
    }
    function Page() {
      useScope("page");
      useShortcut("page.x", page);
      useShortcut("issue.create", page);
      return <Modal />;
    }
    render(
      <ShortcutProvider shortcuts={shortcuts}>
        <Page />
      </ShortcutProvider>,
    );
    press("x");
    press("c"); // blocked by the exclusive modal scope
    expect(modal).toHaveBeenCalledTimes(1);
    expect(page).not.toHaveBeenCalled();
  });
});

describe("useShortcuts", () => {
  test("lists every shortcut with its keys as an array", () => {
    let list: ReturnType<typeof useShortcuts> = [];
    function Comp() {
      list = useShortcuts();
      return null;
    }
    render(
      <ShortcutProvider shortcuts={shortcuts}>
        <Comp />
      </ShortcutProvider>,
    );
    expect(list.map((s) => s.id)).toEqual(["issue.create", "modal.x", "page.x", "help.open"]);
    expect(list[3]?.keys).toEqual(["?", "shift+h"]);
  });
});

describe("platform", () => {
  test("the provider sets data-platform when PlatformScript did not", () => {
    render(<ShortcutProvider shortcuts={shortcuts} />);
    expect(document.documentElement.getAttribute("data-platform")).toMatch(/^(mac|other)$/);
  });

  test("usePlatform is null on the server", () => {
    function Comp() {
      return <span>{usePlatform() ?? "unknown"}</span>;
    }
    expect(renderToString(<Comp />)).toBe("<span>unknown</span>");
  });

  test("PlatformScript renders an inline script with the nonce", () => {
    const html = renderToString(<PlatformScript nonce="abc" />);
    expect(html).toStartWith('<script nonce="abc">');
    expect(html).toContain("data-platform");
  });

  test("the platform script sets the attribute", () => {
    const html = renderToString(<PlatformScript />);
    const code = html.replace(/^<script[^>]*>/, "").replace(/<\/script>$/, "");
    new Function(code)();
    expect(document.documentElement.getAttribute("data-platform")).toMatch(/^(mac|other)$/);
  });
});
