/**
 * Immutable deep get / set / delete by dot-path (e.g. "actions.retryPolicy.enabled").
 *
 * Every mutation clones ONLY the nodes along the touched path and reuses every
 * other reference. That structural sharing is what lets selector subscriptions
 * cheaply detect "did my slice change?" with `Object.is` / shallow equality:
 * untouched subtrees keep the same reference, so untouched subscribers never fire.
 */

export type Path = string;

export function getByPath(obj: unknown, path: Path): unknown {
  if (!path) return obj;
  return path
    .split(".")
    .reduce<unknown>((acc, key) => (acc == null ? acc : (acc as Record<string, unknown>)[key]), obj);
}

function cloneNode(node: unknown): Record<string, unknown> | unknown[] {
  if (Array.isArray(node)) return [...node];
  return { ...((node as Record<string, unknown>) ?? {}) };
}

export function setByPath<T>(obj: T, path: Path, value: unknown): T {
  const keys = path.split(".");
  const root = cloneNode(obj);
  let cur = root as Record<string, unknown>;
  for (let i = 0; i < keys.length - 1; i++) {
    const next = cloneNode(cur[keys[i]]);
    cur[keys[i]] = next;
    cur = next as Record<string, unknown>;
  }
  cur[keys[keys.length - 1]] = value;
  return root as T;
}

export function deleteByPath<T>(obj: T, path: Path): T {
  const keys = path.split(".");
  const root = cloneNode(obj);
  let cur = root as Record<string, unknown>;
  for (let i = 0; i < keys.length - 1; i++) {
    if (cur[keys[i]] == null) return root as T; // nothing to delete
    const next = cloneNode(cur[keys[i]]);
    cur[keys[i]] = next;
    cur = next as Record<string, unknown>;
  }
  delete cur[keys[keys.length - 1]];
  return root as T;
}
