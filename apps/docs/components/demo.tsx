"use client";

import { type ShortcutId, useScope, useShortcut } from "@keycaps/react";
import { CheckCircle2, Circle, CircleDot, Plus } from "lucide-react";
import { type FormEvent, type RefObject, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ShortcutKbd } from "@/components/ui/shortcut-kbd";
import { ShortcutTooltip } from "@/components/ui/shortcut-tooltip";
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
  progress: <CircleDot className="size-4 text-amber-500" aria-hidden />,
  done: <CheckCircle2 className="size-4 text-emerald-500" aria-hidden />,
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
    setLog((l) => [{ n: counter.current, id, label }, ...l].slice(0, 5));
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

  return (
    <div ref={ref} className="grid gap-4 lg:grid-cols-[1fr_17rem]">
      <section
        aria-label="Demo issue tracker"
        className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm"
      >
        <header className="flex items-center justify-between gap-2 border-b px-3 py-2">
          <nav aria-label="Views" className="flex gap-1">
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

        <ul aria-label="Issues" className="divide-y">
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
                  "relative flex items-center gap-3 px-4 py-2.5 text-sm transition-colors duration-100",
                  active && "bg-accent",
                )}
                onPointerDown={() => setSelected(index)}
              >
                {active && (
                  <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-primary" />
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

        <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t px-4 py-2.5 text-muted-foreground text-xs">
          <Hint id="issue.next" text="Next" />
          <Hint id="issue.assign" text="Assign to me" />
          <Hint id="issue.done" text="Done" />
        </footer>
      </section>

      <aside aria-label="Shortcut log" className="rounded-xl border bg-card p-4 text-sm shadow-sm">
        <h3 className="mb-3 font-medium text-muted-foreground text-xs uppercase tracking-wide">
          Fired shortcuts
        </h3>
        <ol aria-live="polite" className="space-y-2">
          {log.length === 0 && (
            <li className="text-muted-foreground">
              Press <ShortcutKbd id="issue.create" />, <ShortcutKbd id="issue.next" /> or{" "}
              <ShortcutKbd id="view.mine" />. Hold <HoldKey /> to see every shortcut on screen.
            </li>
          )}
          {log.map((entry) => (
            <li
              key={entry.n}
              className="fade-in-0 slide-in-from-top-1 animate-in duration-200 motion-reduce:animate-none"
            >
              <code className="font-mono text-xs">{entry.id}</code>
              <span className="block text-muted-foreground text-xs">{entry.label}</span>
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

function Hint({ id, text }: { id: ShortcutId; text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <ShortcutKbd id={id} /> {text}
    </span>
  );
}

/** The key <ShortcutReveal /> listens for: Alt, which Mac keyboards label Option. */
function HoldKey() {
  return (
    <kbd className="rounded-sm border bg-muted px-1 font-medium font-sans text-muted-foreground text-xs">
      <span className="[html[data-platform=mac]_&]:hidden">Alt</span>
      <span className="[html:not([data-platform=mac])_&]:hidden">⌥ Option</span>
    </kbd>
  );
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
