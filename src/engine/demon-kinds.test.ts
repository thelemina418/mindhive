/**
 * The shells' demons (spec 02, The shells' demons; #454): each kind's rule
 * met as a player meets it, on the shell that first stands it, through the
 * engine's readouts. The sites are a draft the author may move, so each test
 * finds its demon on the shell's list rather than naming its cell.
 */
import { describe, expect, it } from 'vitest';
import { advance, unrest, unrestOf, unrestReadout, demonReading, demonsOf, demonSites, depthOf, distance, flight, frontWalls, harvestOrderOf, HEART, heartOf, hiveFront, initialState, neighbours, reportStart, shellById, thinnedBy, TUNING, wallsHeld, workingNow, type DemonKind, type GameState } from './engine';
import { alsoHeld } from './ground.test-helper';
import { countedOn } from './cell-levels';
import { harvestOrder } from './hive';
import type { ShellId } from './shells';

/** The shell's first demon of `kind` standing in the first Aeon's fill. */
const first = (id: ShellId, kind: DemonKind): string => Object.entries(demonsOf(shellById(id))).find(([, k]) => k === kind)![0];

/** The cells along the ground from the hive's first ground to `key`, each one shallower than the next (ties by key), `key` left out. */
function pathTo(id: ShellId, key: string): string[] {
  const shell = shellById(id);
  const out: string[] = [];
  for (let k = key; depthOf(shell, k) > 2; ) {
    k = neighbours(shell, k)
      .filter((n) => depthOf(shell, n) === depthOf(shell, k) - 1)
      .sort()[0]!;
    out.unshift(k);
  }
  return out;
}

/** A fresh attempt on `id` with the way to `key` held as far as the first cell within `away` of it, over gaps too. */
const near = (id: ShellId, key: string, away: number): GameState => {
  const way = pathTo(id, key);
  return alsoHeld(initialState(5, id), ...way.slice(0, way.findIndex((k) => flight(shellById(id), k, key) <= away) + 1));
};

/** `state` with every held cell's yield 1 but `key`'s, a ×4 deposit, spread by hand: deposits are rolled. */
const onlyDeposit = (state: GameState, key: string): GameState => ({
  ...state,
  map: { ...state.map, cells: Object.fromEntries(Object.entries(state.map.cells).map(([k, c]) => [k, c.side === 'hive' || k === key ? { ...c, yield: k === key ? 4 : 1 } : c])) as GameState['map']['cells'] },
});

/** `state` in a breather that began now. */
const breathing = (state: GameState): GameState => ({ ...state, session: { ...state.session, mode: 'breather', from: reportStart(state) }, breather: { length: 900, elapsed: 0 } });

describe('each planet\'s shell stands its own demon in the first Aeon\'s fill (spec 02, The shells\' demons)', () => {
  it('Vepar on Gamaliel, Amdusias on Samael, Valefor on A\'arab Zaraq, Focalor on Thagirion, Halphas on Golachab, Raum on Gha\'agsheblah', () => {
    const own: [ShellId, DemonKind][] = [['gamaliel', 'vepar'], ['samael', 'amdusias'], ['aarab-zaraq', 'valefor'], ['thagirion', 'focalor'], ['golachab', 'halphas'], ['ghagsheblah', 'raum']];
    for (const [id, kind] of own) expect(Object.values(demonsOf(shellById(id))), id).toContain(kind);
  });

  it('meets no kind before its own shell, Vinea none in a first fill, and draws each list as the first fill and twelve more', () => {
    const order: DemonKind[] = ['vepar', 'amdusias', 'valefor', 'focalor', 'halphas', 'raum'];
    const ids: ShellId[] = ['gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah'];
    ids.forEach((id, place) => {
      const shell = shellById(id);
      const met = new Set<DemonKind>(['malphas', 'bael', 'buer', ...order.slice(0, place + 1)]);
      expect(Object.values(demonsOf(shell)).filter((k) => !met.has(k)), id).toEqual([]);
      expect(demonSites(shell).length - Object.keys(demonsOf(shell)).length, id).toBe(12);
      expect(demonSites(shell).filter((d) => !met.has(d.kind) && d.kind !== 'vinea'), id).toEqual([]);
    });
    // Propylaia's and Lilith's stand their demons as played, and have four more for a vow (#623).
    expect(demonSites(shellById('lilith')).map((d) => d.cell)).toEqual(['6,0', '8,0', '10,0', '11,-1', '3,-1', '5,1', '9,-1', '12,0']);
    for (const id of ['propylaia', 'lilith'] as const) expect(demonSites(shellById(id)).length - Object.keys(demonsOf(shellById(id))).length, id).toBe(4);
  });
});

