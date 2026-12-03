/** The Heart readout in a full Citrinitas hive (spec 16, #141): about 17 lines, with no scroll at 848×1068. */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { Inspector } from './Inspector';
import { heartReadout } from './inspectReadouts';
import { FIXTURES } from '../fixtures/fixtures';
import { arcOf, hiveRates, HEART, type GameState } from '../engine/engine';

/** The fullest Citrinitas Heart: the `citrinitas` layout fixture (#147). */
const citrinitas = FIXTURES.citrinitas!;

/**
 * The body-text characters a line of the Inspector holds at 848×1068 before it
 * wraps: its 313px at no more than 6.6px a character, measured in Chromium
 * (EB Garamond at 16px, the breakdown's widest lines). Measured with
 * `npm run measure -- --state citrinitas --viewport 848x1068 --select 0,0`:
 * `inspectorText.lineWidth` (313), `inspectorText.pxPerChar` (6.13 in
 * Playwright's Chromium) and `inspectorText.charsPerLine` (46), the fewest
 * characters a wrapped line held.
 */
const CHARS = 46;

/** The Heart's lines as the Inspector draws them at 848×1068: a table row is one, a paragraph as many as it wraps to. */
const lines = (s: GameState): number => {
  const html = render(<Inspector state={s} rates={hiveRates(s)} inspected={HEART} dispatch={() => {}} now={() => 0} />);
  const text = (inner: string) => inner.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const paragraphs = [...html.matchAll(/<p\b[^>]*>(.*?)<\/p>/g)].map((m) => Math.max(1, Math.ceil(text(m[1]!).length / CHARS)));
  const rows = [...html.matchAll(/<tr\b/g)].length;
  const captions = [...html.matchAll(/<caption(?![^>]*visually-hidden)/g)].length;
  return paragraphs.reduce((a, b) => a + b, 0) + rows + captions;
};

describe('the Heart readout in a full Citrinitas hive (#141)', () => {
  it('is the fullest Citrinitas Heart: all seven planets routing, crystals, Spirit at the Heart', () => {
    const s = citrinitas();
    const heart = heartReadout(s, hiveRates(s));
    expect(arcOf(s)).toBe('Citrinitas');
    expect(heart.routes.map((r) => r.planet).sort()).toEqual(['☉', '☽', '☿', '♀', '♂', '♃', '♄'].sort());
    expect(heart.along.some((l) => l.startsWith('Crystals'))).toBe(true);
    expect(hiveRates(s).spirit.toNumber()).toBeGreaterThan(0);
  });

  it('reads in at most 17 lines at 848×1068, its wrapped lines counted', () => {
    expect(lines(citrinitas())).toBeLessThanOrEqual(17);
  });

  it('leads with the Heart and its honey/s on one line', () => {
    const html = render(<Inspector state={citrinitas()} rates={hiveRates(citrinitas())} inspected={HEART} dispatch={() => {}} now={() => 0} />);
    expect(html).toMatch(/<p>Heart · Honey [^<]+ · [^<]+\/s<\/p>/);
  });
});
