/** The two arms (spec 09, The two arms; ADR 0035; #482): her classes of ground, magic up to two deep, cells worn open ahead of the hive, and where soldiers and melissae go. */
import { describe, expect, it } from 'vitest';
import { advance, advanceTo, aimReadout, buildingsHere, classOf, CLASSES, defeatsOf, DEMON_CLASS, demonsOf, depthOf, fallen, fullShellHold, hasMagic, heartOf, isOpen, leverReadout, magics, mapCells, neighbours, NO_QUEEN, ratingsOf, returnReport, SHELLS, shellAt, shellById, strikePlanOf, strikes, TUNING, workingNow, type CellClass, type GameState, type Orders } from './engine';
import { acted } from './cadence.test-helper';
import { alsoHeld, crafted, raised, trained } from './ground.test-helper';
import { FORMATIONS } from './formations';
import { D } from './num';
import { deepOf } from './strike';
import { frontOf } from './front';

const GAMALIEL = shellById('gamaliel');
const cellsOf = (c: CellClass): string[] => mapCells(GAMALIEL).map((p) => p.key).filter((k) => classOf(GAMALIEL, k) === c);

/** The rim on Gamaliel, whole: the front runs along the Veiled arch above and the Stone one below. */
const RIM = ['2,-1', '2,-2', '1,1', '0,2', '3,-2', '3,-3', '1,2', '0,3'];

/** The Armoury's and the Shrine's Queen powers a hive that beats her cells one by one has: each arm × 9. */
const POWERS = { ...NO_QUEEN, Mars: 2, Moon: 2 };

/** A hive on Gamaliel with its rim, `soldiers` and `melissae` trained and every cell of hers at full hold, on `orders`. */
function hive(arms: { soldiers?: number; melissae?: number }, orders: Partial<Orders> = {}, more: readonly string[] = []): GameState {
  const s = trained(alsoHeld(crafted({}, 200, 'gamaliel'), ...RIM, ...more), arms);
  return { ...s, queen: POWERS, orders: { ...s.orders, ...orders } };
}

/** `state` with `key` of hers at `hold`. */
const at = (state: GameState, key: string, hold: number): GameState => ({ ...state, map: { ...state.map, cells: { ...state.map.cells, [key]: { ...state.map.cells[key]!, hold: D(hold) } } } });

/** What one soldier strikes for and one melissa's magic comes to a second, before a rating. */
const each = (s: GameState) => ({ strike: workingNow(s).armoury.each, magic: workingNow(s).shrine.each });

const onHer = (s: GameState) => {
  const plan = strikePlanOf(s);
  return [...plan.front, ...plan.deep].filter((c) => c.melissae > 0).map((c) => [c.key, c.melissae]);
};

