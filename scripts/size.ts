// Fails when a package's production bundle, minified and gzipped, is over its budget.
// The two limits add up to 6 KB, which the README and the home page promise.
// Measures what an app gets when it imports everything it needs at runtime.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";

const budgets = [
  {
    entry: "packages/core/dist/index.js",
    limit: 3.75 * 1024,
    external: [] as string[],
    skip: ["findConflicts"],
  },
  {
    entry: "packages/react/dist/index.js",
    limit: 2.25 * 1024,
    external: ["react", "@keycaps/core"],
    skip: [] as string[],
  },
];

const dir = mkdtempSync(join(tmpdir(), "keycaps-size-"));
let failed = false;

for (const { entry, limit, external, skip } of budgets) {
  // findConflicts runs only in development and in tests. Production builds drop it.
  const names = Object.keys(await import(resolve(entry))).filter((name) => !skip.includes(name));
  // Bun.build loses re-exports when a package entry is the entrypoint itself,
  // so bundle a consumer that uses the exports instead.
  const consumer = join(dir, `${entry.replaceAll("/", "_")}`);
  writeFileSync(
    consumer,
    `import { ${names} } from ${JSON.stringify(resolve(entry))};\nglobalThis.m = [${names}];\n`,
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
