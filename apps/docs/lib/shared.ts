import { createGetUrl } from "fumadocs-core/source";

export const appName = "Keycaps";
export const docsRoute = "/docs";
export const docsImageRoute = "/og/docs";

export const gitConfig = {
  user: "RajdeepDs",
  repo: "keycaps",
  branch: "main",
};

export const githubUrl = `https://github.com/${gitConfig.user}/${gitConfig.repo}`;

// Vercel sets this to the production domain, without the protocol.
const vercelDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;

/** The public URL of this site. Set NEXT_PUBLIC_SITE_URL to override it, or on other hosts. */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (vercelDomain ? `https://${vercelDomain}` : "http://localhost:3000")
).replace(/\/$/, "");

/** Where `npx shadcn add` downloads the components. Served from public/r. */
export const registryUrl = `${siteUrl}/r`;

const REGISTRY_ITEMS = [
  "shortcut-kbd",
  "shortcut-tooltip",
  "shortcut-help",
  "shortcut-reveal",
  "shortcut-command",
  "shortcut-settings",
  "shortcut-next",
];

/** The install command for one component, or for all of them. */
export function installCommands(item?: string) {
  return (item ? [item] : REGISTRY_ITEMS)
    .map((name) => `npx shadcn@latest add ${registryUrl}/${name}.json`)
    .join("\n");
}

const getImageUrl = createGetUrl(docsImageRoute);

export function getPageImageUrl(page: { slugs: string[]; locale?: string }) {
  const segments = [...page.slugs, "image.png"];

  return { segments, url: getImageUrl(segments, page.locale) };
}
