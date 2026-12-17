import { createGetUrl } from "fumadocs-core/source";

export const appName = "keycaps";
export const docsRoute = "/docs";
export const docsImageRoute = "/og/docs";

export const gitConfig = {
  user: "RajdeepDs",
  repo: "keycaps",
  branch: "main",
};

export const githubUrl = `https://github.com/${gitConfig.user}/${gitConfig.repo}`;

/** The public URL of this site, for metadata. Set NEXT_PUBLIC_SITE_URL when it is deployed. */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);

/**
 * Where `npx shadcn add` downloads the components. The built registry (public/r) is
 * committed, so GitHub serves it until the site has its own domain.
 */
export const registryUrl = `https://raw.githubusercontent.com/${gitConfig.user}/${gitConfig.repo}/${gitConfig.branch}/apps/docs/public/r`;

const getImageUrl = createGetUrl(docsImageRoute);

export function getPageImageUrl(page: { slugs: string[]; locale?: string }) {
  const segments = [...page.slugs, "image.png"];

  return { segments, url: getImageUrl(segments, page.locale) };
}
