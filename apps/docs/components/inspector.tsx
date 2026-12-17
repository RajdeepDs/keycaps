"use client";

import { bindingFromEvent, eventKey, formatKeys, type Platform } from "@keycaps/core";
import { usePlatform, useScope } from "@keycaps/react";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kbd, KbdGroup } from "@/components/ui/kbd";

interface Snapshot {
  n: number;
  key: string;
  code: string;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
  altGraph: boolean;
  repeat: boolean;
  isComposing: boolean;
  keycapsKey: string | null;
  binding: string | null;
}

export function Inspector() {
  // Exclusive: page shortcuts stop, so every key can be inspected.
  useScope("inspector", { exclusive: true });
  const platform = usePlatform();
  const [events, setEvents] = useState<Snapshot[]>([]);
  const [layout, setLayout] = useState("");
  const [copied, setCopied] = useState(false);
  const layoutId = useId();

  useEffect(() => {
    if (!platform) return;
    let n = 0;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.id === layoutId) return;
      n += 1;
      const snapshot: Snapshot = {
        n,
        key: e.key,
        code: e.code,
        ctrlKey: e.ctrlKey,
        altKey: e.altKey,
        shiftKey: e.shiftKey,
        metaKey: e.metaKey,
        altGraph: e.getModifierState("AltGraph"),
        repeat: e.repeat,
        isComposing: e.isComposing,
        keycapsKey: eventKey(e),
        binding: bindingFromEvent(e, platform),
      };
      setEvents((list) => [snapshot, ...list].slice(0, 12));
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [platform, layoutId]);

  const latest = events.find((e) => e.binding) ?? events[0];

  const fixture = latest?.binding
    ? JSON.stringify({
        layout: layout || "Unnamed layout",
        platform,
        source: "recorded",
        browser: browserName(),
        event: pick(latest),
        binding: latest.binding,
      })
    : null;

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_20rem]">
      <section
        aria-label="Last key press"
        className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-xl border bg-card p-8"
      >
        {latest ? (
          <>
            {latest.binding && platform ? (
              <Combo binding={latest.binding} platform={platform} />
            ) : (
              <p className="text-muted-foreground">Modifier only. Press another key with it.</p>
            )}
            <code className="rounded-md bg-muted px-2 py-1 font-mono text-sm">
              {latest.binding ? JSON.stringify(latest.binding) : "—"}
            </code>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-1 font-mono text-xs sm:grid-cols-4">
              <Field name="event.key" value={JSON.stringify(latest.key)} />
              <Field name="event.code" value={latest.code || "—"} />
              <Field name="keycaps key" value={latest.keycapsKey ?? "null"} />
              <Field
                name="modifiers"
                value={
                  [
                    latest.ctrlKey && "ctrl",
                    latest.altKey && "alt",
                    latest.shiftKey && "shift",
                    latest.metaKey && "meta",
                    latest.altGraph && "altgraph",
                  ]
                    .filter(Boolean)
                    .join(" ") || "none"
                }
              />
            </dl>
          </>
        ) : (
          <p className="text-lg text-muted-foreground">Press any key</p>
        )}
      </section>

      <aside className="space-y-6">
        <section aria-labelledby={`${layoutId}-fixture`} className="rounded-xl border bg-card p-4">
          <h2 id={`${layoutId}-fixture`} className="font-medium text-sm">
            Record a fixture
          </h2>
          <p className="mt-1 text-muted-foreground text-xs">
            Name your layout, press a shortcut, then copy the line into{" "}
            <code>packages/core/test/fixtures.json</code> in a pull request.
          </p>
          <label htmlFor={layoutId} className="mt-3 block text-xs">
            Layout
          </label>
          <Input
            id={layoutId}
            value={layout}
            onChange={(e) => setLayout(e.target.value)}
            placeholder="e.g. Turkish Q"
            className="mt-1 h-8"
          />
          <Button
            className="mt-3 w-full"
            size="sm"
            variant="secondary"
            disabled={!fixture}
            onClick={async () => {
              if (!fixture) return;
              await navigator.clipboard.writeText(fixture);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? "Copied" : "Copy as fixture"}
          </Button>
        </section>

        <section aria-label="Recent key presses" className="rounded-xl border bg-card p-4">
          <h2 className="mb-2 font-medium text-sm">History</h2>
          <ol className="space-y-1 font-mono text-xs">
            {events.length === 0 && <li className="text-muted-foreground">Nothing yet.</li>}
            {events.map((e) => (
              <li key={e.n} className="flex justify-between gap-2">
                <span className="truncate">{e.binding ?? e.key}</span>
                <span className="shrink-0 text-muted-foreground">{e.code}</span>
              </li>
            ))}
          </ol>
        </section>
      </aside>
    </div>
  );
}

function Combo({ binding, platform }: { binding: string; platform: Platform }) {
  return (
    <KbdGroup>
      {formatKeys(binding, platform)[0]?.map((token) => (
        <Kbd key={token} className="h-12 min-w-12 px-3 text-xl">
          {token}
        </Kbd>
      ))}
    </KbdGroup>
  );
}

function Field({ name, value }: { name: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{name}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function pick(s: Snapshot) {
  const event: Record<string, string | boolean> = { key: s.key, code: s.code };
  for (const k of ["ctrlKey", "altKey", "shiftKey", "metaKey", "altGraph"] as const) {
    if (s[k]) event[k] = true;
  }
  return event;
}

function browserName() {
  const ua = navigator.userAgent;
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/Edg\//.test(ua)) return "Edge";
  if (/Chrome\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  return "Other";
}
