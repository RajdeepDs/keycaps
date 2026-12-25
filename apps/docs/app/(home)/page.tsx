import { ServerCodeBlock } from "fumadocs-ui/components/codeblock.rsc";
import Link from "next/link";
import type { ReactNode } from "react";
import { CopyCommand } from "@/components/copy-command";
import { Demo } from "@/components/demo";
import { HomeHints } from "@/components/home-hints";
import { CommandExample, HelpExample, HoldKey, TooltipExample } from "@/components/mdx-examples";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { ShortcutKbd } from "@/components/ui/shortcut-kbd";
import { githubUrl, installCommands } from "@/lib/shared";

const INSTALL = "npm install @keycaps/core @keycaps/react";

/** One shortcut written by hand in four files. */
const COPIES = [
  ["issue-list.tsx", `useHotkeys("c", openCreateIssue);`],
  ["toolbar.tsx", `<Tooltip content={<>Create issue <kbd>C</kbd></>}>…</Tooltip>`],
  ["issue-menu.tsx", `<MenuItem>Create issue <kbd>C</kbd></MenuItem>`],
  ["help-sheet.tsx", `const help = [{ label: "Create issue", keys: ["C"] }, /* …80 more */];`],
] as const;

const STEPS = [
  {
    title: "Define",
    text: "Keys, label and group live together in one typed object. No other file mentions a key.",
    file: "lib/shortcuts.ts",
    code: `export const shortcuts = defineShortcuts({
  "help.open":    { keys: "?", label: "Keyboard shortcuts", group: "General" },
  "issue.create": { keys: "c", label: "Create issue", group: "Issues" },
});`,
  },
  {
    title: "Handle",
    text: "Attach a handler by ID, in the component that owns the action. IDs autocomplete, and a typo is a type error.",
    file: "issue-list.tsx",
    code: `useShortcut("issue.create", openCreateIssue);

useShortcut("issue.craete", openCreateIssue);
// Type error: not one of your shortcut IDs`,
  },
  {
    title: "Show",
    text: "Tooltips, menus and the help sheet take the same ID and look up the label and keys themselves.",
    file: "toolbar.tsx",
    code: `<Toolbar>
  <ShortcutTooltip id="issue.create">
    <Button>New issue</Button>
  </ShortcutTooltip>
  <MenuItem>Create issue <ShortcutKbd id="issue.create" /></MenuItem>
  <ShortcutHelp id="help.open" />
</Toolbar>`,
  },
];

const CASES = [
  ["Russian, Greek or Hindi layout", "`mod+k` fires from the K key, even when that key types Л."],
  ["AZERTY, QWERTZ or Dvorak", "Matches the letter printed on the key, not its US position."],
  ["Option on a Mac", "`alt+p` still fires, even though the browser reports π."],
  ["AltGr on Windows", "Typing `@` on a German keyboard is a character, not Ctrl + Alt."],
  ["Typing in a field", "Nothing fires in inputs unless that shortcut sets `allowInInput`."],
  ["Japanese, Chinese or Korean input", "Key presses during IME composition are always ignored."],
  ["A modal over a page", "An exclusive scope stops the shortcuts of the page behind it."],
  ["Two actions on one key", "You get a console warning in development, not a bug report."],
  ["Keys the browser keeps", "`mod+w`, `mod+t` and `mod+n` warn before you ship them."],
  ["Server rendering", "⌘ or Ctrl is right on the first paint, with no hydration mismatch."],
  ["Speech input users", "Single-key shortcuts can be turned off, as WCAG 2.1.4 asks."],
] as const;

