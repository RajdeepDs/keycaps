import { llms, loader } from "fumadocs-core/source";
import { metaSchema, pageSchema } from "fumadocs-core/source/schema";
import { defineDocs } from "fumadocs-mdx/macro";
import { docsRoute, installCommands } from "./shared";

const docs = defineDocs({
  dir: "content/docs",
  docs: {
    schema: pageSchema,
  },
  meta: {
    schema: metaSchema,
  },
});

// See https://fumadocs.dev/docs/headless/source-api for more info
export const source = loader(docs.toFumadocsSource(), {
  baseUrl: docsRoute,
});

/** The Markdown version of a page cannot run components, so write out the install commands. */
function toPlainMarkdown(text: string) {
  return text.replace(
    /<InstallCommands(?: item="([^"]+)")? \/>/g,
    (_, item?: string) => `\`\`\`bash\n${installCommands(item)}\n\`\`\``,
  );
}

export const docsLlms = llms(source, {
  renderPage: async (page) => `# ${page.data.title} (${page.url})

${toPlainMarkdown(await page.data.getText("processed"))}`,
});
