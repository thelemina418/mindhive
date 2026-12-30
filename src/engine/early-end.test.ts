/** Where early access ends (#630): Mellivora is the last hollow open, but to a save already past it. */
import { describe, expect, it } from 'vitest';
import { advanceTo, atTheEnd, defeatsOf, goal, heartOf, initialState, marked, permits, shellOf, shellReadout, swarmsTo, type GameState, type NamedShellId } from './engine';
import { acted } from './cadence.test-helper';

const LADDER = ['propylaia', 'lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah', 'choronzon', 'satariel'] as const satisfies readonly NamedShellId[];

/** A hive on `on`, the shells before it freed, and its own too where `freed`. */
function hiveOn(on: (typeof LADDER)[number], freed: boolean): GameState {
  const s = advanceTo(initialState(5, on), 0);
  const behind = LADDER.slice(0, LADDER.indexOf(on) + (freed ? 1 : 0));
  const heart = heartOf(shellOf(s));
  const cells = freed ? { ...s.map.cells, [heart]: { ...s.map.cells[heart]!, side: 'hive' as const } } : s.map.cells;
  return { ...s, map: { ...s.map, cells }, ladder: { ...s.ladder, defeats: behind.map((shell) => ({ shell, vow: 0, credited: 0 })) } };
}

describe('early access’s end (#630)', () => {
  it('keeps Nosema closed once Mellivora falls, met by name, and never marked', () => {
    const s = hiveOn('ghagsheblah', true);
    expect(atTheEnd(s)).toBe(true);
    expect(shellReadout(s, 'choronzon')).toMatchObject({ open: false, closed: true, known: true });
    expect(permits(s, { type: 'mark', shell: 'choronzon' })).not.toBe(true);
    expect(goal(s)).toBe('Choose a hollow');
  });

  it('leads to a fresh Mellivora, before its fall as after it, and to any freed hollow marked', () => {
    expect(swarmsTo(hiveOn('ghagsheblah', false))).toBe('ghagsheblah');
    const s = hiveOn('ghagsheblah', true);
    expect([marked(s), acted(s, { type: 'swarm', at: 0 }).ladder.shell]).toEqual(['ghagsheblah', 'ghagsheblah']);
    const back = acted(s, { type: 'mark', shell: 'samael', at: 0 }, { type: 'swarm', at: 0 });
    expect([back.ladder.shell, atTheEnd(back), defeatsOf(back.ladder.defeats, 'ghagsheblah')]).toEqual(['samael', false, 1]);
    expect(shellReadout(back, 'choronzon').closed).toBe(true);
  });

  it('says nothing is closed before the player is there', () => {
    const s = hiveOn('golachab', true);
    expect([swarmsTo(s), shellReadout(s, 'choronzon').closed]).toEqual(['ghagsheblah', false]);
  });

  it('lets a save on Nosema or past it play on', () => {
    expect(shellReadout(hiveOn('choronzon', false), 'choronzon')).toMatchObject({ open: true, closed: false });
    const past = hiveOn('choronzon', true);
    expect([swarmsTo(past), shellReadout(past, 'satariel').open, atTheEnd(past)]).toEqual(['satariel', true, false]);
    // One that has gone back down keeps what it freed open, and the next with it.
    expect(shellReadout({ ...past, ladder: { ...past.ladder, shell: 'lilith' } }, 'satariel').open).toBe(true);
  });
});
