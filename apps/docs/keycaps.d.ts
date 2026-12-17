import type { shortcuts } from "@/lib/shortcuts";

declare module "@keycaps/react" {
  interface Register {
    shortcuts: typeof shortcuts;
  }
}
