/** Multiplicatio in the UI (#54): the Stone's readout, the summary's line and the Goal, with each Stone made. */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { inspect } from './Inspector';
import { BreatherSummary, SessionSummary } from './SessionSummary';
import { hiveRates, stoneMadeBy, stoneTotal, type GameState } from '../engine/engine';
import { D, mul } from '../engine/num';
import { afterSaturn, FOUR, laid } from '../engine/spirit.test-helper';

const HEART = { q: 0, r: 0 };
/** The FOUR layout in Rubedo with `stonesMade` Stones made and `stone` Spirit towards the next. */
const making = (stonesMade: number, stone = D(0)): GameState => laid(FOUR, { ...afterSaturn(), abyssCrossed: true, stonesMade, stone });

describe('the Stone’s readout', () => {
  it('names Multiplicatio, the Stones made and the multiplier, within five lines', () => {
    const lines = inspect(HEART, making(2), hiveRates(making(2)));
    expect(lines).toContain('Multiplicatio · 2 · ×1\u2009000');
    expect(lines.length).toBeLessThanOrEqual(5);
    expect(inspect(HEART, making(4), hiveRates(making(4)))).toContain('Multiplicatio · 4 · ×1e10');
  });

  it('shows no Multiplicatio before the first Stone', () => {
    expect(inspect(HEART, making(0), hiveRates(making(0))).join('\n')).not.toContain('Multiplicatio');
  });
});

describe('the summary', () => {
  const report = { kind: 'session', at: 0, habit: 'h1', hour: null, planet: 'Sun', credited: 600, honey: D(1), breather: null, conquest: null } as const;
  const line = (made: number | null) => render(<SessionSummary report={{ ...report, stone: 0.5 }} made={made} />);

  it('names a later Stone made, The Stone is made · n, with no finale', () => {
    expect(line(2)).toContain('The Stone is made · 2');
    expect(line(5)).toContain('The Stone is made · 5');
    expect(render(<BreatherSummary result={{ kind: 'breather', at: 0, seconds: 300, honey: D(1), released: D(0), stone: 0.5 }} made={3} />)).toContain('The Stone is made · 3');
  });

  it('leaves the first Stone to the finale, and names none when none was made', () => {
    expect(line(1)).not.toContain('The Stone is made');
    expect(line(null)).not.toContain('The Stone is made');
  });

  it('reads the Stone made from the stages a report filled', () => {
    // Half a stage into the third Stone, having filled one stage: the second Stone was made.
    const s = making(2, mul(stoneTotal(2), 0.01));
    expect(stoneMadeBy(s, 1)).toBe(2);
    expect(stoneMadeBy(s, 0.01)).toBeNull();
    // Begun exactly at a Stone's start: nothing made.
    expect(stoneMadeBy(making(2), 0)).toBeNull();
    expect(stoneMadeBy(making(0, D(1)), 0.5)).toBeNull();
  });
});
