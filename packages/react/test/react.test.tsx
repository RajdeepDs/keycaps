import { afterEach, describe, expect, mock, test } from "bun:test";
import { defineShortcuts } from "@keycaps/core";
import { act, type ReactNode, StrictMode, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import {
  PlatformScript,
  ShortcutProvider,
  useCustomKeys,
  usePendingShortcuts,
  usePlatform,
  useScope,
  useShortcut,
  useShortcutActions,
  useShortcutRecorder,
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

function press(key: string, init: KeyboardEventInit = {}) {
  act(() => {
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }),
    );
  });
}

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  document.documentElement.removeAttribute("data-platform");
  localStorage.clear();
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

describe("custom keys", () => {
  let api: ReturnType<typeof useCustomKeys>;
  let keys: Record<string, readonly string[]> = {};
  const create = mock();
  function Comp() {
    api = useCustomKeys();
    keys = Object.fromEntries(useShortcuts().map((s) => [s.id, s.keys]));
    useShortcut("issue.create", create);
    return null;
  }

  test("change the handler and the listed keys, and are saved as a diff", () => {
    create.mockClear();
    const onChange = mock();
    render(
      <ShortcutProvider shortcuts={shortcuts} storageKey="keys" onCustomKeysChange={onChange}>
        <Comp />
      </ShortcutProvider>,
    );
    act(() => api.setKeys("issue.create", "n"));
    expect(keys["issue.create"]).toEqual(["n"]);
    press("c");
    expect(create).not.toHaveBeenCalled();
    press("n");
    expect(create).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("keys")).toBe('{"issue.create":"n"}');
    expect(onChange).toHaveBeenLastCalledWith({ "issue.create": "n" });

    // Choosing the default again leaves nothing to save.
    act(() => api.setKeys("issue.create", "c"));
    expect(localStorage.getItem("keys")).toBe("{}");
  });

  test("two changes before a render are both kept, and reset removes them", () => {
    render(
      <ShortcutProvider shortcuts={shortcuts}>
        <Comp />
      </ShortcutProvider>,
    );
    act(() => {
      api.setKeys("issue.create", null);
      api.setKeys("page.x", "y");
    });
    expect(api.customKeys).toEqual({ "issue.create": null, "page.x": "y" });
    expect(keys["issue.create"]).toEqual([]);
    act(() => api.resetKeys("page.x"));
    expect(api.customKeys).toEqual({ "issue.create": null });
    act(() => api.resetKeys());
    expect(api.customKeys).toEqual({});
  });

  test("loads saved keys and survives damaged storage", () => {
    localStorage.setItem("keys", '{"issue.create":"n","page.x":7}');
    render(
      <ShortcutProvider shortcuts={shortcuts} storageKey="keys">
        <Comp />
      </ShortcutProvider>,
    );
    expect(keys["issue.create"]).toEqual(["n"]);
    expect(keys["page.x"]).toEqual(["x"]);
    act(() => root?.unmount());
    localStorage.setItem("keys", "{oops");
    render(
      <ShortcutProvider shortcuts={shortcuts} storageKey="keys">
        <Comp />
      </ShortcutProvider>,
    );
    expect(keys["issue.create"]).toEqual(["c"]);
  });

  test("customKeys as a prop is controlled", () => {
    const onChange = mock();
    render(
      <ShortcutProvider
        shortcuts={shortcuts}
        customKeys={{ "issue.create": "n" }}
        onCustomKeysChange={onChange}
      >
        <Comp />
      </ShortcutProvider>,
    );
    expect(keys["issue.create"]).toEqual(["n"]);
    act(() => api.setKeys("issue.create", "m"));
    expect(onChange).toHaveBeenCalledWith({ "issue.create": "m" });
    expect(keys["issue.create"]).toEqual(["n"]);
  });

  test("a scope opened later stays on top when keys change", async () => {
    const page = mock();
    const modal = mock();
    let open = () => {};
    function Page() {
      useScope("page");
      useShortcut("page.x", page);
      return null;
    }
    function Modal() {
      useScope("modal", { exclusive: true });
      useShortcut("modal.x", modal);
      return null;
    }
    function App() {
      const [shown, setShown] = useState(false);
      open = () => setShown(true);
      return (
        <ShortcutProvider shortcuts={shortcuts}>
          <Comp />
          <Page />
          {shown && <Modal />}
        </ShortcutProvider>
      );
    }
    render(<App />);
    await Promise.resolve();
    act(() => open());
    act(() => api.setKeys("issue.create", "n"));
    press("x");
    expect(modal).toHaveBeenCalledTimes(1);
    expect(page).not.toHaveBeenCalled();
  });
});

