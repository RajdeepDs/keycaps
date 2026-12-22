import { ServerCodeBlock } from "fumadocs-ui/components/codeblock.rsc";
import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";
import { Preview, TooltipExample } from "@/components/mdx-examples";
import { ShortcutKbd } from "@/components/ui/shortcut-kbd";
import { registryUrl } from "@/lib/shared";

const ITEMS = ["shortcut-kbd", "shortcut-tooltip", "shortcut-help", "shortcut-reveal"];

/** The install command for one component, or for all of them. */
function InstallCommands({ item }: { item?: string }) {
  const code = (item ? [item] : ITEMS)
    .map((name) => `npx shadcn@latest add ${registryUrl}/${name}.json`)
    .join("\n");
  return <ServerCodeBlock lang="bash" code={code} codeblock={{ className: "my-4" }} />;
}

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    InstallCommands,
    Preview,
    TooltipExample,
    ShortcutKbd,
    ...components,
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
