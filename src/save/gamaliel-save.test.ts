import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { withPollen } from './pollen-migration';
import { withResearch } from './research-migration';
import { createSaveStore } from './store';
import { decode, encode } from './codec';
import { withPlanets } from './planet-migration';
import { withHeart, withQueue } from './heart-migration';
import { withAutoSwarm } from './auto-swarm-migration';
import { withHalt } from './halt-migration';
import { withLimit } from './limit-migration';
import { withSurges } from './shell-words-migration';
import { withWorks } from './works-migration';
import { SAVE_VERSION } from './migrations';
import { advanceTo, unrest, unrestReadout, depthOf, frontWalls, fullShellHold, heartOf, initialState, returnReport, shellById, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { alsoHeld } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import { withOneVow } from './one-vow-migration';
import { everyHero, fakeStorage, KEY } from './store.test-helper';

/**
 * A version 41 save written by the game before #483, of invented data: the
 * plain player on Gamaliel with 28 cells held and one of hers worn, waxed on
 * most of them, in a breather with both her Vepars' clocks running and
 * three husks flying.
 */
const TEXT = readFileSync(join(import.meta.dirname, 'fixtures/v41-breather.save.json'), 'utf8');
const before = decode(JSON.parse(TEXT).state) as Record<string, any>;
/** The fixture as version 47 gives its sessions to planets (`planet-save.test.ts`), for what else was kept. */
const planeted = withPlanets(before) as Record<string, any>;
const kept = withOneVow({ ...planeted, ladder: everyHero(planeted.ladder) }) as Record<string, any>;
const load = (text: string = TEXT): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();
const changed = (change: (state: Record<string, any>) => void): string => {
  const blob = JSON.parse(TEXT);
  change(blob.state);
  return JSON.stringify(blob);
};

const GAMALIEL = shellById('gamaliel');
/** What a cell of hers held in full at version 41, her Malphas apart. */
const wasFull = (key: string): number => 1000 * 1.06 ** depthOf(GAMALIEL, key) * (key === heartOf(GAMALIEL) ? 1.5 : 1);

describe('version 42 of the save: the demons on the new rules, and Gamaliel’s own numbers (spec 09, Demons; #483)', () => {
  it('is a real version 41 save, on Gamaliel in a breather', () => {
    expect(JSON.parse(TEXT).version).toBe(41);
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(42);
    expect([before.ladder.shell, before.session.mode]).toEqual(['gamaliel', 'breather']);
    expect(Object.keys(before.husks.demons)).toEqual(['11,-1', '9,4']);
  });

  it('keeps the share of its hold each cell of hers had, on what she holds now', () => {
    const s = load()!;
    let shell = 0;
    for (const [key, c] of Object.entries(s.map.cells)) {
      expect(c.side, key).toBe(before.map.cells[key].side);
      if (c.side !== 'shell' || key === '7,-5') continue;
      shell++;
      expect(c.hold.toNumber() / fullShellHold(GAMALIEL, key).toNumber(), key).toBeCloseTo(before.map.cells[key].hold.toNumber() / wasFull(key), 6);
    }
    expect(shell).toBeGreaterThan(50);
    const half = load(changed((x) => (x.map.cells['12,0'].hold = encode(D(wasFull('12,0') / 2)))))!;
    expect(half.map.cells['12,0']!.hold.toNumber() / fullShellHold(GAMALIEL, '12,0').toNumber()).toBeCloseTo(0.5, 9);
  });

  it('keeps the walls each of the hive’s cells had, though a husk takes more wax now', () => {
    const s = load()!;
    const took = Math.round(40 * 1.13 ** unrest(s));
    const walls = frontWalls(s);
    expect(walls.length).toBeGreaterThan(3);
    expect(walls.some((w) => w.full > 0)).toBe(true);
    expect(walls.map((w) => [w.key, w.full])).toEqual(walls.map((w) => [w.key, Math.min(3, Math.floor(before.wax[w.key] / took + 1e-9))]));
  });

  it('drops a Vepar’s clock, lets the husks on their way fly on, and brings her next surge as soon as surges come now', () => {
    const s = load()!;
    expect(s.husks.demons).toEqual({});
    expect(s.husks.flying).toEqual(before.husks.flying);
    expect(before.husks.next).toBeGreaterThan(120);
    expect(s.husks.next).toBe(unrestReadout(s)!.every);
  });

  it('keeps a Halphas’s clock on a shell that stands one', () => {
    const golachab = initialState(5, 'golachab');
    const halphas = '8,1';
    const vepar = '15,2';
    const old = { ...golachab, husks: { ...golachab.husks, demons: { [halphas]: 50, [vepar]: 20 } } };
    const blob = { format: 'hive', version: 41, revision: 1, savedAt: 0, state: encode(old) };
    const s = load(JSON.stringify(blob))!;
    expect(s.husks.demons).toEqual({ [halphas]: 50 });
    // Nothing else of an attempt off Gamaliel changes.
    expect([s.map, s.wax, s.husks.next]).toEqual([old.map, old.wax, old.husks.next]);
  });

  it('leaves a map an older migration laid out on her holds now as it is', () => {
    const fresh = alsoHeld(initialState(7, 'gamaliel'), '1,1');
    const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(fresh));
    expect(load(JSON.stringify({ ...blob, version: 41 }))!.map).toEqual(fresh.map);
  });

  it('keeps all the rest exactly: the hive, its bees and honey, and all real time', () => {
    const s = load() as unknown as Record<string, any>;
    // What versions 43 and 44 take out of the buildings, the orders and the counts is their own (`heart-save.test.ts`), the Works version 46's (`works-save.test.ts`) and the surges' name version 48's (`shell-words-save.test.ts`).
    const was = decode(withResearch(withPollen(withLimit(withAutoSwarm(withHalt(withSurges(withWorks(withQueue(withHeart(kept)))))))))) as Record<string, any>;
    for (const field of Object.keys(kept)) if (!['map', 'wax', 'husks', 'grimoire', 'queen'].includes(field)) expect(s[field], field).toEqual(was[field]);
    // Version 67 brings the power over a new hive's honey.
    expect(s.queen).toEqual({ ...was.queen, stores: 0 });
    expect(Object.keys(s).sort()).toEqual([...Object.keys(kept), 'keys', 'numbers', 'profile', 'pollen', 'abilities', 'research', 'groundworks', 'hero', 'heroes', 'second', 'told'].sort());
  });

  it('plays on where it stood, its report reads, and round-trips', () => {
    const s = load()!;
    const store = createSaveStore(fakeStorage());
    expect(store.importText(store.exportText(s))).toEqual({ ok: true, state: s });
    const on = advanceTo(s, s.clock! + 60_000);
    expect(on.hive.played).toBeGreaterThan(s.hive.played);
    const ended = acted(on, { type: 'endBreather', at: on.clock! });
    for (const l of returnReport(ended)) expect(`${l.value} ${l.detail}`, l.kind).not.toMatch(/NaN|undefined/);
  });

  it('refuses what makes no sense', () => {
    expect(load(changed((x) => (x.wax = { '1,1': 'some' })))).toBeNull();
    expect(load(changed((x) => (x.husks.demons = { '99,99': 1, '12,-4': 'x' })))).not.toBeNull();
    expect(load(changed((x) => (x.map.cells['12,0'].hold = 'none')))).toBeNull();
    expect(load(changed((x) => delete x.husks))).toBeNull();
  });
});
