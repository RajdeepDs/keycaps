"use client";

import { type ShortcutId, useShortcuts } from "@keycaps/react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ShortcutKbd } from "@/components/ui/shortcut-kbd";

type HoldKey = "alt" | "ctrl" | "meta" | "shift";

const KEY_NAME: Record<HoldKey, string> = {
  alt: "Alt",
  ctrl: "Control",
  meta: "Meta",
  shift: "Shift",
};

interface Badge {
  id: ShortcutId;
  x: number;
  y: number;
}

/**
 * Hold a key to show the shortcut of every marked element on the screen.
 * Mark elements with <ShortcutTooltip> or `data-shortcut="id"`.
 *
 * The badges are a visual aid only. Screen reader users get the same information
 * from `aria-keyshortcuts` and the help sheet.
 */
export function ShortcutReveal({
  holdKey = "alt",
  delay = 300,
}: {
  holdKey?: HoldKey;
  delay?: number;
}) {
  const known = new Set<string>(
    useShortcuts()
      .filter((s) => s.keys.length > 0)
      .map((s) => s.id),
  );
  const [badges, setBadges] = useState<Badge[] | null>(null);

  useEffect(() => {
    const name = KEY_NAME[holdKey];
    let timer: ReturnType<typeof setTimeout> | undefined;
    let shown = false;

    const hide = () => {
      clearTimeout(timer);
      timer = undefined;
      if (shown) {
        shown = false;
        setBadges(null);
      }
    };

    const show = () => {
      shown = true;
      setBadges(collect());
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== name) return hide();
      if (e.repeat) return;
      // Only the hold key alone. AltGr on Windows also holds Control, so it does not count.
      const held = { Control: e.ctrlKey, Alt: e.altKey, Meta: e.metaKey, Shift: e.shiftKey };
      if (Object.entries(held).some(([key, down]) => down && key !== name)) return hide();
      hide();
      timer = setTimeout(show, delay);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key !== name) return;
      // Firefox on Windows opens the menu bar when Alt is released.
      if (shown) e.preventDefault();
      hide();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", hide);
    window.addEventListener("pointerdown", hide);
    window.addEventListener("resize", hide);
    window.addEventListener("scroll", hide, { capture: true, passive: true });
    return () => {
      hide();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", hide);
      window.removeEventListener("pointerdown", hide);
      window.removeEventListener("resize", hide);
      window.removeEventListener("scroll", hide, { capture: true });
    };
  }, [holdKey, delay]);

  if (!badges) return null;
  return createPortal(
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[100]">
      {badges
        .filter((b) => known.has(b.id))
        .map((b, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: two elements may share an ID
            key={i}
            className="fade-in-0 zoom-in-95 absolute flex -translate-x-1/2 -translate-y-1/2 animate-in rounded-md border bg-popover p-0.5 shadow-md duration-150 motion-reduce:animate-none"
            style={{ left: b.x, top: b.y }}
          >
            <ShortcutKbd id={b.id} />
          </div>
        ))}
    </div>,
    document.body,
  );
}

function collect(): Badge[] {
  const badges: Badge[] = [];
  for (const el of document.querySelectorAll<HTMLElement>("[data-shortcut]")) {
    const r = el.getBoundingClientRect();
    if (
      r.width === 0 ||
      r.bottom < 0 ||
      r.top > innerHeight ||
      r.right < 0 ||
      r.left > innerWidth
    ) {
      continue;
    }
    // Skip elements covered by something else, such as a page behind an open dialog.
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!hit || !el.contains(hit)) continue;
    badges.push({ id: el.dataset.shortcut as ShortcutId, x: r.left + r.width / 2, y: r.top });
  }
  return badges;
}
