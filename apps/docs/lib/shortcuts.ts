import { defineShortcuts } from "@keycaps/core";

/** Every shortcut on this site. The site uses keycaps for all of its own keys. */
export const shortcuts = defineShortcuts({
  "help.open": { keys: "?", label: "Show keyboard shortcuts", group: "General", scope: "*" },
  "search.open": {
    keys: "mod+k",
    label: "Search the docs",
    group: "General",
    allowInInput: true,
  },
  "command.open": {
    keys: "mod+.",
    label: "Open the command menu",
    group: "General",
    allowInInput: true,
  },
  "theme.toggle": { keys: "shift+d", label: "Switch light and dark", group: "General" },
  "nav.home": { keys: "g h", label: "Go to home", group: "Navigation" },
  "nav.docs": { keys: "g d", label: "Go to docs", group: "Navigation" },
  "nav.inspector": { keys: "g k", label: "Go to key inspector", group: "Navigation" },

  // The demo on the home page. Active only while the demo is on screen.
  "issue.create": { keys: "c", label: "Create issue", group: "Demo", scope: "demo" },
  "issue.assign": { keys: "i", label: "Assign to me", group: "Demo", scope: "demo" },
  "issue.next": {
    keys: ["j", "arrowdown"],
    label: "Next issue",
    group: "Demo",
    scope: "demo",
    repeat: true,
  },
  "issue.prev": {
    keys: ["k", "arrowup"],
    label: "Previous issue",
    group: "Demo",
    scope: "demo",
    repeat: true,
  },
  "issue.done": { keys: "mod+shift+d", label: "Mark as done", group: "Demo", scope: "demo" },
  "view.inbox": { keys: "g i", label: "Go to inbox", group: "Demo", scope: "demo" },
  "view.mine": { keys: "g m", label: "Go to my issues", group: "Demo", scope: "demo" },
  "draft.submit": {
    keys: "mod+enter",
    label: "Save issue",
    group: "Demo",
    scope: "demo.draft",
    allowInInput: true,
  },
});
