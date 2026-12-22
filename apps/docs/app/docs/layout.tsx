import { DocsLayout } from "fumadocs-ui/layouts/docs";
import { baseOptions } from "@/lib/layout.shared";
import { source } from "@/lib/source";

export default function Layout({ children }: LayoutProps<"/docs">) {
  return (
    <DocsLayout
      tree={source.getPageTree()}
      {...baseOptions()}
      // Keeps the sidebar at the left edge on wide screens, instead of centering the whole layout.
      containerProps={{ className: "[--fd-layout-width:100vw]" }}
    >
      {children}
    </DocsLayout>
  );
}
