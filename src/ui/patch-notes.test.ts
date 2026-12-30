/** The patch notes (`patchNotes.ts`; #697), printed for GitHub and tied to the version released. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { asMarkdown, RELEASES } from './patchNotes';

describe('the patch notes', () => {
  it('lead with the version package.json says, so none is released without its notes', () => {
    const { version } = JSON.parse(readFileSync(join(import.meta.dirname, '../../package.json'), 'utf8')) as { version: string };
    expect(RELEASES[0]!.version).toBe(version);
  });

  it('close every strong word they open', () => {
    const lines = RELEASES.flatMap((r) => [...r.opening, ...r.parts.flatMap((p) => p.points)]);
    expect(lines.filter((l) => l.split('**').length % 2 === 0)).toEqual([]);
  });

  it('print as Markdown, a lone point as a paragraph', () => {
    const release = { version: '1.2.3', name: 'A name', when: 'May', opening: ['One.', 'Two.'], parts: [{ title: 'New', points: ['**This**, and', 'that.'] }, { title: 'Old', points: ['Gone.'] }] };
    expect(asMarkdown(release)).toBe('One.\n\nTwo.\n\n## New\n\n- **This**, and\n- that.\n\n## Old\n\nGone.');
  });
});