describe('Focalor (on the hive\'s ground near it)', () => {
  const focalor = first('thagirion', 'focalor');

  it('the levels of the hive\'s cells within two of it count half while it stands, and taking it ends it (spec 09, Demons)', () => {
    const way = pathTo('thagirion', focalor);
    const [far, by] = [way[0]!, way.at(-1)!];
    const s = { ...near('thagirion', focalor, 1), levels: { [far]: { level: 5, work: 0 }, [by]: { level: 5, work: 0 } } };
    const counts = (state: GameState, key: string): number => countedOn(shellById('thagirion'), state.map.cells, state.levels)(key);
    expect([counts(s, by), counts(s, far)]).toEqual([2.5, 5]);
    expect(counts(alsoHeld(s, focalor), by)).toBe(5);
    // What the level gives there is halved with it: the honey a worker makes.
    const worth = (state: GameState): number => harvestOrderOf(state).find((c) => c.key === by)!.worth;
    expect(worth(alsoHeld(s, focalor)) / worth(s)).toBeCloseTo(TUNING.cells.gives ** 2.5, 9);
    // The level itself stands, and the builders' next is the sixth.
    expect(s.levels[by]!.level).toBe(5);
  });
});

describe('Valefor (reaching)', () => {
  const valefor = first('aarab-zaraq', 'valefor');
  const deposit = pathTo('aarab-zaraq', valefor)[2]!;
  const worth = (s: GameState): number => harvestOrderOf(s).find((w) => w.key === deposit)!.worth;

  it('sleeps until the hive\'s front comes within three cells, then the held deposit nearest it gives half its honey', () => {
    const asleep = onlyDeposit(near('aarab-zaraq', valefor, 4), deposit);
    const awake = onlyDeposit(near('aarab-zaraq', valefor, 3), deposit);
    expect(demonReading(asleep, valefor)).toMatchObject({ kind: 'valefor', sleeps: true, awake: false, picks: null });
    expect(demonReading(awake, valefor)).toMatchObject({ awake: true, picks: deposit });
    expect(worth(awake) / worth(asleep)).toBeCloseTo(TUNING.demons.valefor, 6);
    expect(worth(onlyDeposit(alsoHeld(awake, valefor), deposit))).toBeCloseTo(worth(asleep), 6);
  });

  it('once woken stays awake for the rest of the attempt, though the front fall back, and a new attempt wakes it afresh', () => {
    const woke = advance(onlyDeposit(near('aarab-zaraq', valefor, 3), deposit), 1, 'focus');
    expect(woke.woken).toEqual([valefor]);
    // The front fallen back to four cells away: a husk reaches that only slowly, so the farther ground is laid by hand, keeping what the attempt woke.
    const fellBack = { ...onlyDeposit(near('aarab-zaraq', valefor, 4), deposit), woken: woke.woken };
    expect(demonReading(fellBack, valefor)).toMatchObject({ awake: true, picks: deposit });
    expect(worth(fellBack) / worth(onlyDeposit(near('aarab-zaraq', valefor, 4), deposit))).toBeCloseTo(TUNING.demons.valefor, 6);
    expect(advance(fellBack, 1, 'focus').woken).toEqual([valefor]);
    expect(initialState(5, 'aarab-zaraq').woken).toEqual([]);
  });

  it('two Valefors picking one deposit take half of it once (stacking)', () => {
    const golachab = shellById('golachab');
    const twice = { ...golachab, formation: { ...golachab.formation, demons: [{ cell: '7,4', kind: 'valefor' as const }, { cell: '7,3', kind: 'valefor' as const }], filled: 2 } };
    const s = initialState(5, 'golachab');
    const cells = { ...s.map.cells, '6,2': { ...s.map.cells['6,2']!, side: 'hive' as const, yield: 4 as const }, '6,3': { ...s.map.cells['6,3']!, side: 'hive' as const, yield: 1 as const } };
    const once = { ...golachab, formation: { ...twice.formation, filled: 1 } };
    const at = (shell: typeof golachab): number => harvestOrder(shell, cells, { harvest: 1, deposits: 1 }, () => 0, {}, []).find((w) => w.key === '6,2')!.worth;
    expect(at(twice)).toBeCloseTo(at(once), 6);
    expect(at(once)).toBeCloseTo(4 * TUNING.demons.valefor, 6);
  });
});

