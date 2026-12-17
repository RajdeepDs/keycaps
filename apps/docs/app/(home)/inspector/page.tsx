import type { Metadata } from "next";
import { Inspector } from "@/components/inspector";

export const metadata: Metadata = {
  title: "Key inspector",
  description: "See what the browser reports for any key press, and how keycaps reads it.",
};

export default function InspectorPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pt-12 pb-24 sm:px-6">
      <h1 className="font-semibold text-3xl tracking-tight">Key inspector</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Press any key. You see what the browser reports and how keycaps reads it. Use it to debug a
        shortcut on an unusual keyboard layout, or to record a test fixture for a layout keycaps
        does not cover yet. Shortcuts on this site are paused while this page is open.
      </p>
      <Inspector />
    </main>
  );
}
