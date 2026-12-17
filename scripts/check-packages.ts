// Packs each package the way npm will, then checks the tarball with publint and
// "Are the types wrong?". Run after `bun run build:packages`.
import { $ } from "bun";

for (const pkg of ["core", "react"]) {
  const dir = `packages/${pkg}`;
  console.log(`\n— @keycaps/${pkg}`);
  await $`bunx publint --strict`.cwd(dir);
  // ESM-only packages cannot be required by node10-style resolution; that is intended.
  await $`bunx attw --pack . --profile esm-only`.cwd(dir);
}