describe('her classes of ground (spec 09, The two arms)', () => {
  it('each turn away what spec 09 says', () => {
    expect(CLASSES.map((c) => [c, TUNING.classes[c].strike, TUNING.classes[c].magic])).toEqual([
      ['plain', 0, 0],
      ['stone', 0, 90],
      ['veiled', 90, 0],
      ['bulwark', 25, 97],
      ['shrouded', 97, 25],
      ['guarded', 50, 50],
    ]);
  });

  it('Propylaia and Lilith are Plain throughout, and every heart from Gamaliel on is Guarded', () => {
    for (const shell of [...SHELLS, shellAt(11)]) {
      const classes = new Set(mapCells(shell).map(({ key }) => classOf(shell, key)));
      if (hasMagic(shell)) expect(classOf(shell, heartOf(shell)), shell.id).toBe('guarded');
      else expect([...classes], shell.id).toEqual(['plain']);
    }
    expect(SHELLS.filter((s) => !hasMagic(s)).map((s) => s.id)).toEqual(['propylaia', 'lilith']);
  });

  it('are drawn on Gamaliel’s formation in regions: Plain near the Heart, Veiled above, Stone below, and Shrouded before her heart', () => {
    for (const { key } of mapCells(GAMALIEL)) if (depthOf(GAMALIEL, key) <= 3) expect(classOf(GAMALIEL, key), key).toBe('plain');
    expect(classOf(GAMALIEL, '7,-5')).toBe('veiled');
    expect(classOf(GAMALIEL, '3,5')).toBe('stone');
    for (const c of ['veiled', 'stone'] as const) expect(cellsOf(c).length, c).toBeGreaterThan(15);
    for (const key of neighbours(GAMALIEL, heartOf(GAMALIEL))) expect(classOf(GAMALIEL, key), key).toBe('shrouded');
    // Every cell named is hers, and none is named Plain or beside the Heart (`flaw`).
    expect(Object.keys(FORMATIONS.gamaliel.classes!).every((k) => GAMALIEL.formation.cells.includes(k))).toBe(true);
  });

  it('gives every demon from Gamaliel on its kind’s own class, hard one way, whatever ground it stands in (#483)', () => {
    for (const shell of [...SHELLS, shellAt(11)]) for (const [key, kind] of Object.entries(demonsOf(shell))) expect(classOf(shell, key), `${shell.id} ${kind}`).toBe(hasMagic(shell) ? DEMON_CLASS[kind] : 'plain');
    for (const [kind, c] of Object.entries(DEMON_CLASS)) {
      const { strike, magic } = TUNING.classes[c];
      expect([Math.max(strike, magic) >= 90, Math.min(strike, magic) <= 25], kind).toEqual([true, true]);
    }
    const turn = (arm: 'strike' | 'magic') => Object.values(DEMON_CLASS).filter((c) => TUNING.classes[c][arm] >= 90).length;
    expect([turn('strike'), turn('magic')]).toEqual([5, 5]);
  });

  it('stands Gamaliel’s demons to suit her regions: on the arches, each falls to the arm that opens the ground round it (#483)', () => {
    const { strike, magic } = { strike: (k: string) => ratingsOf(GAMALIEL, k).strike >= 90, magic: (k: string) => ratingsOf(GAMALIEL, k).magic >= 90 };
    for (const key of Object.keys(demonsOf(GAMALIEL))) {
      const region = GAMALIEL.formation.classes![key]!;
      expect([strike(key), magic(key)], key).toEqual([TUNING.classes[region].strike >= 90, TUNING.classes[region].magic >= 90]);
    }
    // No Buer quickens a cell of the first seven, where a new hive's front stands.
    for (const { key } of mapCells(GAMALIEL)) if (depthOf(GAMALIEL, key) <= 7) expect(neighbours(GAMALIEL, key).some((n) => demonsOf(GAMALIEL)[n] === 'buer'), key).toBe(false);
  });

  it('bar every way to her heart to either arm alone: no path there keeps off what turns strike, nor off what turns magic past the arches', () => {
    const reach = (from: readonly string[], arm: 'strike' | 'magic'): boolean => {
      const seen = new Set(from);
      const queue = [...from];
      for (let i = 0; i < queue.length; i++) for (const n of neighbours(GAMALIEL, queue[i]!)) {
        if (seen.has(n) || ratingsOf(GAMALIEL, n)[arm] >= 90) continue;
        seen.add(n);
        queue.push(n);
      }
      return seen.has(heartOf(GAMALIEL));
    };
    expect(reach(['0,0'], 'strike')).toBe(false);
    expect(reach(['0,0'], 'magic')).toBe(false);
  });
});

describe('what gets through', () => {
  it('is the strike less the strike rating, and the magic less the magic one', () => {
    for (const [key, more] of [['4,-4', []], ['0,4', []]] as const) {
      const s = at(hive({ soldiers: 4, melissae: 8 }, { aim: 'wide' }, more), key, 0.1);
      const { strike, magic } = ratingsOf(GAMALIEL, key);
      const plan = strikePlanOf({ ...s, orders: { ...s.orders, aim: 'beeline', beeline: { cells: [key], was: 'wide' } } });
      const c = plan.front.find((f) => f.key === key)!;
      expect(c.strike, key).toBeCloseTo(4 * each(s).strike * (1 - strike / 100), 9);
      expect(c.magic, key).toBeCloseTo(8 * each(s).magic * (1 - magic / 100), 9);
    }
  });

  it('wears one hold down together, less what it heals', () => {
    const s = hive({ soldiers: 20, melissae: 20 });
    const next = advance(s, 1, 'focus');
    const plan = strikePlanOf(s);
    for (const c of [...plan.front, ...plan.deep]) {
      const full = fullShellHold(GAMALIEL, c.key).toNumber();
      expect(next.map.cells[c.key]!.hold.toNumber(), c.key).toBeCloseTo(Math.min(full, full - c.strike - c.magic + c.recovery), 6);
    }
    expect(Object.keys(magics(s)).length).toBeGreaterThan(0);
  });
});

