import Link from "next/link";
import { CopyCommand } from "@/components/copy-command";
import { Demo } from "@/components/demo";
import { HomeHints } from "@/components/home-hints";
import { Button } from "@/components/ui/button";
import { githubUrl } from "@/lib/shared";

const BEFORE = `useHotkeys("c", openCreateIssue);

<Tooltip content={<>Create issue <kbd>C</kbd></>}>…</Tooltip>
<MenuItem>Create issue <kbd>C</kbd></MenuItem>

const help = [{ label: "Create issue", keys: ["C"] }, /* …80 more */];`;

const AFTER = `// shortcuts.ts — the only place keys are written
export const shortcuts = defineShortcuts({
  "issue.create": { keys: "c", label: "Create issue", group: "Issues" },
});

// anywhere
useShortcut("issue.create", openCreateIssue);
<ShortcutTooltip id="issue.create"><Button>New issue</Button></ShortcutTooltip>
<ShortcutHelp id="help.open" />`;

const FEATURES = [
  ["Typed IDs", "Autocomplete for every shortcut ID. A typo is a type error."],
  [
    "Right keys per platform",
    "⌘ K on Mac, Ctrl K on Windows and Linux. Server-rendered without a flicker.",
  ],
  [
    "Every keyboard layout",
    "AZERTY, QWERTZ, Dvorak, Russian, Hindi and Mac Option keys match what users expect.",
  ],
  [
    "Scopes and sequences",
    "Modal keys win while the modal is open. Linear-style sequences like G then I.",
  ],
  ["Safe while typing", "Keys never fire in inputs or during IME composition unless you allow it."],
  [
    "Conflict warnings",
    "Development warns about shared keys, sequence clashes and browser-reserved keys.",
  ],
  [
    "Accessible",
    "aria-keyshortcuts, spoken labels, a real dialog, and a switch for single-key shortcuts (WCAG 2.1.4).",
  ],
  ["Small", "The core is under 3 KB gzipped, with zero dependencies."],
] as const;

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pt-16 pb-24 sm:px-6 sm:pt-24">
      <section className="max-w-3xl">
        <h1 className="text-balance font-semibold text-4xl tracking-tight sm:text-5xl">
          Define each keyboard shortcut once. Use it everywhere.
        </h1>
        <p className="mt-5 max-w-2xl text-pretty text-lg text-muted-foreground">
          keycaps is a typed keyboard shortcut system for React. Handlers, key labels, tooltips and
          the help sheet all read from one definition, so they can never disagree.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="sm:w-96">
            <CopyCommand command="npm install @keycaps/core @keycaps/react" />
          </div>
          <div className="flex gap-2">
            <Button asChild size="lg">
              <Link href="/docs">Get started</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href={githubUrl}>GitHub</a>
            </Button>
          </div>
        </div>
        <HomeHints />
      </section>

      <section aria-labelledby="demo-title" className="mt-16">
        <h2 id="demo-title" className="sr-only">
          Live demo
        </h2>
        <Demo />
      </section>

      <section aria-labelledby="why-title" className="mt-24">
        <h2 id="why-title" className="font-semibold text-2xl tracking-tight">
          Shortcuts drift when they live in four places
        </h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Change a key in the handler and the tooltip, the menu and the help sheet still show the
          old one. Two actions quietly share a key. Every label re-implements ⌘ versus Ctrl.
        </p>
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <Code title="Before: four copies of one key" code={BEFORE} />
          <Code title="After: one definition" code={AFTER} />
        </div>
      </section>

      <section aria-labelledby="features-title" className="mt-24">
        <h2 id="features-title" className="font-semibold text-2xl tracking-tight">
          The details are handled
        </h2>
        <dl className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
          {FEATURES.map(([title, text]) => (
            <div key={title} className="border-t pt-4">
              <dt className="font-medium">{title}</dt>
              <dd className="mt-1 text-muted-foreground text-sm">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}

function Code({ title, code }: { title: string; code: string }) {
  return (
    <figure className="overflow-hidden rounded-xl border bg-card">
      <figcaption className="border-b px-4 py-2 text-muted-foreground text-xs">{title}</figcaption>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed">
        <code>{code}</code>
      </pre>
    </figure>
  );
}
