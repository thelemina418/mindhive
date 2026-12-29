// @vitest-environment happy-dom
/** The page's word to a browser too old to draw the game (`index.html`; #633). */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

const html = readFileSync(join(import.meta.dirname, '../../index.html'), 'utf8');
const script = /<script>([\s\S]*?)<\/script>/.exec(html)![1]!;

/** Whether the word is shown in a browser whose `CSS` is `css`. */
function shownWith(css: unknown): boolean {
  document.body.innerHTML = /<div id="too-old"[\s\S]*?<\/div>/.exec(html)![0];
  vi.stubGlobal('CSS', css);
  new Function('window', 'document', 'CSS', script)({ CSS: css }, document, css);
  return !(document.getElementById('too-old') as HTMLElement).hidden;
}

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('a browser too old for the look', () => {
  it('is told so where it has no light-dark(), and where it cannot be asked', () => {
    expect(shownWith({ supports: () => false })).toBe(true);
    expect(shownWith(undefined)).toBe(true);
  });

  it('sees nothing of it where it has', () => {
    expect(shownWith({ supports: (property: string, value: string) => property === 'color' && value.startsWith('light-dark(') })).toBe(false);
  });
});
