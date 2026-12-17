// Fails when a package's production bundle, minified and gzipped, is over its budget.
// Measures what an app gets when it imports everything from the package.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";

const budgets = [
  { entry: "packages/core/dist/index.js", limit: 3 * 1024, external: [] as string[] },
  {
    entry: "packages/react/dist/index.js",
    limit: 1.5 * 1024,
    external: ["react", "@keycaps/core"],
  },
];

const dir = mkdtempSync(join(tmpdir(), "keycaps-size-"));
let failed = false;

for (const { entry, limit, external } of budgets) {
  // Bun.build loses re-exports when a package entry is the entrypoint itself,
  // so bundle a consumer that uses every export instead.
  const consumer = join(dir, `${entry.replaceAll("/", "_")}`);
  writeFileSync(
    consumer,
    `import * as m from ${JSON.stringify(resolve(entry))};\nglobalThis.m = m;\n`,
  );
  const result = await Bun.build({
    entrypoints: [consumer],
    minify: true,
    external: [...external, "react/jsx-runtime"],
    define: { "process.env.NODE_ENV": '"production"' },
  });
  if (!result.success) throw new AggregateError(result.logs, `Could not bundle ${entry}`);
  const code = (await result.outputs[0]?.text()) ?? "";
  if (code.length < 500)
    throw new Error(`${entry} bundled to ${code.length} bytes. The bundle is broken.`);
  const size = gzipSync(code).length;
  const ok = size <= limit;
  failed ||= !ok;
  console.log(`${ok ? "✓" : "✗"} ${entry}: ${size} B gzipped (limit ${limit} B)`);
}
if (failed) process.exit(1);
