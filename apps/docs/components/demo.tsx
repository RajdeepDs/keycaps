"use client";

import {
  type ShortcutId,
  useCustomKeys,
  useScope,
  useShortcut,
  useShortcuts,
} from "@keycaps/react";
import { CheckCircle2, Circle, CircleDot, Plus } from "lucide-react";
import { type FormEvent, type RefObject, useEffect, useRef, useState } from "react";
import { HoldKey } from "@/components/mdx-examples";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ShortcutKbd } from "@/components/ui/shortcut-kbd";
import { ShortcutTooltip } from "@/components/ui/shortcut-tooltip";
import { shortcuts } from "@/lib/shortcuts";
import { cn } from "@/lib/utils";

interface Issue {
  key: string;
  title: string;
  status: "todo" | "progress" | "done";
  assignee: string | null;
  mine: boolean;
}

const INITIAL: Issue[] = [
  {
    key: "KC-14",
    title: "Show ⌘ on Mac and Ctrl on Windows",
    status: "done",
    assignee: "AM",
    mine: false,
  },
  {
    key: "KC-15",
    title: "Ignore shortcuts during IME composition",
    status: "progress",
    assignee: "You",
    mine: true,
  },
  {
    key: "KC-16",
    title: "Warn when two shortcuts share keys",
    status: "todo",
    assignee: null,
    mine: false,
  },
  {
    key: "KC-17",
    title: "Match AZERTY and Russian layouts",
    status: "todo",
    assignee: "JL",
    mine: false,
  },
  {
    key: "KC-18",
    title: "Help sheet with focus management",
    status: "todo",
    assignee: null,
    mine: false,
  },
];

interface LogEntry {
  n: number;
  id: ShortcutId;
  label: string;
}

const STATUS_ICON = {
  todo: <Circle className="size-4 text-muted-foreground" aria-hidden />,
  progress: <CircleDot className="size-4 text-foreground" aria-hidden />,
  done: <CheckCircle2 className="size-4 text-muted-foreground" aria-hidden />,
};

