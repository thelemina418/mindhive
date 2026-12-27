import { describe, expect, it } from 'vitest';
import { advance, advanceTo, completed, fallen, goal, playsOn, returnReport, swarmLine, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { armed, army, lastCell, oneMoreOnShell, staysOn } from './ground.test-helper';
import { climbedTo } from './climb.test-helper';

const MIN = 60_000;

const jelly = (s: GameState): number => s.jelly.toNumber();

/** `state`, its clock at `at` (ms), focused for `minutes` untimed and ended, the report left showing. */
const sessionFrom = (state: GameState, at: number, minutes: number): GameState => {
  const s = acted(advanceTo(state, at), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at });
  const end = at + minutes * MIN;
  return acted(advanceTo(s, end), { type: 'endFocus', at: end });
};

/** Lilith's last cell, its heart, with auto-swarm off. */
const staying = (): GameState => staysOn(lastCell());

/** `staying()` with one more cell left to the shell: its heart falls first. */
const oneLeft = (): GameState => army(armed(oneMoreOnShell(staying())));

describe('the shell’s completion (spec 06, Between shells)', () => {
  it('with auto-swarm off, comes the moment the shell’s last cell is taken, its heart with it, and pays 0.5 × its first bounty', () => {
    const s = sessionFrom(staying(), 0, 15);
    expect(fallen(s)).toBe(true);
    expect(s.ladder.shell).toBe('lilith');
    expect(completed(s, 'lilith')).toBe(true);
    // The shell's bounty, 30, and its completion, 15.
    expect(jelly(s)).toBe(45);
    expect(returnReport(s)).toEqual(expect.arrayContaining([{ kind: 'completion', name: 'Royal jelly', value: '+15', detail: 'completion' }]));
    expect(goal(s)).toBe('Swarm to Gamaliel');
  });

  it('pays nothing on a later completion of the same shell', () => {
    const once = sessionFrom(staying(), 0, 15);
    const again = { ...staying(), ladder: once.ladder, jelly: once.jelly };
    const twice = sessionFrom(again, 0, 15);
    expect(twice.ladder.completions).toHaveLength(2);
    // The repeat defeat's bounty, 8 (30 × 0.25, rounded), and no completion.
    expect(jelly(twice) - jelly(once)).toBe(8);
  });

  it('pays the same under a vow: a level pays in the bounty alone (spec 09, What lasts)', () => {
    const s = climbedTo('samael');
    const under = sessionFrom({ ...staysOn(s), vows: { adamant: 1 } }, 0, 15);
    // Samael's first bounty, 120, × 0.5.
    expect(under.hive.tally.completionJelly).toBe(60);
  });

  it('never comes with auto-swarm on: the hive swarms on with its heart', () => {
    const s = sessionFrom(lastCell(), 0, 15);
    expect(s.ladder.shell).toBe('gamaliel');
    expect(s.ladder.completions).toEqual([]);
    expect(jelly(s)).toBe(30);
  });

  it('with cells of the shell’s left at the fall, the hive plays on to them, and the Swarm line says what they pay', () => {
    const s = advance(acted(advanceTo(oneLeft(), 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }), 1, 'focus');
    expect(fallen(s)).toBe(true);
    expect(completed(s, 'lilith')).toBe(false);
    expect(playsOn(s)).toBe(true);
    expect(goal(s)).toBe('Swarm to Gamaliel');
    expect(swarmLine(s)).toBe('Lilith is banished. The hive stays until you swarm. Its every cell taken pays 15 jelly, once.');
    const later = advance(s, 4 * 3600, 'focus');
    expect(completed(later, 'lilith')).toBe(true);
    expect(playsOn(later)).toBe(false);
    expect(swarmLine(later)).toBe('Lilith is banished. The hive stays until you swarm.');
  });

  it('pays nothing over time after the fall', () => {
    const fell = acted(sessionFrom(staying(), 0, 15), { type: 'dismiss', at: 15 * MIN });
    expect(jelly(sessionFrom(fell, 15 * MIN, 60))).toBe(jelly(fell));
  });
});
