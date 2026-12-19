import { describe, expect, it } from 'vitest';
import { advanceTo, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { crafted } from '../engine/ground.test-helper';
import { motionOf, PERIOD, phaseOf, workOf } from './work';

const tending = acted(crafted({}, 60, 'propylaia'), { type: 'seeOpening', at: 0 });
const focusing: GameState = advanceTo(acted({ ...tending, hive: { ...tending.hive, builders: 2 } }, { type: 'beginFocus', habit: null, minutes: 25, at: 0 }), 1000);
const at = (caste: string, post: string, edge: string | null = null, path: readonly string[] = []) => ({ caste, post, edge, path });

describe('who is at work (ADR 0026)', () => {
  it('finds no work in tending, where the hive is still', () => {
    expect(workOf(tending)).toBeNull();
    expect(motionOf(workOf(tending), at('soldier', '1,0', '2,0'))).toBeNull();
  });

  it('waves a line that strikes, a builder where work lands, a worker where honey is made; never an idle soldier or a mark on its way', () => {
    const work = workOf(focusing)!;
    expect(work.paused).toBe(false);
    expect(motionOf(work, at('soldier', '1,0', '2,0'))).toBe('lean');
    expect(motionOf(work, at('champion', '1,0', '2,0'))).toBe('lean');
    expect(motionOf(work, at('harrier', '1,0'))).toBe('lean');
    expect(motionOf(work, at('soldier', '1,0'))).toBeNull();
    expect(motionOf(work, at('soldier', '1,0', '2,0', ['1,1']))).toBeNull();
    const built = [...work.built][0];
    if (built !== undefined) expect(motionOf(work, at('builder', built))).toBe('rock');
    expect(motionOf(work, at('builder', 'nowhere'))).toBeNull();
    const made = [...work.made][0]!;
    expect(motionOf(work, at('worker', made))).toBe('swell');
    expect(motionOf(work, at('worker', 'nowhere'))).toBeNull();
  });

  it('keeps the work through a pause, marked paused, so each wave holds where it is', () => {
    const paused = acted(focusing, { type: 'pause', at: 1000 });
    expect(workOf(paused)?.paused).toBe(true);
  });
});

describe('a wave’s phase', () => {
  it('is a negative delay within one period, set by where a mark stands, so it travels and never restarts on a tick', () => {
    for (const motion of ['lean', 'rock', 'swell'] as const) {
      for (const [x, y] of [[0, 0], [37, -12], [-80, 54]] as const) {
        const ph = phaseOf(motion, x, y, 30);
        expect(ph).toBeLessThanOrEqual(0);
        expect(ph).toBeGreaterThan(-PERIOD[motion]);
      }
    }
    // Marks along a line (across the way they face, east) stand at different places in the wave; marks one behind the other, the same.
    expect(phaseOf('lean', 0, 0, 0)).not.toBe(phaseOf('lean', 0, 3, 0));
    expect(phaseOf('lean', 0, 0, 0)).toBe(phaseOf('lean', 3, 0, 0));
  });
});
