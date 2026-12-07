import { describe, expect, it } from 'vitest';
import { advance, advanceTo, fallen, grimoireEntries, heartOf, mapCells, returnReport, shellById, type Cell, type GameState, type ShellId } from './engine';
import { acted } from './cadence.test-helper';
import { crafted } from './ground.test-helper';
import { D, ZERO } from './num';

/** `shell` (seed 5) with the hive holding every cell but its heart, struck down to a hold of 1: it falls in the first second struck. */
const lastCell = (shell: ShellId = 'lilith'): GameState => {
  const heart = heartOf(shellById(shell));
  const cells: Record<string, Partial<Cell>> = Object.fromEntries(mapCells(shellById(shell)).map(({ key }) => [key, key === heart ? { hold: D(1) } : { side: 'hive', yield: 1 }]));
  return crafted(cells, 400, shell);
};

const jelly = (s: GameState): number => s.jelly.toNumber();

const MIN = 60_000;

/** `state` focused from 0 for `minutes` of a 25-minute session on no habit, then ended. */
const sessionOf = (state: GameState, minutes: number): GameState => {
  const s = acted(advanceTo(state, 0), { type: 'beginFocus', habit: null, minutes: 25, at: 0 });
  return acted(advanceTo(s, minutes * MIN), { type: 'endFocus', at: minutes * MIN });
};

describe('defeat and its bounty (spec 06, Bounty)', () => {
  it('records the defeat when the heart is taken, pays the full bounty once, and stops play', () => {
    const s = { ...lastCell(), credited: 600 };
    expect(s.ladder.defeats).toEqual([]);
    expect(s.jelly).toEqual(ZERO);
    const fell = advance(s, 1, 'breather');
    expect(fallen(fell)).toBe(true);
    expect(fell.ladder.defeats).toEqual([{ shell: 'lilith', vows: [], credited: 600 }]);
    // Lilith's first bounty: bounty.base, 10.
    expect(jelly(fell)).toBe(10);
    // Nothing more plays, and no bounty is paid again: only tribute (tribute.test.ts), 0.2 an hour.
    const later = advance(fell, 3600, 'breather');
    expect(later.ladder).toBe(fell.ladder);
    expect(jelly(later)).toBeCloseTo(10.2, 9);
    expect(later.map).toBe(fell.map);
  });

  it('pays a second defeat of the same shell the first × bounty.repeat, rounded to whole jelly', () => {
    const s = lastCell();
    const again = { ...s, ladder: { ...s.ladder, defeats: [{ shell: 'lilith' as const, vows: [], credited: 0 }] }, jelly: D(10) };
    const fell = advance(again, 1, 'breather');
    expect(fell.ladder.defeats).toHaveLength(2);
    // 10 × 0.25 = 2.5, rounded to 3.
    expect(jelly(fell)).toBe(13);
  });

  it('pays a later shell’s first defeat more than an earlier one’s', () => {
    const paid = (shell: ShellId) => jelly(advance(lastCell(shell), 1, 'breather'));
    // 10 × 1.8^place, rounded: 10, 18, 32.
    expect([paid('lilith'), paid('gamaliel'), paid('samael')]).toEqual([10, 18, 32]);
    expect(paid('ghagsheblah')).toBeGreaterThan(paid('golachab'));
  });

  it('pays only a defeat of that shell less: another shell’s defeats leave its first bounty whole', () => {
    const s = lastCell('gamaliel');
    const before = { ...s, ladder: { ...s.ladder, defeats: [{ shell: 'lilith' as const, vows: [], credited: 0 }] } };
    expect(jelly(advance(before, 1, 'breather'))).toBe(18);
  });
});

describe('the return report of a fall (spec 06, The return report)', () => {
  it('shows the fall and the bounty it paid', () => {
    const ended = sessionOf(lastCell('gamaliel'), 2);
    const lines = returnReport(ended);
    expect(lines[0]).toEqual({ kind: 'falls', name: 'Gamaliel falls', value: '1 min in', detail: null });
    expect(lines.find((l) => l.kind === 'bounty')).toEqual({ kind: 'bounty', name: 'Royal jelly', value: '+18', detail: 'bounty' });
  });

  it('shows no bounty for a session after the fall, nor for one before any', () => {
    const fell = acted(sessionOf(lastCell(), 2), { type: 'dismiss', at: 2 * MIN });
    const after = acted(advanceTo(fell, 3 * MIN), { type: 'beginFocus', habit: null, minutes: 25, at: 3 * MIN });
    const ended = acted(advanceTo(after, 13 * MIN), { type: 'endFocus', at: 13 * MIN });
    expect(returnReport(ended).map((l) => l.kind)).not.toContain('bounty');
    const standing = sessionOf(crafted({}, 400), 10);
    expect(returnReport(standing).map((l) => l.kind)).not.toContain('bounty');
  });
});

describe('the Grimoire’s royal jelly and bounty (spec 06, Grimoire)', () => {
  const listed = (s: GameState) => grimoireEntries(s).map((e) => e.concept as string);

  it('lists Royal jelly and Bounty from the first defeat, unread, and not before', () => {
    const s = advanceTo(lastCell(), 0);
    expect(listed(s)).not.toContain('Royal jelly');
    expect(listed(s)).not.toContain('Bounty');
    const fell = advance(s, 1, 'breather');
    expect(grimoireEntries(fell).filter((e) => e.concept === 'Royal jelly' || e.concept === 'Bounty')).toEqual([
      { concept: 'Royal jelly', seen: false },
      { concept: 'Bounty', seen: false },
    ]);
  });
});