describe('magic', () => {
  it('is worked 8 to a cell, and past them a quarter', () => {
    const s = hive({ melissae: 30 }, { aim: 'beeline', beeline: { cells: ['4,-4'], was: 'wide' } });
    const c = strikePlanOf(at(s, '4,-4', 1e9)).front[0]!;
    expect([c.key, c.melissae]).toEqual(['4,-4', 8]);
    // Where nothing else falls to them, all of them crowd one cell.
    const only = strikePlanOf({ ...s, map: { ...s.map, cells: Object.fromEntries(Object.entries(s.map.cells).map(([k, x]) => [k, x.side === 'hive' || k === '4,-4' ? x : { ...x, side: 'hive' as const }])) } }).front[0]!;
    expect(only.melissae).toBe(30);
    expect(only.magic).toBeCloseTo((8 + 22 / 4) * each(s).magic, 9);
  });

  it('reaches two deep along the ground and no further', () => {
    const s = hive({ melissae: 400 });
    const front = frontOf(GAMALIEL, s.map.cells);
    const deep = deepOf(GAMALIEL, s.map.cells, front);
    expect(deep.length).toBeGreaterThan(0);
    for (const key of deep) {
      expect(front).not.toContain(key);
      expect(neighbours(GAMALIEL, key).some((n) => front.includes(n)), key).toBe(true);
    }
    for (const [key] of onHer(s)) expect([...front, ...deep]).toContain(key);
    expect(onHer(s).some(([key]) => deep.includes(key as string))).toBe(true);
  });

  it('grows ×1.08 a level of the Shrine and ×1.16 a level of its cell, in full', () => {
    const s = hive({ melissae: 8 });
    const { magic } = each(s);
    expect(magic).toBeCloseTo(9 * 0.9 * 1.08, 9);
    expect(each(raised(s, { shrine: 1 })).magic / magic).toBeCloseTo(1.08, 9);
    const cell = s.buildings.shrine.cell!;
    expect(each({ ...s, levels: { ...s.levels, [cell]: { level: 3, work: 0 } } }).magic / magic).toBeCloseTo(1.16 ** 3, 9);
  });

  it('stops with the Shrine’s ground, its melissae kept', () => {
    const s = hive({ melissae: 8 });
    const cell = s.buildings.shrine.cell!;
    const lost = { ...s, map: { ...s.map, cells: { ...s.map.cells, [cell]: { ...s.map.cells[cell]!, side: 'shell' as const, hold: D(500) } } } };
    expect(magics(lost)).toEqual({});
    expect(advance(lost, 60, 'focus').hive.trained.melissae).toBe(8);
  });
});

