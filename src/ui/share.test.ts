/** The card a shared link draws (`index.html`, `public/share.png`; #632): read by other sites, so nothing in the game would show it broken. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '../..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const meta = (name: string) => new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`).exec(html)?.[1];

describe('the card a shared link draws', () => {
  it('has a picture the build serves, of the size it says', () => {
    const { origin, pathname } = new URL(meta('og:image')!);
    expect(origin).toBe('https://mindhive.thelemina.dev');
    const png = readFileSync(join(root, 'public', pathname));
    // A PNG's width and height stand at bytes 16 and 20.
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([meta('og:image:width'), meta('og:image:height')].map(Number));
  });

  it('says one thing on the card and in a search, short enough to be read whole', () => {
    expect(meta('og:description')).toBe(meta('description'));
    expect(meta('description')!.length).toBeLessThanOrEqual(160);
  });
});
