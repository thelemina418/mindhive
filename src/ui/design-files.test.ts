/**
 * DESIGN.md and .impeccable/design-full.md (#148): DESIGN.md is the source of
 * truth, and the full file keeps a copy of its frontmatter. A token changed in
 * only one of them fails here. The bodies below the frontmatter are not
 * compared, but for the line on tooltips (#302).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '../..');
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

/** The YAML frontmatter's lines, without whole-line comments (where each file's pointer to the other sits). */
const frontmatter = (doc: string): string[] => {
  const lines = doc.split('\n');
  expect(lines[0]).toBe('---');
  const end = lines.indexOf('---', 1);
  expect(end).toBeGreaterThan(0);
  return lines.slice(1, end).filter((l) => !l.trimStart().startsWith('#'));
};

describe('the two design files (#148)', () => {
  it('have the same frontmatter', () => {
    expect(frontmatter(read('.impeccable/design-full.md'))).toEqual(frontmatter(read('DESIGN.md')));
  });

  it('say the same about tooltips (#302): none, pointing previews into the Inspector', () => {
    const rule = (doc: string) => doc.split('\n').find((l) => /^- (\*\*)?Don't(\*\*)? .*tooltip/.test(l))?.replace(/\*\*/g, '');
    expect(rule(read('DESIGN.md'))).toContain('previews it in the fixed Inspector');
    expect(rule(read('.impeccable/design-full.md'))).toBe(rule(read('DESIGN.md')));
  });

  it('each opens with a pointer to the other saying DESIGN.md wins', () => {
    for (const [file, other] of [
      ['DESIGN.md', '.impeccable/design-full.md'],
      ['.impeccable/design-full.md', 'DESIGN.md'],
    ] as const) {
      const pointer = read(file).split('\n')[1]!;
      expect(pointer, file).toMatch(/^# /);
      expect(pointer, file).toContain(other);
      expect(pointer, file).toContain('DESIGN.md wins');
    }
  });
});