describe("useShortcutActions and usePendingShortcuts", () => {
  test("list what can run now and run it", () => {
    const create = mock();
    let ids: string[] = [];
    let run = () => false;
    function Handler() {
      useShortcut("issue.create", create);
      useShortcut("page.x", () => {}); // its scope is not active
      return null;
    }
    function Palette() {
      const actions = useShortcutActions();
      ids = actions.map((a) => a.id);
      run = actions[0]?.run ?? run;
      return null;
    }
    render(
      <ShortcutProvider shortcuts={shortcuts}>
        <Palette />
        <Handler />
      </ShortcutProvider>,
    );
    expect(ids).toEqual(["issue.create"]);
    expect(run()).toBe(true);
    expect(create).toHaveBeenCalledTimes(1);
  });

  test("the keys left in a sequence", () => {
    const seq = defineShortcuts({
      inbox: { keys: "g i", label: "Inbox" },
      docs: { keys: "g d", label: "Docs" },
    });
    let pending: ReturnType<typeof usePendingShortcuts> = [];
    function Comp() {
      useShortcut("inbox", () => {});
      useShortcut("docs", () => {});
      pending = usePendingShortcuts();
      return null;
    }
    render(
      <ShortcutProvider shortcuts={seq}>
        <Comp />
      </ShortcutProvider>,
    );
    press("g");
    expect(pending.map((p) => [p.id, p.keys])).toEqual([
      ["inbox", "i"],
      ["docs", "d"],
    ]);
    press("d");
    expect(pending).toEqual([]);
  });
});

describe("useShortcutRecorder", () => {
  const recorded = mock();
  const create = mock();
  let recorder: ReturnType<typeof useShortcutRecorder>;
  function Comp() {
    useShortcut("issue.create", create);
    recorder = useShortcutRecorder(recorded);
    return null;
  }
  function start() {
    recorded.mockClear();
    create.mockClear();
    render(
      <ShortcutProvider shortcuts={shortcuts}>
        <Comp />
      </ShortcutProvider>,
    );
    act(() => recorder.start());
  }

  test("a chord finishes at once and no shortcut fires", () => {
    start();
    press("Control", { ctrlKey: true });
    press("k", { ctrlKey: true });
    expect(recorded.mock.calls).toEqual([["mod+k"]]);
    expect(recorder.recording).toBe(false);
  });

  test("a sequence finishes after a pause", async () => {
    start();
    press("c");
    expect(create).not.toHaveBeenCalled();
    press("i");
    expect(recorder.keys).toBe("c i");
    await act(() => Bun.sleep(900));
    expect(recorded.mock.calls).toEqual([["c i"]]);
  });

  test("Escape and Tab cancel, Backspace removes", () => {
    start();
    press("Escape");
    expect(recorder.recording).toBe(false);
    act(() => recorder.start());
    press("Tab");
    expect(recorder.recording).toBe(false);
    expect(recorded).not.toHaveBeenCalled();
    act(() => recorder.start());
    press("Backspace");
    expect(recorded.mock.calls).toEqual([[null]]);
    press("c");
    expect(create).toHaveBeenCalledTimes(1);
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
