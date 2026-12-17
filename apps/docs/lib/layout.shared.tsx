import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { appName, githubUrl } from "./shared";

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <span className="inline-flex items-center gap-2 font-semibold tracking-tight">
          <span
            aria-hidden
            className="grid size-6 place-items-center rounded-md border border-b-2 bg-card font-mono text-xs"
          >
            K
          </span>
          {appName}
        </span>
      ),
    },
    links: [{ text: "Key inspector", url: "/inspector" }],
    githubUrl,
  };
}
