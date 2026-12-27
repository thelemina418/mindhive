import { describe, expect, it } from 'vitest';
import { advance, advanceTo, grimoireEntries, returnReport, type GameState, type ShellId } from './engine';
import { acted } from './cadence.test-helper';
import { crafted, lastCell } from './ground.test-helper';
import { D, ZERO } from './num';


const jelly = (s: GameState): number => s.jelly.toNumber();

const MIN = 60_000;

/** `state` focused from 0 for `minutes` of a 25-minute session on no habit, then ended. */
const sessionOf = (state: GameState, minutes: number): GameState => {
  const s = acted(advanceTo(state, 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 });
  return acted(advanceTo(s, minutes * MIN), { type: 'endFocus', at: minutes * MIN });
};

describe('defeat and its bounty (spec 06, Bounty)', () => {
  it('records the defeat when the heart is taken, and pays the full bounty once', () => {
    const s = { ...lastCell(), credited: 600 };
    expect(s.ladder.defeats).toEqual([]);
    expect(s.jelly).toEqual(ZERO);
    const fell = advance(s, 1, 'breather');
    expect(fell.hive.fellAt).toBeNull();
    expect(fell.ladder.defeats).toEqual([{ shell: 'lilith', vows: {}, credited: 600 }]);
    // Lilith's first bounty: bounty.base, 30.
    expect(jelly(fell)).toBe(30);
    // The hive swarms on to Gamaliel; no bounty is paid again, and nothing over time.
    expect(fell.ladder.shell).toBe('gamaliel');
    const later = advance(fell, 600, 'breather');
    expect(later.ladder.defeats).toEqual(fell.ladder.defeats);
    expect(jelly(later)).toBe(30);
  });

  it('pays a second defeat of the same shell the first × bounty.repeat, rounded to whole jelly', () => {
    const s = lastCell();
    const again = { ...s, ladder: { ...s.ladder, defeats: [{ shell: 'lilith' as const, vows: {}, credited: 0 }] }, jelly: D(10) };
    const fell = advance(again, 1, 'breather');
    expect(fell.ladder.defeats).toHaveLength(2);
    // 30 × 0.25 = 7.5, rounded to 8.
    expect(jelly(fell)).toBe(18);
  });

  it('pays a later shell’s first defeat more than an earlier one’s', () => {
    const paid = (shell: ShellId) => jelly(advance(lastCell(shell), 1, 'breather'));
    // 30 × 2^place, Propylaia at place −1.
    expect([paid('propylaia'), paid('lilith'), paid('gamaliel'), paid('samael')]).toEqual([15, 30, 60, 120]);
    expect(paid('ghagsheblah')).toBeGreaterThan(paid('golachab'));
  });

  it('pays only a defeat of that shell less: another shell’s defeats leave its first bounty whole', () => {
    const s = lastCell('gamaliel');
    const before = { ...s, ladder: { ...s.ladder, defeats: [{ shell: 'lilith' as const, vows: {}, credited: 0 }] } };
    expect(jelly(advance(before, 1, 'breather'))).toBe(60);
  });
});

describe('the return report of a fall (spec 06, The return report)', () => {
  it('shows the fall and the bounty it paid', () => {
    const ended = sessionOf(lastCell('gamaliel'), 2);
    const lines = returnReport(ended);
    expect(lines[0]).toEqual({ kind: 'falls', name: 'Gamaliel banished', value: '1 min in', detail: null });
    expect(lines.find((l) => l.kind === 'bounty')).toEqual({ kind: 'bounty', name: 'Royal jelly', value: '+60', detail: 'bounty' });
  });

  it('shows no bounty for a session after the fall, nor for one before any', () => {
    const fell = acted(sessionOf(lastCell(), 2), { type: 'dismiss', at: 2 * MIN });
    const after = acted(advanceTo(fell, 3 * MIN), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 3 * MIN });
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
