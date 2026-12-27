/** What the map keeps from frame to frame, let go when the ground is new (#471): a swarm in tending, in a session or in a breather lays out another map, and nothing drawn on the last one is carried onto it. */
import { describe, expect, it } from 'vitest';
import { advanceTo, fallen, type GameState, type ShellId } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { lastCell, staysOn } from '../engine/ground.test-helper';
import { flourish } from './flourish';
import { happen } from './happenings';
import { settle } from './marks';
import { hatchingOf } from './NextBee';

const MIN = 60_000;

/** Lilith's last cell, a deposit in the ground held, with `shell` marked for its fall. */
const falling = (shell: ShellId): GameState => {
  const s = lastCell();
  return shell === 'gamaliel' ? s : acted({ ...s, ladder: { ...s.ladder, defeats: [{ shell: 'lilith', vows: {}, credited: 0 }] } }, { type: 'mark', shell, at: 0 });
};

/** Swarmed by hand in tending: fallen Lilith left for `shell`. */
function inTending(shell: ShellId): [GameState, GameState] {
  const begun = acted(advanceTo(staysOn(lastCell()), 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
  const fell = acted(advanceTo(begun, 15 * MIN), { type: 'endFocus', at: 15 * MIN }, { type: 'dismiss', at: 15 * MIN }, ...(shell === 'gamaliel' ? [] : [{ type: 'mark' as const, shell, at: 15 * MIN }]));
  expect(fallen(fell)).toBe(true);
  return [fell, acted(fell, { type: 'swarm', at: 15 * MIN })];
}

/** Swarmed by itself as the shell falls in the first second of a focus session. */
function inSession(shell: ShellId): [GameState, GameState] {
  const begun = acted(advanceTo(falling(shell), 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 });
  return [begun, advanceTo(begun, 5_000)];
}

/** Swarmed by itself as the shell falls in the first second of a breather, the breather banked by a session played before its last cell was set by hand. */
function inBreather(shell: ShellId): [GameState, GameState] {
  const last = falling(shell);
  const rested = acted(advanceTo(lastCell(), 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
  const banked = acted(advanceTo(rested, 15 * MIN), { type: 'endFocus', at: 15 * MIN }, { type: 'dismiss', at: 15 * MIN });
  const onLast: GameState = { ...last, clock: banked.clock, banked: banked.banked };
  const taken = acted(onLast, { type: 'takeBreather', at: 15 * MIN });
  return [taken, advanceTo(taken, 15 * MIN + 5_000)];
}

const SWARMS = { 'in tending': inTending, 'in a session': inSession, 'in a breather': inBreather } as const;

describe.each(Object.entries(SWARMS))('a swarm %s (#471)', (_, swarmed) => {
  // On to another shell, and to a fresh one of the same: only the ground's seed tells the second from the first.
  it.each(['gamaliel', 'lilith'] as const)('to %s leaves no mark on a cell the hive doesn’t hold, now or later', (shell) => {
    const [before, after] = swarmed(shell);
    expect(after.ladder.shell).toBe(shell);
    expect(after.map.seed).not.toBe(before.map.seed);
    const old = settle(null, before, 0);
    expect(old.marks.some((m) => after.map.cells[m.cell]?.side !== 'hive')).toBe(true);
    let sw = settle(old, after, 1 / 60);
    for (let t = 0; t < 40; t++) {
      for (const m of sw.marks) expect(after.map.cells[m.cell]?.side, `mark ${m.id} on ${m.cell}`).toBe('hive');
      sw = settle(sw, after, 0.5 * (t + 1));
    }
  });

  it.each(['gamaliel', 'lilith'] as const)('to %s draws no flourish, names no cell and raises no bee for what the old map held', (shell) => {
    const [before, after] = swarmed(shell);
    expect(flourish(flourish(null, before, 0), after, 10).running).toEqual([]);
    expect(happen(happen(null, before, 0), after, 10).named).toBeNull();
    // A new hive that begins with more bees than the last one had hatched none of them now.
    const larger = { ...after, hive: { ...after.hive, brood: before.hive.brood + 100 } };
    const { memo } = hatchingOf(null, before);
    expect(hatchingOf({ ...memo, hatched: 7 }, larger).memo.hatched).toBeNull();
  });
});
