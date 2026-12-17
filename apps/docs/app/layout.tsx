import { PlatformScript } from "@keycaps/react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import { siteUrl } from "@/lib/shared";
import { cn } from "@/lib/utils";
import "./global.css";

const sans = Geist({ subsets: ["latin"], variable: "--font-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "keycaps — define each keyboard shortcut once", template: "%s · keycaps" },
  description:
    "Typed keyboard shortcuts for React. Handlers, labels, tooltips and the help sheet all read from one definition.",
};

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn("font-sans", sans.variable, mono.variable)}
      suppressHydrationWarning
    >
      <head>
        <PlatformScript />
      </head>
      <body className="flex min-h-screen flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
