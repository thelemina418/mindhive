import { describe, expect, it } from 'vitest';
import { advanceTo, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { crafted, lastCell, oneMoreHers, unscouted } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import { lineRanks, motionOf, PERIOD, phaseOf, STAGGER, workOf } from './work';

const tending = acted(crafted({}, 60, 'propylaia'), { type: 'seeOpening', at: 0 });
const focusing: GameState = advanceTo(acted({ ...tending, hive: { ...tending.hive, builders: 2 } }, { type: 'beginFocus', habit: null, minutes: 25, at: 0 }), 1000);
const at = (caste: string, post: string, edge: string | null = null, path: readonly string[] = []) => ({ caste, post, edge, path });

describe('who is at work (ADR 0026)', () => {
  it('finds no work in tending, where the hive is still', () => {
    expect(workOf(tending)).toBeNull();
    expect(motionOf(workOf(tending), at('soldier', '1,0', '2,0'))).toBeNull();
  });

  it('waves a line that strikes, a builder where work lands, a worker where honey is made; never a champion, an idle soldier or a mark on its way', () => {
    const work = workOf(focusing)!;
    expect(work.paused).toBe(false);
    expect(motionOf(work, at('soldier', '1,0', '2,0'))).toBe('lean');
    // Champions stand over the line; they are not soldiers, and keep still.
    expect(motionOf(work, at('champion', '1,0', '2,0'))).toBeNull();
    expect(motionOf(work, at('harrier', '1,0'))).toBe('lean');
    expect(motionOf(work, at('soldier', '1,0'))).toBeNull();
    expect(motionOf(work, at('soldier', '1,0', '2,0', ['1,1']))).toBeNull();
    const built = [...work.built][0];
    if (built !== undefined) expect(motionOf(work, at('builder', built))).toBe('bob');
    expect(motionOf(work, at('builder', 'nowhere'))).toBeNull();
    const made = [...work.made][0]!;
    expect(motionOf(work, at('worker', made))).toBe('swell');
    expect(motionOf(work, at('worker', 'nowhere'))).toBeNull();
  });

  it('finds work once the shell’s heart is taken with nothing scouted, a session still running: the hive plays on toward her completion (spec 06, Between shells)', () => {
    const fell = advanceTo(acted(advanceTo(oneMoreHers(unscouted(lastCell('gamaliel')), D(1e12)), 0), { type: 'beginFocus', habit: null, minutes: 25, at: 0 }), 60_000);
    expect(fell.session.mode).toBe('focus');
    expect(fell.hive.fellAt).not.toBeNull();
    expect(workOf(fell)).not.toBeNull();
  });

  it('keeps the work through a pause, marked paused, so each wave holds where it is', () => {
    const paused = acted(focusing, { type: 'pause', at: 1000 });
    expect(workOf(paused)?.paused).toBe(true);
  });
});

describe('a wave’s phase', () => {
  it('is a negative delay within one period, so it never restarts on a tick', () => {
    for (const motion of ['lean', 'bob', 'swell'] as const) {
      for (const [x, y] of [[0, 0], [37, -12], [-80, 54]] as const) {
        const ph = phaseOf(motion, x, y, 3);
        expect(ph).toBeLessThanOrEqual(0);
        expect(ph).toBeGreaterThan(-PERIOD[motion]);
      }
    }
  });

  it('leans each soldier in a line in a beat after the one beside it, whatever its spacing', () => {
    expect(phaseOf('lean', 0, 0, 0)).toBeCloseTo(0);
    expect(phaseOf('lean', 99, 99, 1)).toBeCloseTo(-STAGGER);
    expect(phaseOf('lean', 0, 0, 2)).toBeCloseTo(-2 * STAGGER);
  });

  it('ranks each line’s marks along it, across the way they face, one line apart from another', () => {
    // Facing east: a line runs north to south.
    const ranks = lineRanks([
      { id: 1, caste: 'soldier', post: 'a', edge: 'x', turn: 0, x: 0, y: 4 },
      { id: 2, caste: 'soldier', post: 'a', edge: 'x', turn: 0, x: 0, y: -4 },
      { id: 3, caste: 'soldier', post: 'a', edge: 'x', turn: 0, x: 0, y: 0 },
      { id: 4, caste: 'soldier', post: 'a', edge: 'y', turn: 0, x: 0, y: 9 },
      { id: 5, caste: 'champion', post: 'a', edge: 'x', turn: 0, x: 0, y: -9 },
    ]);
    expect([ranks.get(2), ranks.get(3), ranks.get(1)]).toEqual([0, 1, 2]);
    expect(ranks.get(4)).toBe(0);
    expect(ranks.has(5)).toBe(false);
  });
});
