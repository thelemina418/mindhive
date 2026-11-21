import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

// ADR-0003: every economy value goes through src/engine/num.ts; nothing else imports
// break_eternity.js directly.
const ROOT = join(import.meta.dirname, '..', '..');
const ALLOWED = 'src/engine/num.ts';

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return sources(p);
    return /\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
}

describe('number module boundary', () => {
  it('is the only module that imports break_eternity.js', () => {
    const offenders = [...sources(join(ROOT, 'src')), ...sources(join(ROOT, 'scripts'))]
      .map((p) => relative(ROOT, p))
      .filter((p) => p !== ALLOWED && !p.endsWith('boundary.test.ts'))
      .filter((p) => readFileSync(join(ROOT, p), 'utf8').includes('break_eternity'));
    expect(offenders).toEqual([]);
  });
});
