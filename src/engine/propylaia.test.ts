/**
 * Propylaia, the threshold (spec 06, Propylaia, the threshold; #305): first on the
 * ladder at place −1, open from the start, her first defeat opening Lilith,
 * and saves from before her neither sent back nor credited with her fall.
 */
import { describe, expect, it } from 'vitest';
import { achievementsHeld, advance, advanceTo, bounty, goal, grimoireEntries, initialState, inBivouac, ladderReadout, nextUp, opens, permits, shellById, shellOf, showsSwarm, TUNING, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { lastCell } from './ground.test-helper';
import { createSaveStore } from '../save/store';
import { fakeStorage } from '../save/store.test-helper';

const AT = 15 * 60_000;

/** `s` with its shell fallen in a 15-minute untimed session, the report dismissed: tending, Swarm offered. */
const fell = (s: GameState): GameState => {
  const begun = acted(advanceTo(s, 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(begun, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT });
};

/** `s` fallen and swarmed: the bivouac. */
const swarmed = (s: GameState): GameState => acted(fell(s), { type: 'swarm', at: AT });

/** `state` exported and imported again through the save. */
const reloaded = (state: GameState) => createSaveStore(fakeStorage()).importText(createSaveStore(fakeStorage()).exportText(state));

const shells = (s: GameState) => ladderReadout(s).filter((r) => r.open).map((r) => `${r.name} · ${r.defeats} · ${r.bounty}${r.chosen ? ' · chosen' : ''}`);

describe('Propylaia on the ladder', () => {
  it('stands first at place −1, averse to no sphere, with no number', () => {
    const propylaia = shellById('propylaia');
    expect([propylaia.place, propylaia.name, propylaia.averse]).toEqual([-1, 'Propylaia', null]);
    expect(shellById('lilith').place).toBe(0);
    expect(shellById('shell-11').name).toBe('Shell 11');
  });

  it('holds one rung softer than Lilith and costs one rung less; her first bounty buys Fecund’s first level (provisional, #308)', () => {
    const [propylaia, lilith] = [shellById('propylaia'), shellById('lilith')];
    // One rung down the ladder's holds table: Propylaia's entry is its first, Lilith's its second.
    expect(propylaia.holds.base).toBeCloseTo((lilith.holds.base * TUNING.ladder.holds[0]!) / TUNING.ladder.holds[1]!);
    expect(propylaia.holds.base).toBeLessThan(lilith.holds.base);
    expect(propylaia.prices).toBeCloseTo(1 / TUNING.ladder.prices);
    expect(bounty(propylaia, 0, [])).toBe(6);
    expect(bounty(propylaia, 0, [])).toBeGreaterThanOrEqual(TUNING.queen.fecund.price);
  });
});

describe('a new game (#305)', () => {
  const fresh = initialState(5);

  it('starts on Propylaia, open from the start, Lilith not yet open, the comb’s line the Goal', () => {
    expect(shellOf(fresh).name).toBe('Propylaia');
    expect(opens(fresh.ladder.defeats, 'propylaia')).toBe(true);
    expect(opens(fresh.ladder.defeats, 'lilith')).toBe(false);
    // Her start's 160 honey covers her comb's 150 ÷ 1.75 ≈ 86 (#340), so the buildings show and the comb's line leads.
    expect(goal(fresh)).toBe('Place a comb on a deposit');
    expect(grimoireEntries(fresh).map((e) => e.concept)).toContain('Propylaia');
    expect(grimoireEntries(fresh).map((e) => e.concept)).not.toContain('Lilith');
  });

  it('fixes her court’s ×4 deposit on every seed', () => {
    for (const seed of [0, 1, 2, 3, 4, 5]) expect(initialState(seed).map.cells['3,-2']!.yield).toBe(4);
  });

  it('pays her bounty when she falls, opens Lilith, and swarms to the bivouac with Lilith chosen', () => {
    const down = fell(lastCell('propylaia'));
    expect(down.ladder.defeats.map((d) => d.shell)).toEqual(['propylaia']);
    expect(down.jelly.toNumber()).toBeGreaterThanOrEqual(6);
    expect(goal(down)).toBe('Swarm');
    expect(opens(down.ladder.defeats, 'lilith')).toBe(true);
    expect(opens(down.ladder.defeats, 'gamaliel')).toBe(false);
    const b = acted(down, { type: 'swarm', at: AT });
    expect(inBivouac(b)).toBe(true);
    expect(shells(b)).toEqual(['Propylaia · 1 · 1', 'Lilith · 0 · 10 · chosen']);
    expect(goal(b)).toBe("Take Lilith's heart");
    // The whole loop in the first session or two: her bounty buys the first Queen power.
    expect(permits(b, { type: 'buyPower', power: 'fecund' })).toBe(true);
  });
});

describe('a save from before Propylaia (#305: opened, not defeated)', () => {
  it('past Lilith’s first defeat: keeps every shell it had open and its next shell up, and gains Propylaia, not fallen', () => {
    const b = swarmed(lastCell('lilith'));
    const { defeats } = b.ladder;
    expect(defeats.map((d) => d.shell)).toEqual(['lilith']);
    expect(['propylaia', 'lilith', 'gamaliel', 'samael'].map((id) => opens(defeats, id as 'propylaia'))).toEqual([true, true, true, false]);
    expect(nextUp(defeats)).toBe('gamaliel');
    expect(shells(b)).toEqual(['Propylaia · 0 · 6', 'Lilith · 1 · 3', 'Gamaliel · 0 · 18 · chosen']);
    expect(reloaded(b)).toEqual({ ok: true, state: b });
    // Her first defeat, taken later, is her first: her full bounty, and no Iterum for one fall.
    const later = fell({ ...lastCell('propylaia'), ladder: { shell: 'propylaia', defeats }, jelly: b.jelly });
    expect(later.ladder.defeats.map((d) => d.shell)).toEqual(['lilith', 'propylaia']);
    expect(later.jelly.toNumber() - b.jelly.toNumber()).toBeGreaterThanOrEqual(6);
    expect(achievementsHeld(later)).not.toContain('iterum');
  });

  it('mid-attempt on Lilith, not yet beaten: plays on to her fall, then lists Propylaia open beside Lilith and Gamaliel, Gamaliel chosen', () => {
    const mid = advance(initialState(5, 'lilith'), 60, 'focus');
    expect(mid.ladder).toEqual({ shell: 'lilith', defeats: [] });
    expect(showsSwarm(mid)).toBe(false);
    // 160 honey covers Lilith's comb at 150, so the comb's line leads there too.
    expect(goal(initialState(5, 'lilith'))).toBe('Place a comb on a deposit');
    expect(grimoireEntries(mid).map((e) => e.concept)).toEqual(expect.arrayContaining(['Propylaia', 'Lilith']));
    expect(reloaded(mid)).toEqual({ ok: true, state: mid });
    const b = swarmed(lastCell('lilith'));
    expect(shells(b)).toEqual(['Propylaia · 0 · 6', 'Lilith · 1 · 3', 'Gamaliel · 0 · 18 · chosen']);
    expect(opens(b.ladder.defeats, 'gamaliel')).toBe(true);
  });
});