describe('a cell worn open ahead (spec 09, The two arms)', () => {
  /** A cell two deep on Gamaliel, past the cell `near` of the front. */
  const s = hive({ melissae: 8 }, { aim: 'beeline', beeline: { cells: ['4,-4', '5,-4'], was: 'wide' } });
  const deep = '5,-4';

  it('is at nothing, still hers, heals nothing, and is sent no one', () => {
    const open = advance(at(at(s, '4,-4', 1e9), deep, 0), 120, 'focus');
    expect(open.map.cells[deep]).toMatchObject({ yield: 1 });
    expect(isOpen(open, deep)).toBe(true);
    expect(onHer(open).map(([k]) => k)).not.toContain(deep);
  });

  it('opens under magic alone, before the hive touches it', () => {
    const worn = at(at({ ...s, orders: { ...s.orders, beeline: { cells: [deep], was: 'wide' } } }, deep, 3), '4,-4', 1e9);
    const played = advance(worn, 2, 'focus');
    expect(isOpen(played, deep)).toBe(true);
    expect(played.hive.cellsTaken).toBe(worn.hive.cellsTaken);
  });

  it('is taken as soon as the hive touches it, in the second after', () => {
    const ready = at(at(s, deep, 0), '4,-4', 1);
    const one = advance(ready, 1, 'focus');
    expect([one.map.cells['4,-4']!.side, one.map.cells[deep]!.side]).toEqual(['hive', 'shell']);
    const two = advance(one, 1, 'focus');
    expect(two.map.cells[deep]!.side).toBe('hive');
    // The same whether the seconds are played one at a time or at once.
    expect(advance(ready, 2, 'focus').map).toEqual(two.map);
  });

  it('stays open out of the melissae’s reach', () => {
    const far = '8,-6';
    const played = advance(at(hive({}), far, 0), 60, 'focus');
    expect(isOpen(played, far)).toBe(true);
  });

  it('may be her heart: she falls when the hive touches it', () => {
    const heart = heartOf(GAMALIEL);
    const beside = '13,0';
    expect(neighbours(GAMALIEL, heart)).toContain(beside);
    const all = Object.fromEntries(mapCells(GAMALIEL).filter(({ key }) => key !== heart && key !== beside && !neighbours(GAMALIEL, heart).includes(key)).map(({ key }) => [key, { side: 'hive' as const, yield: 1 as const }]));
    const s = trained(crafted({ ...all, [heart]: { hold: D(0) }, [beside]: { hold: D(1) } }, 200, 'gamaliel'), { soldiers: 40, melissae: 40 });
    expect(fallen(s)).toBe(false);
    expect(defeatsOf(advance(s, 2, 'focus').ladder.defeats, 'gamaliel')).toBe(1);
  });
});

describe('where each arm goes (spec 09, Where they go)', () => {
  it('under wide, soldiers strike what turns no strike and melissae what turns no magic, at the same time', () => {
    const s = hive({ soldiers: 8, melissae: 8 });
    const struck = Object.keys(strikes(s)).map((k) => classOf(GAMALIEL, k));
    const worked = Object.keys(magics(s)).map((k) => classOf(GAMALIEL, k));
    expect(struck).not.toContain('veiled');
    expect(worked).not.toContain('stone');
  });

  it('under heart and deposits, both take the first cells of the aim’s order they beat', () => {
    for (const aim of ['heart', 'deposits'] as const) {
      const s = hive({ soldiers: 200, melissae: 200 }, { aim });
      const plan = strikePlanOf(s);
      for (const arm of ['strike', 'magic'] as const) {
        const alone = plan.front.map((c) => {
          const places = arm === 'strike' ? c.edges.reduce((n, e) => n + e.places, 0) * each(s).strike : 8 * each(s).magic + c.strike / (1 - ratingsOf(GAMALIEL, c.key).magic / 100);
          return places * (1 - ratingsOf(GAMALIEL, c.key)[arm] / 100) > c.recovery;
        });
        // The first it beats is worked, and so is every one while the bees last.
        const first = alone.indexOf(true);
        expect(plan.front[first]![arm], `${aim} ${arm}`).toBeGreaterThan(0);
      }
      expect(aimReadout(s).effect).toMatch(/^striking depth/);
    }
  });

  it('on the beeline, melissae work its cells in reach in its order, the next first', () => {
    const cells = ['4,-4', '5,-4', '6,-5'];
    const s = hive({ melissae: 16 }, { aim: 'beeline', beeline: { cells, was: 'heart' } });
    expect(onHer(s)).toEqual([['4,-4', 8], ['5,-4', 8]]);
    // The third is three deep.
    expect(onHer(hive({ melissae: 60 }, { aim: 'beeline', beeline: { cells, was: 'heart' } })).map(([k]) => k)).not.toContain('6,-5');
    // An open cell of it is passed over.
    const past = onHer(at(s, '4,-4', 0));
    expect(past).toContainEqual(['5,-4', 8]);
    expect(past.map(([k]) => k)).not.toContain('4,-4');
  });

  it('counts the strike already there: melissae beat with soldiers what they wouldn’t alone', () => {
    const s = hive({ soldiers: 4, melissae: 2 }, { aim: 'heart' });
    const alone = hive({ melissae: 2 }, { aim: 'heart' });
    expect(Object.keys(magics(alone))).toEqual([]);
    expect(strikePlanOf(alone).resting).toBe(2);
    const [key] = Object.keys(magics(s));
    expect(Object.keys(strikes(s))).toContain(key);
  });

  it('sends what is left of both to the first cell the two beat together', () => {
    // Nothing but her heart left, Guarded, too strong for either arm.
    const heart = heartOf(GAMALIEL);
    const all = Object.fromEntries(mapCells(GAMALIEL).filter(({ key }) => key !== heart).map(({ key }) => [key, { side: 'hive' as const, yield: 1 as const }]));
    const both = { ...trained(crafted(all, 200, 'gamaliel'), { soldiers: 16, melissae: 12 }), queen: { ...NO_QUEEN, Mars: 5, Moon: 5 } };
    const of = (n: { soldiers: number; melissae: number }) => strikePlanOf({ ...both, hive: { ...both.hive, trained: { ...both.hive.trained, ...n } } });
    const { recovery } = of({ soldiers: 16, melissae: 12 }).front[0]!;
    expect(of({ soldiers: 16, melissae: 0 }).waiting).toBe(16);
    expect(of({ soldiers: 0, melissae: 12 }).resting).toBe(12);
    const plan = of({ soldiers: 16, melissae: 12 });
    expect([plan.waiting, plan.resting]).toEqual([0, 0]);
    expect(plan.front[0]!.strike + plan.front[0]!.magic).toBeGreaterThan(recovery);
  });
});

