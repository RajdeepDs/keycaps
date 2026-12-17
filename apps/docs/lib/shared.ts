import { createGetUrl } from "fumadocs-core/source";

export const appName = "keycaps";
export const docsRoute = "/docs";
export const docsImageRoute = "/og/docs";

/** The public URL of this site. Install commands and the registry use it. */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://keycaps.dev").replace(
  /\/$/,
  "",
);

export const gitConfig = {
  user: "RajdeepDs",
  repo: "keycaps",
  branch: "main",
};

export const githubUrl = `https://github.com/${gitConfig.user}/${gitConfig.repo}`;

const getImageUrl = createGetUrl(docsImageRoute);

export function getPageImageUrl(page: { slugs: string[]; locale?: string }) {
  const segments = [...page.slugs, "image.png"];

  return { segments, url: getImageUrl(segments, page.locale) };
}
