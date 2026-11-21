import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// philosophy.md, Words rule 4: banned in UI copy, along with exclamation marks.
const BANNED = [
  'unlock', 'boost', 'enhance', 'powerful', 'synergy', 'seamless', 'journey',
  'unleash', 'harness', 'empower', 'optimize', 'level up', 'amazing',
];

/**
 * The UI copy in a component source: JSX text between tags, and string
 * literals (labels, attributes). Comments and import paths are left out.
 */
function copyIn(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const text = [...code.matchAll(/>([^<>{}]+)[<{]/g)].map((m) => m[1]!.trim());
  const literals = [...code.matchAll(/'([^'\n]*)'|"([^"\n]*)"/g)].map((m) => m[1] ?? m[2]!);
  const imports = new Set([...code.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]));
  return [...text, ...literals].filter((s) => s && !imports.has(s));
}

const offending = (copy: string[]) =>
  copy.filter((s) => s.includes('!') || BANNED.some((w) => s.toLowerCase().includes(w)));

const UI = import.meta.dirname;
const components = readdirSync(UI).filter((f) => f.endsWith('.tsx') && !f.endsWith('.test.tsx'));

describe('UI copy', () => {
  it('is collected from the component sources', () => {
    const all = components.flatMap((f) => copyIn(readFileSync(join(UI, f), 'utf8')));
    expect(all).toEqual(expect.arrayContaining(['Begin flow', 'Not working', 'Newer save in another tab ·']));
  });

  it('is flagged for a banned word or an exclamation mark', () => {
    expect(offending(copyIn('<p>Boost honey</p><b>Done!</b><i>Hive</i>'))).toEqual(['Boost honey', 'Done!']);
  });

  for (const file of components) {
    it(`in ${file} has no banned word and no exclamation mark`, () => {
      expect(offending(copyIn(readFileSync(join(UI, file), 'utf8')))).toEqual([]);
    });
  }
});