describe('the Shrine (spec 09, The shape)', () => {
  it('may be raised from Gamaliel on and not before', () => {
    for (const shell of SHELLS) expect(buildingsHere(crafted({}, 20, shell.id)).includes('shrine'), shell.id).toBe(hasMagic(shell));
  });

  it('wants all the melissae its front has work for: two for each cell of it, or a sixteenth of the hive where that is more (#514)', () => {
    const s = raised({ ...hive({ melissae: 1 }), honey: D(1e9) }, { shrine: 20 });
    const all = (brood: number, queue: readonly 'melissae'[] = []) => leverReadout({ ...s, hive: { ...s.hive, brood }, orders: { ...s.orders, queue } }).find((r) => r.kind === 'shrine')!;
    const row = all(40);
    expect(row.all).toBe(2 * strikePlanOf(s).front.length);
    // The author's hive at her last ground: a front of two cells, and 2,487 bees. It wanted four.
    expect(all(2487).all).toBe(155);
    // In the training queue, all is all there is room for.
    expect(all(40, ['melissae']).all).toBe(row.room);
    expect(row.room).toBeGreaterThan(row.all!);
    // A number set by hand may go past it, up to the room.
    expect(leverReadout({ ...s, orders: { ...s.orders, wants: { ...s.orders.wants, melissae: 100 } } }).find((r) => r.kind === 'shrine')!.wanted).toBe(100);
  });

  it('names one melissa and several melissae in the return report', () => {
    const told = (n: number): string | null | undefined => {
      const s = raised(advanceTo(crafted({}, 60, 'gamaliel'), 0), { shrine: 1 });
      const begun = acted({ ...s, orders: { ...s.orders, wants: { ...s.orders.wants, melissae: n } } }, { type: 'beginFocus', habit: null, minutes: 25, at: 0 });
      return returnReport(acted(advanceTo(begun, 1_500_000), { type: 'endFocus', at: 1_500_000 })).find((l) => l.kind === 'bees')?.detail;
    };
    expect(told(1)).toMatch(/1 melissa(,|$)/);
    expect(told(5)).toMatch(/5 melissae(,|$)/);
  });
});
