import { describe, expect, it } from 'vitest';
import { advanceTo, heldGround, initialState, newGame, stageOf } from './engine';
import { acted } from './cadence.test-helper';

const MIN = 60_000;
const fresh = () => acted(advanceTo(newGame(initialState(5)), 0), { type: 'seeOpening', at: 0 });
const begin = { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 } as const;

describe('a new game’s first hive (#668)', () => {
  it('begins with an Armoury and a Lodge, paid out of its honey, and nothing else changed', () => {
    const s = newGame(initialState(5));
    expect([s.buildings.armoury.level, s.buildings.lodge.level, s.buildings.heart.level, s.buildings.nursery.level]).toEqual([1, 1, 0, 0]);
    expect(s.honey.toNumber()).toBe(300);
    expect({ ...s, honey: null, buildings: null }).toEqual({ ...initialState(5), honey: null, buildings: null });
  });

  it('is only the first shell’s', () => {
    const s = initialState(5, 'lilith');
    expect(newGame(s)).toBe(s);
  });

  it('takes ground in a first session begun with nothing bought, as its card says; without them it takes none', () => {
    const after = (s: ReturnType<typeof fresh>) => heldGround(advanceTo(acted(s, begin), 25 * MIN));
    expect(after(fresh())).toBe(7);
    expect(after(acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 }))).toBe(4);
  });

  it('comes in stages: before the first session, in it, and from its end', () => {
    const s = fresh();
    expect(stageOf(s)).toBe('first');
    const playing = advanceTo(acted(s, begin), 25 * MIN);
    expect(stageOf(playing)).toBe('playing');
    expect(stageOf(acted(playing, { type: 'endFocus', at: 25 * MIN }))).toBe('all');
  });

  it('is whole for a hive that has raised anything itself, one on another shell, and one past the Gate', () => {
    expect(stageOf(acted(fresh(), { type: 'raise', building: 'heart', at: 0 }))).toBe('all');
    expect(stageOf(initialState(5, 'lilith'))).toBe('all');
    expect(stageOf({ ...fresh(), ladder: { ...fresh().ladder, defeats: [{ shell: 'propylaia', vow: 0, credited: 0 }] } })).toBe('all');
  });
});
