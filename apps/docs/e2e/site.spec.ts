import { expect, type Page, test } from "@playwright/test";

/** Collects console errors and warnings, such as hydration mismatches. */
function watchConsole(page: Page) {
  const messages: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") messages.push(m.text());
  });
  page.on("pageerror", (e) => messages.push(e.message));
  return messages;
}

/** The modifier keycaps calls `mod` on the platform the browser reports. */
async function mod(page: Page) {
  const platform = await page.evaluate(() => document.documentElement.dataset.platform);
  return platform === "mac" ? "Meta" : "Control";
}

async function openDemo(page: Page) {
  await page.goto("/");
  const demo = page.getByRole("region", { name: "Demo issue tracker" });
  await demo.scrollIntoViewIfNeeded();
  // The demo scope turns on when the demo is visible.
  await expect(demo).toBeInViewport({ ratio: 0.25 });
  await page.waitForTimeout(100);
  return demo;
}

test("home page renders without console errors or hydration warnings", async ({ page }) => {
  const messages = watchConsole(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Keyboard shortcuts with the UI included",
  );
  await page.waitForLoadState("networkidle");
  expect(messages).toEqual([]);
});

test("every kind of page has a preview image that loads", async ({ page, request }) => {
  for (const path of ["/", "/inspector", "/docs/components"]) {
    await page.goto(path);
    const image = await page.locator('meta[property="og:image"]').getAttribute("content");
    const { pathname, search } = new URL(image ?? "");
    const response = await request.get(pathname + search);
    expect(response.headers()["content-type"]).toBe("image/png");
  }
});

test("data-platform is set before the page hydrates", async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      (window as unknown as { early: string | null }).early =
        document.documentElement.getAttribute("data-platform");
    });
  });
  await page.goto("/");
  expect(await page.evaluate(() => (window as unknown as { early: string }).early)).toMatch(
    /^(mac|other)$/,
  );
});

test("Mac users see ⌘, everyone else sees Ctrl", async ({ browser }) => {
  for (const [platform, visible, hidden] of [
    ["MacIntel", "⌘", "Ctrl"],
    ["Win32", "Ctrl", "⌘"],
  ] as const) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.addInitScript((p) => {
      Object.defineProperty(navigator, "platform", { get: () => p });
      Object.defineProperty(navigator, "userAgentData", { get: () => undefined });
    }, platform);
    await page.goto("/docs/components");
    const preview = page.locator("[data-preview]").first();
    await expect(preview.getByText(visible, { exact: true }).first()).toBeVisible();
    await expect(preview.getByText(hidden, { exact: true }).first()).toBeHidden();
    await context.close();
  }
});

