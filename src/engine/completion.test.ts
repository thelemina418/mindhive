import { describe, expect, it } from 'vitest';
import { advance, advanceTo, completed, fallen, goal, returnReport, shellOf, swarmLine, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { army, lastCell, oneMoreHers, unscouted } from './ground.test-helper';
import { climbedTo } from './climb.test-helper';

const MIN = 60_000;

const jelly = (s: GameState): number => s.jelly.toNumber();

/** `state`, its clock at `at` (ms), focused for `minutes` untimed and ended, the report left showing. */
const sessionFrom = (state: GameState, at: number, minutes: number): GameState => {
  const s = acted(advanceTo(state, at), { type: 'beginFocus', habit: null, minutes: null, at });
  const end = at + minutes * MIN;
  return acted(advanceTo(s, end), { type: 'endFocus', at: end });
};

/** Lilith's last cell, her heart, with nothing scouted. */
const staying = (): GameState => (unscouted(lastCell()));

/** `staying()` with one more cell left hers: her heart falls first. */
const oneLeft = (): GameState => army(oneMoreHers(staying()));

describe('her completion (spec 06, Between shells)', () => {
  it('with nothing scouted, comes the moment her last cell is taken, her heart with it, and pays 0.5 × her first bounty', () => {
    const s = sessionFrom(staying(), 0, 15);
    expect(fallen(s)).toBe(true);
    expect(s.ladder.shell).toBe('lilith');
    expect(completed(s, 'lilith')).toBe(true);
    // Her bounty, 10, and her completion, 5.
    expect(jelly(s)).toBe(15);
    expect(returnReport(s)).toEqual(expect.arrayContaining([{ kind: 'completion', name: 'Royal jelly', value: '+5', detail: 'completion' }]));
    expect(goal(s)).toBe('Swarm');
  });

  it('pays nothing on a later completion of the same shell', () => {
    const once = sessionFrom(staying(), 0, 15);
    const again = { ...staying(), ladder: once.ladder, jelly: once.jelly };
    const twice = sessionFrom(again, 0, 15);
    expect(twice.ladder.completions).toHaveLength(2);
    // The repeat defeat's bounty, 3 (10 × 0.25, rounded), and no completion.
    expect(jelly(twice) - jelly(once)).toBe(3);
  });

  it('is multiplied by the vows bound, as the bounty is', () => {
    const s = climbedTo('samael');
    const under = sessionFrom({ ...unscouted(s), vows: { adamant: 1 } }, 0, 15);
    // Samael's first bounty, 32.4, × 0.5 × 1.5: 24.3, rounded.
    expect(under.hive.tally.completionJelly).toBe(24);
  });

  it('never comes with a shell scouted: the hive swarms on with her heart', () => {
    const s = sessionFrom(lastCell(), 0, 15);
    expect(s.ladder.shell).toBe('gamaliel');
    expect(s.ladder.completions).toEqual([]);
    expect(jelly(s)).toBe(10);
  });

  it('with cells of hers left at the fall, the hive plays on to them, the Goal and the Swarm line saying so', () => {
    const s = advance(acted(advanceTo(oneLeft(), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 }), 1, 'focus');
    expect(fallen(s)).toBe(true);
    expect(completed(s, 'lilith')).toBe(false);
    expect(goal(s)).toBe(`Take every cell of ${shellOf(s).name}`);
    expect(swarmLine(s)).toBe('Scout a shell to swarm');
    const later = advance(s, 4 * 3600, 'focus');
    expect(completed(later, 'lilith')).toBe(true);
    expect(goal(later)).toBe('Swarm');
  });

  it('pays nothing over time after the fall', () => {
    const fell = acted(sessionFrom(staying(), 0, 15), { type: 'dismiss', at: 15 * MIN });
    expect(jelly(sessionFrom(fell, 15 * MIN, 60))).toBe(jelly(fell));
  });
});
