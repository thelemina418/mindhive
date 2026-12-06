/**
 * `--override <path>=<value>` for the pace runner (#144, recovered from the game as built in #231): try a `TUNING`
 * value without editing it. The override patches the runtime object of the
 * process it runs in, never the committed source.
 *
 * This module imports nothing from the engine but `TUNING`'s own module: some
 * of the engine may read `TUNING` as it loads, so
 * a caller applies overrides first and imports the runner after.
 */
import { TUNING } from '../engine/tuning';

/** One override: a dot path into `TUNING` and the JSON value put there. */
export interface Override {
  readonly path: string;
  readonly value: unknown;
}

/** Every `--override <path>=<value>` or `--override=<path>=<value>`, in order; the value parsed as JSON. */
export function parseOverrides(argv: readonly string[]): Override[] {
  const raws: string[] = [];
  for (const [i, a] of argv.entries()) {
    if (a === '--override') raws.push(argv[i + 1] ?? '');
    else if (a.startsWith('--override=')) raws.push(a.slice('--override='.length));
  }
  return raws.map((raw) => {
    const eq = raw.indexOf('=');
    if (eq <= 0) throw new Error(`--override must be <path>=<value>, got "${raw}"`);
    const path = raw.slice(0, eq);
    const text = raw.slice(eq + 1);
    try {
      return { path, value: JSON.parse(text) as unknown };
    } catch {
      throw new Error(`--override ${path}: the value must be JSON, got "${text}"`);
    }
  });
}

/** A value's JSON type: null, array, object, or its typeof. */
const jsonType = (v: unknown): string => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);

type Patch = { readonly parent: Record<string, unknown>; readonly key: string; readonly value: unknown };

/** Where `path` lands in `target`, refusing an unknown path or a value of another JSON type. */
function patchFor(target: object, { path, value }: Override): Patch {
  const keys = path.split('.');
  let parent = target as Record<string, unknown>;
  for (const [i, key] of keys.entries()) {
    if (parent === null || typeof parent !== 'object' || !Object.hasOwn(parent, key)) throw new Error(`--override ${path}: no such TUNING path`);
    if (i === keys.length - 1) {
      const current = parent[key];
      if (jsonType(current) !== jsonType(value)) throw new Error(`--override ${path}: TUNING holds a ${jsonType(current)} there, got a ${jsonType(value)}`);
      return { parent, key, value };
    }
    parent = parent[key] as Record<string, unknown>;
  }
  throw new Error(`--override ${path}: no such TUNING path`);
}

/**
 * Patches `target` (`TUNING` by default) with each override, in order. Every
 * override is checked before any is applied, so a refused one changes nothing.
 */
export function applyOverrides(overrides: readonly Override[], target: object = TUNING): void {
  const patches = overrides.map((o) => patchFor(target, o));
  for (const { parent, key, value } of patches) parent[key] = value;
}