const COMPONENTS: { name: string; item: string; text: string; preview: ReactNode }[] = [
  {
    name: "ShortcutCommand",
    item: "shortcut-command",
    text: "A command menu with every shortcut that can run now.",
    preview: <CommandExample />,
  },
  {
    name: "ShortcutSettings",
    item: "shortcut-settings",
    text: "Users change, remove and reset their own keys.",
    preview: (
      <Link href="/docs/components#shortcutsettings" className="text-sm underline">
        Try it in the docs
      </Link>
    ),
  },
  {
    name: "ShortcutHelp",
    item: "shortcut-help",
    text: "A searchable dialog with every shortcut, grouped.",
    preview: <HelpExample />,
  },
  {
    name: "ShortcutTooltip",
    item: "shortcut-tooltip",
    text: "Label and keys on hover or focus. Sets aria-keyshortcuts.",
    preview: <TooltipExample />,
  },
  {
    name: "ShortcutNext",
    item: "shortcut-next",
    text: "Pause in a sequence to see which keys can come next.",
    preview: (
      <span className="text-sm">
        Press <Kbd>G</Kbd> and wait
      </span>
    ),
  },
  {
    name: "ShortcutReveal",
    item: "shortcut-reveal",
    text: "Hold a key to label every button on the screen.",
    preview: (
      <span className="text-sm">
        Hold <HoldKey />
      </span>
    ),
  },
  {
    name: "ShortcutKbd",
    item: "shortcut-kbd",
    text: "The keys of a shortcut, for the visitor's platform.",
    preview: <ShortcutKbd id="search.open" />,
  },
];

const CONTAINER = "mx-auto w-full max-w-6xl px-4";
const H2 = "text-balance font-semibold text-2xl tracking-tight sm:text-3xl";
const LEAD = "mt-3 text-pretty text-muted-foreground";

