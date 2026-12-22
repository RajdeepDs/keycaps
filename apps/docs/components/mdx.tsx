import { ServerCodeBlock } from "fumadocs-ui/components/codeblock.rsc";
import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";
import { Preview, TooltipExample } from "@/components/mdx-examples";
import { ShortcutKbd } from "@/components/ui/shortcut-kbd";
import { installCommands } from "@/lib/shared";

function InstallCommands({ item }: { item?: string }) {
  return (
    <ServerCodeBlock lang="bash" code={installCommands(item)} codeblock={{ className: "my-4" }} />
  );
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