/** A small issue tracker driven entirely by keycaps. */
export function Demo() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  // Demo keys work only while the demo is on screen, so "c" does nothing further down the page.
  useScope("demo", { enabled: inView });

  const [issues, setIssues] = useState(INITIAL);
  const [view, setView] = useState<"inbox" | "mine">("inbox");
  const [selected, setSelected] = useState(0);
  const [drafting, setDrafting] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([]);
  const counter = useRef(0);

  const visible = view === "inbox" ? issues : issues.filter((i) => i.mine);
  const current = visible[Math.min(selected, visible.length - 1)];

  const record = (id: ShortcutId, label: string) => {
    counter.current += 1;
    setLog((l) => [{ n: counter.current, id, label }, ...l].slice(0, 3));
  };

  const update = (key: string | undefined, change: (issue: Issue) => Issue) =>
    setIssues((list) => list.map((i) => (i.key === key ? change(i) : i)));

  useShortcut("issue.create", () => {
    setDrafting(true);
    record("issue.create", "Opened the new issue form");
  });
  useShortcut("issue.next", () => {
    setSelected((s) => Math.min(s + 1, visible.length - 1));
    record("issue.next", "Moved down");
  });
  useShortcut("issue.prev", () => {
    setSelected((s) => Math.max(s - 1, 0));
    record("issue.prev", "Moved up");
  });
  useShortcut("issue.assign", () => {
    update(current?.key, (i) => ({ ...i, assignee: "You", mine: true }));
    record("issue.assign", `Assigned ${current?.key} to you`);
  });
  useShortcut("issue.done", () => {
    update(current?.key, (i) => ({ ...i, status: i.status === "done" ? "todo" : "done" }));
    record("issue.done", `Toggled ${current?.key}`);
  });
  useShortcut("view.inbox", () => {
    setView("inbox");
    setSelected(0);
    record("view.inbox", "Showed the inbox");
  });
  useShortcut("view.mine", () => {
    setView("mine");
    setSelected(0);
    record("view.mine", "Showed my issues");
  });

  const create = (title: string) => {
    const key = `KC-${19 + issues.length - INITIAL.length}`;
    setIssues((list) => [{ key, title, status: "todo", assignee: "You", mine: true }, ...list]);
    setSelected(0);
    setDrafting(false);
    record("draft.submit", `Created ${key}`);
  };

  const fired = log[0];

  return (
    <div
      ref={ref}
      className="grid overflow-hidden rounded-xl border bg-card text-card-foreground lg:grid-cols-[26rem_1fr]"
    >
      <Definitions fired={fired} />

      <section
        aria-label="Demo issue tracker"
        className="flex min-w-0 flex-col border-t lg:border-t-0 lg:border-l"
      >
        <header className="flex h-11 items-center justify-between gap-2 border-b px-3">
          <nav aria-label="Views" className="flex gap-4">
            {(["inbox", "mine"] as const).map((v) => (
              <ShortcutTooltip key={v} id={v === "inbox" ? "view.inbox" : "view.mine"}>
                <Button
                  variant={view === v ? "secondary" : "ghost"}
                  size="sm"
                  aria-pressed={view === v}
                  onClick={() => {
                    setView(v);
                    setSelected(0);
                  }}
                >
                  {v === "inbox" ? "Inbox" : "My issues"}
                </Button>
              </ShortcutTooltip>
            ))}
          </nav>
          <ShortcutTooltip id="issue.create">
            <Button size="sm" onClick={() => setDrafting(true)}>
              <Plus aria-hidden />
              New issue
            </Button>
          </ShortcutTooltip>
        </header>

        {drafting && <Draft onSave={create} onCancel={() => setDrafting(false)} />}

        <ul aria-label="Issues" className="flex-1 divide-y border-b">
          {visible.length === 0 && (
            <li className="px-4 py-10 text-center text-muted-foreground text-sm">
              Nothing assigned to you. Press <ShortcutKbd id="issue.assign" /> on an issue.
            </li>
          )}
          {visible.map((issue, index) => {
            const active = issue === current;
            return (
              <li
                key={issue.key}
                aria-current={active || undefined}
                className={cn(
                  "relative flex items-center gap-3 px-4 py-3 text-sm",
                  active && "bg-accent",
                )}
                onPointerDown={() => setSelected(index)}
              >
                {active && (
                  <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-signal" />
                )}
                <span className="w-12 shrink-0 font-mono text-muted-foreground text-xs">
                  {issue.key}
                </span>
                {STATUS_ICON[issue.status]}
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate",
                    issue.status === "done" && "text-muted-foreground line-through",
                  )}
                >
                  {issue.title}
                </span>
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full border text-[10px]",
                    issue.assignee === "You"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "text-muted-foreground",
                  )}
                  title={issue.assignee ? `Assigned to ${issue.assignee}` : "Unassigned"}
                >
                  {issue.assignee === "You" ? "Me" : (issue.assignee ?? "–")}
                </span>
              </li>
            );
          })}
        </ul>

        <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-muted-foreground text-xs">
          <Hint id="issue.create" text="New" fired={fired} />
          <Hint id="issue.next" text="Next" fired={fired} />
          <Hint id="issue.assign" text="Assign to me" fired={fired} />
          <Hint id="issue.done" text="Done" fired={fired} />
        </footer>
      </section>

      <aside
        aria-label="Shortcut log"
        className="grid min-h-24 min-w-0 gap-2 border-t p-4 text-xs lg:col-span-2 lg:grid-cols-[24rem_1fr] lg:gap-8"
      >
        <h3 className="text-muted-foreground">Fired shortcuts</h3>
        <ol aria-live="polite" className="space-y-1.5">
          {log.length === 0 && (
            <li className="text-pretty text-muted-foreground leading-5">
              Press <ShortcutKbd id="issue.create" />, <ShortcutKbd id="issue.next" /> or{" "}
              <ShortcutKbd id="view.mine" />. Hold <HoldKey /> to see every shortcut on screen.
            </li>
          )}
          {log.map((entry) => (
            <li key={entry.n} className="flex gap-4">
              <code className="w-24 shrink-0 font-mono">{entry.id}</code>{" "}
              <span className="truncate text-muted-foreground">{entry.label}</span>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}

function Draft({ onSave, onCancel }: { onSave: (title: string) => void; onCancel: () => void }) {
  // Exclusive: while the form is open, list keys like "j" and "c" stop.
  useScope("demo.draft", { exclusive: true });
  const [title, setTitle] = useState("");
  const save = () => {
    if (title.trim()) onSave(title.trim());
  };
  useShortcut("draft.submit", save);

  return (
    <form
      className="flex items-center gap-2 border-b bg-muted/40 px-3 py-2"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        save();
      }}
    >
      <Input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onCancel()}
        placeholder="Issue title"
        aria-label="Issue title"
        className="h-8 bg-background"
      />
      <ShortcutTooltip id="draft.submit">
        <Button type="submit" size="sm" disabled={!title.trim()}>
          Save
        </Button>
      </ShortcutTooltip>
    </form>
  );
}

