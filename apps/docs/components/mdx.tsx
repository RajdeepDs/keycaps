import { CodeBlock, Pre } from "fumadocs-ui/components/codeblock";
import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";
import { Preview, TooltipExample } from "@/components/mdx-examples";
import { ShortcutKbd } from "@/components/ui/shortcut-kbd";
import { registryUrl } from "@/lib/shared";

const ITEMS = ["shortcut-kbd", "shortcut-tooltip", "shortcut-help", "shortcut-reveal"];

function InstallCommands() {
  const code = ITEMS.map((item) => `npx shadcn@latest add ${registryUrl}/${item}.json`).join("\n");
  return (
    <CodeBlock>
      <Pre>{code}</Pre>
    </CodeBlock>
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