describe('Raum (reaching)', () => {
  const raum = first('ghagsheblah', 'raum');
  const built = (s: GameState): GameState => ({ ...s, buildings: { ...s.buildings, nursery: { level: 5 }, lodge: { level: 1 } } });

  it('once awake, the hive\'s highest building works three levels lower (#483), never below 1, its room kept', () => {
    const asleep = built(near('ghagsheblah', raum, 4));
    const awake = built(near('ghagsheblah', raum, 3));
    expect(workingNow(asleep).nursery).toMatchObject({ level: 5, acts: 5 });
    expect(workingNow(awake).nursery).toMatchObject({ level: 5, acts: 2, room: workingNow(asleep).nursery.room });
    expect(workingNow(awake).nursery.each).toBeCloseTo(workingNow(asleep).nursery.each / 1.08 ** 3, 12);
    expect(workingNow(awake).lodge.acts).toBe(1);
    expect(demonReading(awake, raum)?.picks).toBe(HEART);
    const lodgeHigher: GameState = { ...awake, buildings: { ...awake.buildings, lodge: { level: 7 } } };
    expect(workingNow(lodgeHigher).lodge.acts).toBe(4);
    expect(workingNow(lodgeHigher).nursery.acts).toBe(5);
  });
});

describe('Amdusias (on its own shell)', () => {
  const amdusias = first('samael', 'amdusias');
  const shell = shellById('samael');

  /** The shell's unrest by the ground alone: the cells the hive has come nearer its heart than it began. */
  const byGround = (s: GameState): number => {
    const heart = heartOf(shell);
    const to = (keys: string[]) => Math.min(...keys.map((k) => distance(shell, k, heart)));
    const held = Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'hive');
    return to(held.filter((k) => depthOf(shell, k) <= 1)) - to(held);
  };

  it('raises the shell’s unrest two steps while it stands within three of the hive’s ground, however much is held near it, and none once taken (#483)', () => {
    const [far, by, beside] = [near('samael', amdusias, 4), near('samael', amdusias, 3), near('samael', amdusias, 1)];
    expect([far, by, beside].map((s) => unrest(s) - byGround(s))).toEqual([0, 2, 2]);
    const taken = alsoHeld(beside, amdusias);
    expect(unrest(taken) - byGround(taken)).toBe(0);
  });

  it('two of them raise it no further than one (stacking)', () => {
    const s = near('samael', amdusias, 1);
    const other = neighbours(shell, amdusias).find((k) => s.map.cells[k]!.side === 'shell')!;
    const two = { ...shell, formation: { ...shell.formation, demons: [{ cell: amdusias, kind: 'amdusias' as const }, { cell: other, kind: 'amdusias' as const }], filled: 2 } };
    expect(unrestOf(two, s.map.cells)).toBe(unrest(s));
  });
});