function Hint({ id, text, fired }: { id: ShortcutId; text: string; fired?: LogEntry }) {
  const hit = fired?.id === id;
  return (
    // A new key restarts the press animation each time the shortcut fires.
    <span
      key={hit ? fired.n : 0}
      data-fired={hit || undefined}
      className="inline-flex items-center gap-1.5"
    >
      <ShortcutKbd id={id} /> {text}
    </span>
  );
}

const KEY_CHOICES = ["c", "n", "g c", "mod+j"];
const LISTED = ["issue.next", "issue.assign", "issue.done", "view.mine"] as const;

/** lib/shortcuts.ts, shortened. The line of a shortcut lights up when it fires. */
function Definitions({ fired }: { fired?: LogEntry }) {
  const { setKeys } = useCustomKeys();
  const current = new Map(useShortcuts().map((s) => [s.id, s.keys]));
  const keys = current.get("issue.create")?.[0] ?? "";
  const create = shortcuts["issue.create"];

  const line = (id: ShortcutId) => ({
    key: `${id}-${fired?.id === id ? fired.n : 0}`,
    "data-fired": fired?.id === id || undefined,
    className: "code-line block px-4",
  });

  const { key: createKey, ...createLine } = line("issue.create");

  return (
    <section aria-label="Shortcut definitions" className="min-w-0">
      <p className="flex h-11 items-center border-b px-4 font-mono text-muted-foreground text-xs">
        lib/shortcuts.ts
      </p>
      <pre className="overflow-x-auto py-3 font-mono text-[13px] text-muted-foreground leading-6">
        <code className="block w-max min-w-full">
          <span className="block px-4">
            <span className="text-foreground">export const shortcuts = defineShortcuts</span>
            {"({"}
          </span>
          <span key={createKey} {...createLine}>
            {"  "}
            <Str>issue.create</Str>
            {": {\n    keys: "}
            <Str>{keys}</Str>
            {",\n    label: "}
            <Str>{create.label}</Str>
            {",\n  },"}
          </span>
          {LISTED.map((id) => {
            const { key, ...props } = line(id);
            const all = current.get(id) ?? [];
            return (
              <span key={key} {...props}>
                {"  "}
                <Str>{id}</Str>
                {": { keys: "}
                {all.length !== 1 && "["}
                {all.map((k, i) => (
                  <span key={k}>
                    {i > 0 && ", "}
                    <Str>{k}</Str>
                  </span>
                ))}
                {all.length !== 1 && "]"}
                {", … },"}
              </span>
            );
          })}
          <span className="block px-4">{"});"}</span>
        </code>
      </pre>
      <fieldset className="flex flex-wrap items-center gap-2 border-t px-4 py-3">
        <legend className="sr-only">Keys for issue.create</legend>
        <span aria-hidden className="mr-1 text-muted-foreground text-xs">
          Keys for <code className="font-mono text-foreground">issue.create</code>
        </span>
        {KEY_CHOICES.map((choice) => (
          <button
            key={choice}
            type="button"
            aria-pressed={keys === choice}
            onClick={() => setKeys("issue.create", choice)}
            className="h-7 rounded-md border px-2 font-mono text-xs transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring aria-pressed:border-signal aria-pressed:bg-signal/10"
          >
            {choice}
          </button>
        ))}
      </fieldset>
    </section>
  );
}

function Str({ children }: { children: string }) {
  return <span className="text-code-string">"{children}"</span>;
}

function useInView(ref: RefObject<HTMLElement | null>) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(!!entry?.isIntersecting), {
      threshold: 0.25,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return inView;
}