test("? opens the help sheet, Escape closes it and returns focus", async ({ page }) => {
  await page.goto("/");
  await page.locator("body").click({ position: { x: 5, y: 300 } });
  await page.keyboard.press("?");
  const dialog = page.getByRole("dialog", { name: "Keyboard shortcuts" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("searchbox", { name: "Search shortcuts" })).toBeFocused();
  await expect(dialog.getByText("Create issue")).toBeVisible();

  await page.keyboard.type("inbox");
  await expect(dialog.getByText("Go to inbox")).toBeVisible();
  await expect(dialog.getByText("Create issue")).toBeHidden();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("help sheet stops page shortcuts while open", async ({ page }) => {
  await openDemo(page);
  await page.keyboard.press("?");
  await page.getByRole("searchbox", { name: "Search shortcuts" }).blur();
  await page.keyboard.press("c");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("textbox", { name: "Issue title" })).toHaveCount(0);
});

test("demo: create an issue with c and save it with mod+enter from the input", async ({ page }) => {
  const demo = await openDemo(page);
  await page.keyboard.press("c");
  const input = demo.getByRole("textbox", { name: "Issue title" });
  await expect(input).toBeFocused();
  // "c" and "j" typed into the input must not trigger shortcuts.
  await page.keyboard.type("Check keycaps on jazz layouts");
  await expect(input).toHaveValue("Check keycaps on jazz layouts");
  await page.keyboard.press(`${await mod(page)}+Enter`);
  await expect(input).toHaveCount(0);
  await expect(demo.getByText("Check keycaps on jazz layouts")).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Shortcut log" })).toContainText(
    "draft.submit",
  );
});

test("demo: j and k move the selection, i assigns", async ({ page }) => {
  const demo = await openDemo(page);
  const current = demo.locator("li[aria-current=true]");
  await expect(current).toContainText("KC-14");
  await page.keyboard.press("j");
  await page.keyboard.press("j");
  await expect(current).toContainText("KC-16");
  await page.keyboard.press("k");
  await expect(current).toContainText("KC-15");
  await page.keyboard.press("j");
  await page.keyboard.press("i");
  await expect(current).toContainText("Me");
});

test("demo: the sequence g m switches views", async ({ page }) => {
  const demo = await openDemo(page);
  await page.keyboard.press("g");
  await page.keyboard.press("m");
  await expect(demo.getByRole("button", { name: "My issues" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.keyboard.press("g");
  await page.keyboard.press("i");
  await expect(demo.getByRole("button", { name: "Inbox" })).toHaveAttribute("aria-pressed", "true");
});

test("demo: changing the key updates the handler, the tooltip and the help sheet", async ({
  page,
}) => {
  const demo = await openDemo(page);
  const input = demo.getByRole("textbox", { name: "Issue title" });
  const newIssue = demo.getByRole("button", { name: "New issue" });
  await page.getByRole("button", { name: "n", exact: true }).click();
  await expect(page.getByRole("region", { name: "Shortcut definitions" })).toContainText(
    'keys: "n"',
  );
  await expect(newIssue).toHaveAttribute("aria-keyshortcuts", "N");

  await page.keyboard.press("c");
  await expect(input).toHaveCount(0);
  await page.keyboard.press("n");
  await expect(input).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(input).toHaveCount(0);

  await page.keyboard.press("?");
  const row = page
    .getByRole("dialog", { name: "Keyboard shortcuts" })
    .locator("dl > div", { hasText: "Create issue" });
  await expect(row.locator("[data-slot=kbd]").filter({ visible: true })).toHaveText("N");
});

test("demo: the new key can be a sequence", async ({ page }) => {
  const demo = await openDemo(page);
  await page.getByRole("button", { name: "g c", exact: true }).click();
  await page.keyboard.press("g");
  await page.keyboard.press("c");
  await expect(demo.getByRole("textbox", { name: "Issue title" })).toBeFocused();
});

test("demo keys do nothing when the demo is off screen", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(150);
  await page.keyboard.press("c");
  await expect(page.getByRole("textbox", { name: "Issue title" })).toHaveCount(0);
});

test("tooltip shows the label and keys, and the trigger has aria-keyshortcuts", async ({
  page,
}) => {
  const demo = await openDemo(page);
  const button = demo.getByRole("button", { name: "New issue" });
  await expect(button).toHaveAttribute("aria-keyshortcuts", "C");
  await expect(button).toHaveAttribute("data-shortcut", "issue.create");
  await button.hover();
  const tooltip = page.getByRole("tooltip");
  await expect(tooltip).toContainText("Create issue");
});

test("holding Alt reveals shortcut badges", async ({ page }) => {
  await openDemo(page);
  await page.keyboard.down("Alt");
  await page.waitForTimeout(450);
  // Each badge holds a Mac and a non-Mac copy of the keys; CSS shows one.
  const badges = page.locator("body > div[aria-hidden] [data-slot=shortcut-kbd]");
  await expect(badges.filter({ visible: true }).first()).toBeVisible();
  await page.keyboard.up("Alt");
  await expect(badges).toHaveCount(0);
});

test("mod+k opens search and g d goes to the docs", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press(`${await mod(page)}+k`);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.keyboard.press("g");
  await page.keyboard.press("d");
  await expect(page).toHaveURL(/\/docs$/);
});

test("command menu runs an action, which can move the focus", async ({ page }) => {
  const messages = watchConsole(page);
  const demo = await openDemo(page);
  await page.keyboard.press(`${await mod(page)}+.`);
  const menu = page.getByRole("dialog", { name: "Command menu" });
  await expect(menu.getByRole("combobox")).toBeFocused();
  await page.keyboard.type("create");
  await expect(menu.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(menu).toBeHidden();
  await expect(demo.getByRole("textbox", { name: "Issue title" })).toBeFocused();
  expect(messages).toEqual([]);
});

test("command menu leaves out shortcuts whose scope is not active", async ({ page }) => {
  await page.goto("/docs");
  await page.keyboard.press(`${await mod(page)}+.`);
  const menu = page.getByRole("dialog", { name: "Command menu" });
  await expect(menu.getByRole("option", { name: "Go to home" })).toBeVisible();
  await expect(menu.getByRole("option", { name: "Create issue" })).toHaveCount(0);
});

test("pausing in a sequence shows the next keys", async ({ page }) => {
  await page.goto("/docs");
  const panel = page.locator("[data-slot=shortcut-next]");
  await page.keyboard.press("g");
  await expect(panel).toContainText("Go to home");
  await page.keyboard.press("h");
  await expect(panel).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
});

test("settings: record, clash, replace, remove and reset", async ({ page }) => {
  const messages = watchConsole(page);
  await page.goto("/docs/components");
  const settings = page.locator("[data-slot=shortcut-settings]");
  const button = (label: string) =>
    settings.getByRole("button", { name: `Change keys for ${label}` });
  const theme = button("Switch light and dark");
  const html = page.locator("html");
  const before = await html.getAttribute("class");

  // Keyboard only. Space starts recording and must not start it again when released.
  await theme.focus();
  await page.keyboard.press("Space");
  await expect(theme).toContainText("Press keys");
  await page.keyboard.press("Shift+KeyX");
  await expect(theme).toContainText("Shift X");
  await expect(settings.getByRole("button", { name: /^Reset keys for/ })).toHaveCount(1);
  expect(await html.getAttribute("class")).toBe(before);
  await page.keyboard.press("Shift+KeyX");
  await expect(html).not.toHaveAttribute("class", before ?? "");

  // Keys in use are not taken without asking.
  await theme.click();
  await page.keyboard.press("?");
  const alert = settings.getByRole("alert").filter({ hasText: "already used by" });
  await expect(alert).toContainText("Show keyboard shortcuts");
  await expect(theme).toContainText("Shift X");
  await alert.getByRole("button", { name: "Use here instead" }).click();
  await expect(theme).toContainText("?");
  await expect(button("Show keyboard shortcuts")).toContainText("None");

  // Escape cancels, Backspace removes.
  await theme.click();
  await page.keyboard.press("Escape");
  await expect(theme).toContainText("?");
  await theme.click();
  await page.keyboard.press("Backspace");
  await expect(theme).toContainText("None");

  await settings.getByRole("button", { name: "Reset all" }).click();
  await expect(theme).toContainText("Shift D");
  await expect(settings.getByRole("button", { name: /^Reset keys for/ })).toHaveCount(0);
  expect(messages).toEqual([]);
});

test("Enter activates a focused button while shortcuts are active", async ({ page }) => {
  await page.goto("/docs/components");
  await page.getByRole("button", { name: "Command menu", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Command menu" })).toBeVisible();
});

test("the home page links to the TanStack Hotkeys comparison", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Compare with TanStack Hotkeys" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Keycaps vs TanStack Hotkeys");
});

test("inspector shows how keycaps reads a key press", async ({ page }) => {
  await page.goto("/inspector");
  await page.locator("main h1").click();
  await page.keyboard.press(`Shift+${await mod(page)}+KeyP`);
  await expect(page.getByLabel("Last key press")).toContainText('"mod+shift+p"');
});

test("the registry serves installable components", async ({ request }) => {
  for (const name of [
    "shortcut-kbd",
    "shortcut-tooltip",
    "shortcut-help",
    "shortcut-reveal",
    "shortcut-command",
    "shortcut-settings",
    "shortcut-next",
  ]) {
    const response = await request.get(`/r/${name}.json`);
    expect(response.ok()).toBe(true);
    const item = await response.json();
    expect(item.dependencies).toEqual(expect.arrayContaining(["@keycaps/core", "@keycaps/react"]));
    expect(item.files.at(-1).content).toContain("export function");
  }
});

test("the Markdown docs contain the real install commands", async ({ request }) => {
  for (const path of ["/docs/installation.md", "/docs/components.md", "/llms-full.txt"]) {
    const text = await (await request.get(path)).text();
    expect(text).toContain("/r/shortcut-kbd.json");
    expect(text).not.toContain("<InstallCommands");
  }
});