describe('Halphas and Vepar (reaching): husks of their own', () => {
  const halphas = first('golachab', 'halphas');
  const vepar = first('gamaliel', 'vepar');
  /** `state` with the demon on `key` due to send at once, spread by hand. */
  const due = (s: GameState, key: string): GameState => ({ ...s, husks: { ...s.husks, demons: { [key]: 1 } } });
  const nearestFront = (s: GameState, key: string): string => {
    const shell = shellById(s.ladder.shell);
    return hiveFront(s).filter((k) => distance(shell, HEART, k) > 1).sort((a, b) => distance(shell, a, key) - distance(shell, b, key) || (a < b ? -1 : 1))[0]!;
  };

  it('a Halphas sleeps until the front comes within three cells; awake, it sends at the front\'s cell nearest it, from its own cell, half as often as the shell’s heart', () => {
    const asleep = near('golachab', halphas, 4);
    const awake = near('golachab', halphas, 3);
    expect(demonReading(asleep, halphas)?.awake).toBe(false);
    expect(advance(due(asleep, halphas), 1, 'focus').husks.flying.filter((h) => h.from !== undefined)).toEqual([]);
    const sent = advance(due(awake, halphas), 1, 'focus');
    expect(sent.husks.flying.filter((h) => h.from === halphas).map((h) => h.target)).toEqual([nearestFront(awake, halphas)]);
    expect(sent.husks.demons[halphas]).toBeCloseTo(2 * unrestReadout(awake)!.every, 6);
    // Taken, it sends no more.
    const taken = alsoHeld(awake, halphas);
    expect(advance(due(taken, halphas), 1, 'focus').husks.flying.filter((h) => h.from !== undefined)).toEqual([]);
  });

  /** Ground on Gamaliel past the cells beside the Heart, which nothing strikes. */
  const rim = (): GameState => alsoHeld(initialState(5, 'gamaliel'), '2,-1', '1,1', '0,2', '2,-2', '1,2', '3,-2');

  it('a Vepar sends one husk with every surge, at the front\'s cell nearest it, however far it stands, in focus and in a breather alike (#483)', () => {
    for (const mode of ['focus', 'breather'] as const) {
      const s0 = mode === 'focus' ? rim() : breathing(rim());
      // The shell's surge goes at the least wax first: the Vepar's cell is waxed, so the surge leaves it to the Vepar.
      const target = nearestFront(s0, vepar);
      const s = { ...s0, wax: { [target]: 1e6 } };
      expect(demonReading(s, vepar)).toMatchObject({ sleeps: false, awake: true, picks: target });
      const none = advance({ ...s, husks: { ...s.husks, next: 60 } }, 1, mode);
      expect(none.husks.flying, mode).toEqual([]);
      const sent = advance({ ...s, husks: { ...s.husks, next: 1 } }, 1, mode);
      expect(sent.husks.flying.filter((h) => h.from === vepar).map((h) => h.target), mode).toEqual([target]);
      // It keeps no clock of its own, and the readouts count its husk and bite its cell.
      expect(sent.husks.demons).toEqual({});
      expect(sent.husks.flying).toHaveLength(unrestReadout(s)!.size);
      expect(frontWalls(s).filter((w) => w.next).map((w) => w.key).sort()).toEqual(sent.husks.flying.map((h) => h.target).sort());
    }
  });

  it('a Vepar sends none where the surge strikes its cell already, and none once taken (#483)', () => {
    const s = rim();
    const target = nearestFront(s, vepar);
    // Every other cell waxed: the surge's one husk goes at the Vepar's cell.
    const wax = Object.fromEntries(hiveFront(s).filter((k) => k !== target).map((k) => [k, 1e6]));
    const sent = advance({ ...s, wax, husks: { ...s.husks, next: 1 } }, 1, 'focus');
    expect(sent.husks.flying.filter((h) => h.target === target)).toHaveLength(1);
    expect(sent.husks.flying.find((h) => h.target === target)!.from).toBeUndefined();
    const taken = alsoHeld({ ...s, wax: { [target]: 1e6 } }, vepar);
    expect(advance({ ...taken, husks: { ...taken.husks, next: 1 } }, 1, 'focus').husks.flying.some((h) => h.from === vepar)).toBe(false);
  });
});

describe('Vinea (on the hive\'s ground near it)', () => {
  it('the hive\'s cells within two of it hold two walls and not three', () => {
    // Golachab's list stands Vinea past the first fill: stood here as a later Aeon would.
    const golachab = shellById('golachab');
    const vinea = demonSites(golachab).find((d) => d.kind === 'vinea')!.cell;
    const all = { ...golachab, formation: { ...golachab.formation, filled: demonSites(golachab).length } };
    const s = initialState(5, 'golachab');
    const beside = neighbours(golachab, vinea)[0]!;
    const cells = { ...s.map.cells, [beside]: { ...s.map.cells[beside]!, side: 'hive' as const } };
    const thinned = thinnedBy(all, cells);
    expect(thinned.has(beside)).toBe(true);
    expect(thinned.has('1,0')).toBe(false);
    expect([wallsHeld(thinned, beside), wallsHeld(thinned, '1,0')]).toEqual([2, 3]);
    // Where none stands, every cell of the front holds what a cell holds.
    const front = frontWalls(alsoHeld(s, '2,0', '2,-1', '1,1'));
    expect(front.length).toBeGreaterThan(0);
    expect(front.every((w) => w.holds === 3)).toBe(true);
  });
});
