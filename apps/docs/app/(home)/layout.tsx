import { HomeLayout } from "fumadocs-ui/layouts/home";
import Link from "next/link";
import { ThemeSwitch } from "@/components/theme-switch";
import { baseOptions } from "@/lib/layout.shared";
import { githubUrl } from "@/lib/shared";

export default function Layout({ children }: LayoutProps<"/">) {
  const base = baseOptions();
  return (
    <HomeLayout
      {...base}
      // Lines the header up with the page content (max-w-6xl).
      className="[--fd-layout-width:72rem]"
      links={[
        { text: "Docs", url: "/docs" },
        { text: "Components", url: "/docs/components" },
        ...(base.links ?? []),
      ]}
      searchToggle={{
        full: { className: "mr-1.5 h-8 w-56 rounded-lg bg-transparent py-0 pr-1.5 pl-2.5" },
      }}
      slots={{ themeSwitch: ThemeSwitch }}
    >
      {children}
      <footer className="mt-auto border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-x-8 gap-y-3 px-4 py-8 text-muted-foreground text-sm">
          <p>keycaps is open source under the MIT license.</p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/docs" className="hover:text-foreground">
              Docs
            </Link>
            <Link href="/docs/vs-tanstack-hotkeys" className="hover:text-foreground">
              Keycaps vs TanStack Hotkeys
            </Link>
            <Link href="/inspector" className="hover:text-foreground">
              Key inspector
            </Link>
            <a href={githubUrl} className="hover:text-foreground">
              GitHub
            </a>
          </nav>
        </div>
      </footer>
    </HomeLayout>
  );
}
