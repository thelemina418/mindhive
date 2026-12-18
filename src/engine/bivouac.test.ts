import { describe, expect, it } from 'vitest';
import { advance, advanceTo, goal, grimoireEntries, initialState, inBivouac, ladderReadout, layOut, mapCells, permits, shellById, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { lastCell } from './ground.test-helper';
import { D } from './num';

const MIN = 60_000;
const AT = 15 * MIN;

/** Lilith fallen in a 15-minute untimed session, its report dismissed, and the hive swarmed at 15 minutes: the bivouac, Gamaliel chosen. */
const bivouac = (): GameState => {
  const s = acted(advanceTo(lastCell(), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(s, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT }, { type: 'swarm', at: AT });
};

describe('choosing the next shell (spec 06, The bivouac)', () => {
  it('reads every named shell on the Tree, open or not, and the numbered cell, the next up chosen', () => {
    const cells = ladderReadout(bivouac());
    expect(cells.map((r) => r.name)).toEqual(['Propylaia', 'Lilith', 'Gamaliel', 'Samael', "A'arab Zaraq", 'Thagirion', 'Golachab', "Gha'agsheblah", 'Choronzon', 'Satariel', 'Ghagiel', 'Thaumiel', 'Shell 11']);
    expect(cells.filter((r) => r.open)).toEqual([
      // Lilith fell on a game begun on her, as before Propylaia: Propylaia is open, not fallen, and pays her first bounty, 10 ÷ 1.8 (#305).
      { shell: 'propylaia', name: 'Propylaia', averse: null, open: true, defeats: 0, bounty: 6, chosen: false },
      // Lilith's second defeat pays 10 × 0.25, rounded.
      { shell: 'lilith', name: 'Lilith', averse: 'Malkuth', open: true, defeats: 1, bounty: 3, chosen: false },
      // Gamaliel's first pays 10 × 1.8.
      { shell: 'gamaliel', name: 'Gamaliel', averse: 'Yesod', open: true, defeats: 0, bounty: 18, chosen: true },
    ]);
    expect(cells.find((r) => r.shell === 'choronzon')).toMatchObject({ averse: "Da'ath", open: false, defeats: 0 });
    expect(cells.at(-1)).toMatchObject({ shell: 'shell-11', averse: null, open: false });
  });

  it('chooses only a shell defeated or the next one up, and only in the bivouac', () => {
    const b = bivouac();
    expect(permits(b, { type: 'chooseShell', shell: 'lilith' })).toBe(true);
    expect(permits(b, { type: 'chooseShell', shell: 'samael' })).toEqual({ refused: true });
    expect(permits(b, { type: 'chooseShell', shell: 'gamaliel' })).toEqual({ refused: true });
    const left = acted(b, { type: 'leaveBivouac', at: AT });
    expect(permits(left, { type: 'chooseShell', shell: 'lilith' })).toEqual({ refused: true });
  });

  it('never opens a shell on jelly', () => {
    const rich = { ...bivouac(), jelly: D(1e9) };
    expect(permits(rich, { type: 'chooseShell', shell: 'samael' })).toEqual({ refused: true });
    expect(ladderReadout(rich).filter((r) => r.open).map((r) => r.shell)).toEqual(['propylaia', 'lilith', 'gamaliel']);
  });

  it('shows the chosen shell’s layout and names its heart in the Goal', () => {
    const b = bivouac();
    expect(goal(b)).toBe("Take Gamaliel's heart");
    const lilith = acted(b, { type: 'chooseShell', shell: 'lilith', at: AT });
    expect(lilith.map).toEqual(layOut(b.map.seed, shellById('lilith')));
    expect(goal(lilith)).toBe("Take Lilith's heart");
    expect(ladderReadout(lilith).find((r) => r.chosen)?.shell).toBe('lilith');
  });

  it('brings each shell’s Grimoire entry as it opens', () => {
    const names = (s: GameState) => grimoireEntries(s).map((e) => e.concept);
    expect(names(initialState())).not.toContain('Gamaliel');
    expect(names(bivouac())).toContain('Gamaliel');
    expect(names(bivouac())).not.toContain('Samael');
  });
});

describe('leaving the bivouac (spec 06, The bivouac)', () => {
  it('begins the attempt on the chosen shell in tending, laid out from its table entry', () => {
    const b = bivouac();
    const left = acted(b, { type: 'leaveBivouac', at: AT });
    expect(inBivouac(left)).toBe(false);
    expect(left.session.mode).toBe('tending');
    expect(left.ladder.shell).toBe('gamaliel');
    expect(left.map).toEqual(layOut(b.map.seed, shellById('gamaliel')));
    expect(Object.keys(left.map.cells)).toHaveLength(mapCells(shellById('gamaliel')).length);
    expect(left.buildings).toEqual({});
    expect(left.sites).toEqual({});
    expect(left.temenos).toBe('none');
    // No honey, so no buildings panel yet: the comb's line waits for it (#305).
    expect(goal(left)).toBe("Take Gamaliel's heart");
    expect(permits(left, { type: 'beginFocus', habit: null, minutes: null })).toBe(true);
    expect(permits(left, { type: 'takeBreather' })).toBe(true);
  });

  it('keeps a rally marker on the new ground, and clears one off it', () => {
    const onGamaliel = acted(bivouac(), { type: 'leaveBivouac', at: AT });
    // 15,0: on Gamaliel's ground (beside her heart), off Lilith's.
    const far = acted(onGamaliel, { type: 'setRally', rally: '15,0', at: AT }, { type: 'swarm', at: AT });
    expect(far.orders.rally).toBe('15,0');
    expect(acted(far, { type: 'leaveBivouac', at: AT }).orders.rally).toBe('15,0');
    expect(acted(far, { type: 'chooseShell', shell: 'lilith', at: AT }, { type: 'leaveBivouac', at: AT }).orders.rally).toBeNull();
    const near = acted(onGamaliel, { type: 'setRally', rally: '1,1', at: AT }, { type: 'swarm', at: AT }, { type: 'chooseShell', shell: 'lilith', at: AT }, { type: 'leaveBivouac', at: AT });
    expect(near.orders.rally).toBe('1,1');
  });

  it('pays at the chosen shell’s fall the bounty its readout showed', () => {
    const b = bivouac();
    const shown = ladderReadout(b).find((r) => r.chosen)!.bounty;
    const left = acted(b, { type: 'leaveBivouac', at: AT });
    // Gamaliel's heart struck down to 1: a fall a second away, a shape no play reaches cheaply.
    const crafted = lastCell('gamaliel');
    const ready = { ...left, map: crafted.map, hive: crafted.hive };
    const fell = advance(ready, 1, 'breather');
    expect(fell.ladder.defeats.map((d) => d.shell)).toEqual(['lilith', 'gamaliel']);
    expect(fell.jelly.toNumber() - left.jelly.toNumber()).toBeCloseTo(shown, 9);
  });
});
