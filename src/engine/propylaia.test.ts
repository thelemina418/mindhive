/**
 * Propylaia, the threshold (spec 06, Propylaia, the threshold; #305): first on the
 * ladder at place −1, open from the start, the shell's first defeat opening Lilith,
 * and saves from before it neither sent back nor credited with its fall.
 */
import { describe, expect, it } from 'vitest';
import { achievementsHeld, demonsOf, depthOf, levelPrice, malphasHolds, fullShellHold, shellRecoveryOn, advance, advanceTo, bounty, goal, grimoireEntries, initialState, ladderReadout, nextUp, opens, permits, shellById, shellOf, showsSwarm, TUNING, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { lastCell, propylaiaHold } from './ground.test-helper';
import { createSaveStore } from '../save/store';
import { fakeStorage } from '../save/store.test-helper';

const AT = 15 * 60_000;

/** `s` with its shell fallen in a 15-minute untimed session, the report dismissed. */
const fell = (s: GameState): GameState => {
  const begun = acted(advanceTo(s, 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(begun, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT });
};

/** `s` fallen, and swarmed from to the highest open shell: the first tending on the shell above. */
const swarmed = (s: GameState): GameState => acted(fell(s), { type: 'swarm', at: AT });

/** `state` exported and imported again through the save. */
const reloaded = (state: GameState) => createSaveStore(fakeStorage()).importText(createSaveStore(fakeStorage()).exportText(state));

const shells = (s: GameState) => ladderReadout(s).filter((r) => r.open).map((r) => `${r.name} · ${r.defeats} · ${r.bounty}${r.marked ? ' · marked' : ''}`);

describe('Propylaia on the ladder', () => {
  it('stands first at place −1, no enemy of bees, with no number', () => {
    const propylaia = shellById('propylaia');
    expect([propylaia.place, propylaia.name, propylaia.creature]).toEqual([-1, 'The Gate', null]);
    expect(shellById('lilith').place).toBe(0);
    expect(shellById('shell-11').name).toBe('Hollow 11');
  });

  it('costs one rung less than Lilith; its first bounty buys three Queen powers’ first levels', () => {
    const [propylaia, lilith] = [shellById('propylaia'), shellById('lilith')];
    // The shell's prices are as played (#352): one rung at the old 1.75 under Lilith's, not `ladder.prices`.
    expect(propylaia.prices).toBeCloseTo(1 / 1.75);
    // Both as played: a plain cell of the shell's holds less than one of Lilith's at the same depth, at every depth it has.
    for (let depth = 1; depth <= depthOf(propylaia, '7,0'); depth++) expect(propylaiaHold(depth), String(depth)).toBeLessThan(lilith.holds.base * lilith.holds.growth ** depth);
    expect(bounty(propylaia, [])).toBe(15);
    expect(bounty(propylaia, [])).toBe(3 * TUNING.queen.price);
  });
});

describe('Propylaia as played (spec 02, The tended hive; spec 06, As played)', () => {
  const propylaia = shellById('propylaia');
  const fresh = initialState(5);

  it('holds 1,400 × 1.055 a depth, its heart ×1.5 of it and its Malphas door ×3 (#477, #520, #622)', () => {
    const hold = (key: string) => fullShellHold(propylaia, key).toNumber();
    expect([hold('2,0'), hold('3,0'), hold('5,1'), hold('7,0')]).toEqual(['2,0', '3,0', '5,1', '7,0'].map((key) => expect.closeTo(1400 * 1.055 ** Math.min(depthOf(propylaia, key), depthOf(propylaia, '6,0')), 9)));
    expect(hold('6,0')).toBeCloseTo(1400 * 1.055 ** depthOf(propylaia, '6,0') * 1.5, 9);
    expect(hold('4,0')).toBeCloseTo(1400 * 1.055 ** 4 * 3, 9);
    expect(fresh.map.cells['4,0']!.hold.toNumber()).toBe(hold('4,0'));
    // Every other shell's Malphas holds the shared ×1.5.
    expect(malphasHolds(shellById('lilith'))).toBe(TUNING.demons.malphas);
  });

  it('begins an attempt with its own bees and honey, Lilith with as much, Gamaliel and those up to Gha’agsheblah with more honey, and every shell past them with the shared start (#477, #479, #482, #489)', () => {
    expect([fresh.hive.brood, fresh.honey.toNumber()]).toEqual([36, 540]);
    const lilith = initialState(5, 'lilith');
    expect([lilith.hive.brood, lilith.honey.toNumber()]).toEqual([36, 540]);
    const gamaliel = initialState(5, 'gamaliel');
    // A first level for each of the shell's first three cells, and one of them raised again.
    expect([gamaliel.hive.brood, gamaliel.honey.toNumber()]).toEqual([36, 3 * 120 + 420]);
    for (const id of ['samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah'] as const) {
      const start = initialState(5, id);
      expect([start.hive.brood, start.honey.toNumber()], id).toEqual([36, 900]);
    }
    const choronzon = initialState(5, 'choronzon');
    expect([choronzon.hive.brood, choronzon.honey.toNumber()]).toEqual([TUNING.brood.start, TUNING.honey.start]);
    // Enough for each of the four first levels, or for two levels of one.
    expect(levelPrice(0).mul(4).toNumber()).toBeLessThanOrEqual(540);
    expect(levelPrice(0).add(levelPrice(1)).toNumber()).toBeLessThanOrEqual(540);
  });

  it('recovers 0.25% of full hold a second', () => {
    expect(shellRecoveryOn(fresh, '2,0')).toBeCloseTo(0.0025 * propylaiaHold(2), 9);
    expect(shellRecoveryOn(fresh, '4,0')).toBeCloseTo(0.0025 * propylaiaHold(4) * 3, 9);
  });

  it('fixes the shell’s two deposits, in its court and its chamber, and rolls none else, on every seed', () => {
    for (const seed of [0, 1, 2, 3, 4, 5, 6, 7]) {
      const deposits = Object.entries(initialState(seed).map.cells).filter(([, c]) => c.yield > 1).map(([k, c]) => `${k} ×${c.yield}`);
      expect(deposits.sort()).toEqual(['3,-2 ×4', '4,2 ×4']);
    }
  });

  it('stands the shell’s three demons: Malphas at its door, Bael and Buer beside its heart', () => {
    expect(demonsOf(propylaia)).toEqual({ '4,0': 'malphas', '5,1': 'bael', '6,-1': 'buer' });
    // Lilith's are its own as played (#344; spec 06, Lilith, as played).
    expect(demonsOf(shellById('lilith'))).toEqual({ '6,0': 'buer', '8,0': 'malphas', '10,0': 'bael', '11,-1': 'buer' });
  });
});

describe('a new game (#305)', () => {
  const fresh = initialState(5);

  it('starts on Propylaia, open from the start, Lilith not yet open, its heart the Goal', () => {
    expect(shellOf(fresh).name).toBe('The Gate');
    expect(opens(fresh.ladder.defeats, 'propylaia')).toBe(true);
    expect(opens(fresh.ladder.defeats, 'lilith')).toBe(false);
    // The free point shows the buildings, but no deposit is held yet: the shell's heart leads (spec 06, The first Goal).
    expect(goal(fresh)).toBe("Pass the Gate");
    expect(grimoireEntries(fresh).map((e) => e.concept)).toContain('Propylaia');
    expect(grimoireEntries(fresh).map((e) => e.concept)).not.toContain('Lilith');
  });

  it('fixes the ×4 deposit of its court on every seed', () => {
    for (const seed of [0, 1, 2, 3, 4, 5]) expect(initialState(seed).map.cells['3,-2']!.yield).toBe(4);
  });

  it('pays the shell’s bounty when it falls, opens Lilith, and waits there for the first swarm, by hand to Lilith (#503)', () => {
    const down = fell(lastCell('propylaia'));
    expect(down.ladder.defeats.map((d) => d.shell)).toEqual(['propylaia']);
    expect(down.jelly.toNumber()).toBeGreaterThanOrEqual(15);
    expect(goal(down)).toBe('Swarm to Galleria');
    expect(opens(down.ladder.defeats, 'lilith')).toBe(true);
    expect(opens(down.ladder.defeats, 'gamaliel')).toBe(false);
    const waits = down;
    expect(waits.ladder.shell).toBe('propylaia');
    expect(waits.mark).toBe('highest');
    // Waiting is not staying for the shell's completion: its last cell pays its bounty and no more.
    expect(waits.jelly.toNumber()).toBe(15);
    expect(waits.ladder.completions).toEqual([]);
    const b = acted(waits, { type: 'swarm', at: AT });
    expect(b.ladder.shell).toBe('lilith');
    expect(shells(b)).toEqual(['The Gate · 1 · 4', 'Galleria · 0 · 30']);
    expect(goal(b)).toBe("Banish Galleria");
    // The whole loop in the first session or two: the shell's bounty buys the first Queen powers.
    expect(permits(b, { type: 'buyPower', power: 'Venus' })).toBe(true);
    // Taken again, the shell falls as any shell does.
    const again = fell({ ...lastCell('propylaia'), ladder: b.ladder.shell === 'lilith' ? { ...b.ladder, shell: 'propylaia' } : b.ladder });
    expect(again.ladder.defeats).toHaveLength(2);
    expect(goal(again)).toBe('Swarm to Galleria');
  });
});

describe('a save from before Propylaia (#305: opened, not defeated)', () => {
  it('past Lilith’s first defeat: keeps every shell it had open and its next shell up, and gains Propylaia, not fallen', () => {
    const b = swarmed(lastCell('lilith'));
    const { defeats } = b.ladder;
    expect(defeats.map((d) => d.shell)).toEqual(['lilith']);
    expect(['propylaia', 'lilith', 'gamaliel', 'samael'].map((id) => opens(defeats, id as 'propylaia'))).toEqual([true, true, true, false]);
    expect(nextUp(defeats)).toBe('gamaliel');
    expect(shells(b)).toEqual(['The Gate · 0 · 15', 'Galleria · 1 · 8', 'Braula · 0 · 60']);
    expect(reloaded(b)).toEqual({ ok: true, state: b });
    // The shell's first defeat, taken later, is its first: its full bounty, and no Iterum for one fall.
    const later = fell({ ...lastCell('propylaia'), ladder: { shell: 'propylaia', defeats, completions: [], reliquaries: {} }, jelly: b.jelly });
    expect(later.ladder.defeats.map((d) => d.shell)).toEqual(['lilith', 'propylaia']);
    expect(later.jelly.toNumber() - b.jelly.toNumber()).toBeGreaterThanOrEqual(15);
    expect(achievementsHeld(later)).not.toContain('iterum');
  });

  it('mid-attempt on Lilith, not yet beaten: plays on to its fall, then lists Propylaia open beside Lilith and Gamaliel, the hive on Gamaliel', () => {
    const mid = advance(initialState(5, 'lilith'), 60, 'focus');
    expect(mid.ladder).toEqual({ shell: 'lilith', defeats: [], completions: [], reliquaries: {} });
    expect(showsSwarm(mid)).toBe(false);
    // No deposit held on a new attempt on Lilith either: its heart leads.
    expect(goal(initialState(5, 'lilith'))).toBe("Banish Galleria");
    expect(grimoireEntries(mid).map((e) => e.concept)).toEqual(expect.arrayContaining(['Propylaia', 'Lilith']));
    expect(reloaded(mid)).toEqual({ ok: true, state: mid });
    const b = swarmed(lastCell('lilith'));
    expect(shells(b)).toEqual(['The Gate · 0 · 15', 'Galleria · 1 · 8', 'Braula · 0 · 60']);
    expect(opens(b.ladder.defeats, 'gamaliel')).toBe(true);
  });
});
