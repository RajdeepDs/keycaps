import { bindingsOf } from "./engine.js";
import { parseBinding, resolve, signature } from "./keys.js";
import type { CustomKeys, Platform, Shortcuts } from "./types.js";

function isValid(keys: unknown): keys is string | readonly string[] {
  try {
    const list = typeof keys === "string" ? [keys] : (keys as readonly string[]);
    for (const binding of list) parseBinding(binding);
    return true;
  } catch {
    return false;
  }
}

/**
 * The definitions with the user's keys in place of the defaults. Saved keys can be old or
 * damaged, so unknown IDs and invalid keys are ignored and keep their default.
 */
export function applyCustomKeys<T extends Shortcuts>(shortcuts: T, custom: CustomKeys): T {
  const next: Record<string, Shortcuts[string]> = { ...shortcuts };
  for (const [id, keys] of Object.entries(custom)) {
    const def = Object.hasOwn(shortcuts, id) ? shortcuts[id] : undefined;
    if (def && (keys === null || isValid(keys))) next[id] = { ...def, keys: keys ?? [] };
  }
  return next as T;
}

/**
 * IDs that would clash if `id` used `keys`: the same keys, or one is the start of the other.
 * Shortcuts in two different named scopes may share keys. `global` and `*` clash with every scope.
 */
export function conflictsWith(
  shortcuts: Shortcuts,
  id: string,
  keys: string | readonly string[],
  platform: Platform,
): string[] {
  // The trailing space keeps "g" from matching the start of a longer key name.
  const signatures = (k: string | readonly string[]) =>
    bindingsOf({ keys: k }).map((b) => `${signature(resolve(parseBinding(b), platform))} `);
  const scopeOf = (key: string) => shortcuts[key]?.scope ?? "global";
  const shared = (scope: string) => scope === "global" || scope === "*";
  const scope = scopeOf(id);
  const wanted = signatures(keys);

  return Object.entries(shortcuts)
    .filter(([other, def]) => {
      const otherScope = scopeOf(other);
      if (other === id) return false;
      if (scope !== otherScope && !shared(scope) && !shared(otherScope)) return false;
      return signatures(def.keys).some((a) =>
        wanted.some((b) => a.startsWith(b) || b.startsWith(a)),
      );
    })
    .map(([other]) => other);
}