export default function HomePage() {
  return (
    <main className="home">
      <div className={`${CONTAINER} pt-14 pb-20 sm:pt-20`}>
        <section className="grid items-end gap-x-12 gap-y-8 lg:grid-cols-[1fr_26rem]">
          <div>
            <h1 className="text-balance font-semibold text-4xl tracking-tighter sm:text-6xl">
              Keyboard shortcuts with the UI included.
            </h1>
            <p className="mt-5 max-w-xl text-pretty text-lg text-muted-foreground">
              A command menu, help sheet, tooltips and a settings screen for React. Add them with
              the shadcn CLI and own the code. The library behind them is under 6 KB.
            </p>
          </div>
          <div className="min-w-0 space-y-3">
            <CopyCommand command={INSTALL} />
            <div className="flex gap-2">
              <Button asChild size="lg" className="flex-1">
                <Link href="/docs">Read the docs</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="flex-1">
                <a href={githubUrl}>GitHub</a>
              </Button>
            </div>
          </div>
        </section>

        <section aria-labelledby="demo-title" className="mt-14">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
            <h2 id="demo-title" className="font-medium">
              Change the key. Everything follows.
            </h2>
            <HomeHints />
          </div>
          <Demo />
        </section>
      </div>

      <Section id="components">
        <h2 id="components" className={H2}>
          Seven components, ready to use
        </h2>
        <p className={`${LEAD} max-w-2xl`}>
          Each one reads the same shortcut definitions, so they always agree. The shadcn CLI copies
          them into your project. Restyle them, rewrite them, or build your own on the hooks.
        </p>
        <ul className="mt-10 divide-y border-y">
          {COMPONENTS.map(({ name, item, text, preview }) => (
            <li
              key={name}
              className="grid items-center gap-x-8 gap-y-4 py-5 md:grid-cols-2 lg:grid-cols-[1fr_10rem_37rem]"
            >
              <div>
                <h3 className="font-medium font-mono text-sm">{name}</h3>
                <p className="mt-1 text-pretty text-muted-foreground text-sm">{text}</p>
              </div>
              <div className="flex min-h-9 items-center">{preview}</div>
              <div className="min-w-0 md:col-span-2 lg:col-span-1">
                <CopyCommand command={installCommands(item)} className="text-xs" />
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="problem">
        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[1fr_2fr]">
          <div>
            <h2 id="problem" className={H2}>
              One shortcut, written in four places
            </h2>
            <p className={LEAD}>
              Change the handler and the tooltip still shows the old key. So does the menu, and so
              does the help sheet. Nothing fails, so nobody notices.
            </p>
          </div>
          <div className="min-w-0 overflow-hidden rounded-xl border">
            {COPIES.map(([file, code]) => (
              <Code key={file} file={file} code={code} copy />
            ))}
          </div>
        </div>
      </Section>

      <Section id="how">
        <h2 id="how" className={H2}>
          Define it, handle it, show it
        </h2>
        <ol className="mt-10 space-y-10">
          {STEPS.map(({ title, text, file, code }, i) => (
            <li key={title} className="grid gap-x-12 gap-y-4 lg:grid-cols-[1fr_2fr]">
              <div>
                <h3 className="font-medium">
                  <span className="mr-3 font-mono text-muted-foreground">{i + 1}</span>
                  {title}
                </h3>
                <p className="mt-2 text-pretty text-muted-foreground text-sm leading-6">{text}</p>
              </div>
              <div className="min-w-0">
                <Code file={file} code={code} />
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-muted-foreground text-sm lg:ml-[calc((100%-3rem)/3+3rem)]">
          The provider and type registration are a one-time setup.{" "}
          <Link href="/docs/installation" className="text-foreground underline underline-offset-4">
            See the full installation
          </Link>
        </p>
      </Section>

      <Section id="cases">
        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[1fr_2fr]">
          <div>
            <h2 id="cases" className={H2}>
              The keyboard bugs you’d find in production
            </h2>
            <p className={LEAD}>
              They depend on a layout, a platform or an input method you don’t use, so they reach
              you as bug reports. keycaps handles them in the core.
            </p>
            <p className="mt-4 text-sm">
              <Link href="/inspector" className="underline underline-offset-4">
                Test your own keyboard
              </Link>
            </p>
          </div>
          <table className="w-full self-start text-left text-sm">
            <thead className="border-b text-muted-foreground">
              <tr>
                <th scope="col" className="w-2/5 pr-6 pb-3 font-normal">
                  Situation
                </th>
                <th scope="col" className="pb-3 font-normal">
                  What keycaps does
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {CASES.map(([situation, result]) => (
                <tr key={situation} className="align-top">
                  <th scope="row" className="py-3 pr-6 font-medium">
                    {situation}
                  </th>
                  <td className="py-3 text-muted-foreground">
                    {result.split("`").map((part, i) =>
                      i % 2 ? (
                        <code key={part} className="font-mono text-[0.92em] text-foreground">
                          {part}
                        </code>
                      ) : (
                        part
                      ),
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="install">
        <div className="grid items-center gap-x-12 gap-y-6 lg:grid-cols-[1fr_26rem]">
          <div>
            <h2 id="install" className={H2}>
              Under 6 KB, all of it
            </h2>
            <p className={LEAD}>
              That is the core and the React bindings, minified and gzipped, with no other
              dependencies. CI fails if they grow past it. The components are code in your own
              project.
            </p>
            <p className="mt-4 text-sm">
              <Link href="/docs/vs-tanstack-hotkeys" className="underline underline-offset-4">
                Compare with TanStack Hotkeys
              </Link>
            </p>
          </div>
          <div className="min-w-0">
            <CopyCommand command={INSTALL} />
          </div>
        </div>
      </Section>
    </main>
  );
}

function Section({ id, children }: { id: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t">
      <div className={`${CONTAINER} py-16 sm:py-24`}>{children}</div>
    </section>
  );
}

/** Marks each hand-written copy of the key. */
const markKeys = {
  name: "mark-keys",
  span(node: { properties: Record<string, unknown>; children: { type: string }[] }) {
    const child = node.children[0];
    if (child && "value" in child && /^"?c"?$/i.test(String(child.value).trim())) {
      node.properties["data-key-copy"] = "";
      node.properties.style = "--shiki-light:var(--foreground);--shiki-dark:var(--foreground)";
    }
  },
};

function Code({ file, code, copy }: { file: string; code: string; copy?: boolean }) {
  return (
    <ServerCodeBlock
      lang="tsx"
      code={code}
      transformers={copy ? [markKeys] : undefined}
      codeblock={{
        title: file,
        allowCopy: !copy,
        className: copy
          ? "rounded-none border-x-0 border-t-0 shadow-none last:border-b-0"
          : "shadow-none",
      }}
    />
  );
}
