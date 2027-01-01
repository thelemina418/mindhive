import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { withPollen } from './pollen-migration';
import { withResearch } from './research-migration';
import { createSaveStore } from './store';
import { decode, encode } from './codec';
import { withPlanets } from './planet-migration';
import { importBuilt } from './built-import';
import { withHeart, withQueue } from './heart-migration';
import { withAutoSwarm } from './auto-swarm-migration';
import { withHalt } from './halt-migration';
import { withLimit } from './limit-migration';
import { withSurges } from './shell-words-migration';
import { withWorks } from './works-migration';
import { SAVE_VERSION } from './migrations';
import { advanceTo, bees, depthOf, fullShellHold, heartOf, initialState, NO_QUEEN, permits, returnReport, shellById, vowReadout, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import { TUNING } from '../engine/tuning';
import { withOneVow } from './one-vow-migration';
import { BUILT_V30, everyHero, fakeStorage, KEY } from './store.test-helper';

const MIN = 60_000;
const AT = 15 * MIN;

/** Lilith fallen in a 15-minute session, the hive swarmed to Gamaliel, its report dismissed, the Nursery's power bought: in tending. */
const crowned = (): GameState => {
  const s = acted(advanceTo(lastCell(), 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
  const b = acted(advanceTo(s, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT });
  return acted(b, { type: 'buyPower', power: 'Venus', at: AT });
};

const saved = (state: GameState) => JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode(state) });

describe('the Queen powers in the save', () => {
  it('keeps the powers across a reload, and in the attempt after', () => {
    const b = crowned();
    expect(b.queen).toEqual({ ...NO_QUEEN, Venus: 1 });
    const store = createSaveStore(fakeStorage());
    expect(store.importText(store.exportText(b))).toEqual({ ok: true, state: b });
    const left = acted(b, { type: 'swarm', at: AT });
    expect(store.importText(store.exportText(left))).toEqual({ ok: true, state: left });
  });

  it('refuses a power missing or a level not whole', () => {
    const b = crowned();
    const { Saturn: _, ...missing } = b.queen;
    const wrong: GameState[] = [
      { ...b, queen: undefined as never },
      { ...b, queen: missing as never },
      { ...b, queen: { ...b.queen, Venus: 1.5 } },
      { ...b, queen: { ...b.queen, Sun: -1 } },
    ];
    for (const state of wrong) expect(createSaveStore(fakeStorage()).importText(saved(state))).toEqual({ ok: false, refusal: 'unreadable' });
  });

  it('imports a built save with no Queen powers', () => {
    expect(importBuilt(JSON.parse(BUILT_V30)).queen).toEqual(NO_QUEEN);
  });
});

/**
 * A version 40 save written by the game before #480, of invented data, 41
 * minutes into a 50-minute session on Gamaliel: Propylaia and Lilith fallen
 * and both of Lilith's reliquaries taken; Fecund 3, Viaticum 1 and
 * Quickening 2, bought for 69 royal jelly, and 11 in hand; bound to Adamant I
 * and Vigil I, with Adamant I taken for the next; Lilith scouted, and the
 * Grimoire's Scout read.
 */
const TEXT = readFileSync(join(import.meta.dirname, 'fixtures/v40-mid-session.save.json'), 'utf8');
const before = decode(JSON.parse(TEXT).state) as Record<string, any>;
/** The fixture as version 47 gives its sessions to planets (`planet-save.test.ts`), for what else was kept. */
const planeted = withPlanets(before) as Record<string, any>;
const kept = withOneVow({ ...planeted, ladder: everyHero(planeted.ladder) }) as Record<string, any>;
const load = (text: string = TEXT): GameState | null => createSaveStore(fakeStorage({ [KEY]: text })).load();

/** The fixture with its state changed by `change`. */
const changed = (change: (state: Record<string, any>) => void): string => {
  const blob = JSON.parse(TEXT);
  change(blob.state);
  return JSON.stringify(blob);
};

describe('version 41 of the save: a Queen power a lever, and the shell marked (spec 09, What lasts; #480)', () => {
  it('is a real version 40 save holding every power, a bound vow and a scouted shell', () => {
    expect(JSON.parse(TEXT).version).toBe(40);
    expect(SAVE_VERSION).toBeGreaterThan(40);
    expect(before.queen).toEqual({ fecund: 3, viaticum: 1, quickening: 2 });
    expect(before.jelly).toEqual(D(11));
    expect([before.vows, before.nextVows, before.scout]).toEqual([{ adamant: 1, vigil: 1 }, { adamant: 1 }, 'lilith']);
    expect(before.grimoire.seen).toEqual(['Scout']);
    expect([before.session.mode, before.ladder.shell]).toEqual(['focus', 'gamaliel']);
  });

  it('takes out Fecund, Viaticum and Quickening, and pays back all they cost beside what is in hand', () => {
    const s = load()!;
    expect(s.queen).toEqual(NO_QUEEN);
    // Fecund 5 + 10 + 20, Viaticum 5, Quickening 5 + 24: 69, and 11 in hand.
    expect(s.jelly).toEqual(D(80));
  });

  it('makes it up to what the shells beaten would pay now, where that is more', () => {
    // One level of Fecund and 1 in hand is 6. Propylaia pays 15 and Lilith 30 now, and her two reliquaries 3 each.
    const poor = load(changed((s) => ((s.queen = { fecund: 1, viaticum: 0, quickening: 0 }), (s.jelly = encode(D(1))))))!;
    expect(poor.jelly).toEqual(D(51));
    // Her first completion pays half her bounty more; a second defeat of her a quarter of it.
    const more = load(
      changed((s) => {
        s.jelly = encode(D(0));
        s.queen = { fecund: 0, viaticum: 0, quickening: 0 };
        s.ladder.completions = [{ shell: 'lilith', vows: {}, credited: 15000 }, { shell: 'lilith', vows: {}, credited: 16000 }];
        s.ladder.defeats.push({ shell: 'lilith', vows: {}, credited: 15000 });
      }),
    )!;
    expect(more.jelly).toEqual(D(51 + 15 + 8));
  });

  it('counts a defeat under a vow at what its level pays now', () => {
    const s = load(changed((x) => ((x.jelly = encode(D(0))), (x.queen = { fecund: 0, viaticum: 0, quickening: 0 }), x.ladder.defeats.push({ shell: 'propylaia', vows: { adamant: 1 }, credited: 15000 }))))!;
    expect(s.jelly).toEqual(D(51 + 4 + 15));
  });

  it('marks the shell that was scouted', () => {
    const s = load()!;
    expect(s.mark).toBe('lilith');
    expect('scout' in s).toBe(false);
    // None marked is the highest open since version 54.
    expect(load(changed((x) => (x.scout = 'none')))!.mark).toBe('highest');
    expect(load(changed((x) => (x.scout = 'kether')))).toBeNull();
  });

  it('plays on bound to no vow, the one taken for the next still taken (version 62)', () => {
    const s = load()!;
    expect([s.vow, s.nextVow]).toEqual([0, true]);
    expect(vowReadout(s).shell).toBe('lilith');
  });

  it('keeps all the rest exactly: the hive and all real time', () => {
    // Gamaliel's holds, her husks and the wax against them are version 42's (`gamaliel-save.test.ts`).
    const s = load() as unknown as Record<string, any>;
    // What versions 43 and 44 take out of the buildings, the orders and the counts is their own (`heart-save.test.ts`), the Works version 46's (`works-save.test.ts`) and the surges' name version 48's (`shell-words-save.test.ts`).
    const was = decode(withResearch(withPollen(withLimit(withAutoSwarm(withHalt(withSurges(withWorks(withQueue(withHeart(kept)))))))))) as Record<string, any>;
    for (const field of Object.keys(kept)) if (!['queen', 'jelly', 'scout', 'grimoire', 'map', 'wax', 'husks'].includes(field)) expect(s[field], field).toEqual(was[field]);
    expect(Object.keys(s).sort()).toEqual([...Object.keys(kept).filter((k) => k !== 'scout'), 'mark', 'keys', 'numbers', 'profile', 'pollen', 'abilities', 'research', 'groundworks', 'hero', 'heroes', 'second', 'told'].sort());
  });

  it('keeps the share of its hold each of Lilith’s cells had, on what she holds now, and her next surge comes as soon as surges do', () => {
    // An attempt on Lilith as version 40 held it: a cell full at 1,000 × 1.055 a depth, her heart and her Malphas half as much again, and one of hers worn to half.
    const fresh = initialState(7, 'lilith');
    const lilith = shellById('lilith');
    const worn = '3,1';
    const { base, growth, heart } = lilith.holds;
    const was = (key: string) => (fullShellHold(lilith, key).toNumber() * 1000 * 1.055 ** depthOf(lilith, key)) / (base * growth ** depthOf(lilith, key)) * (key === heartOf(lilith) ? 1.5 / heart : 1);
    const cells = Object.fromEntries(Object.entries(fresh.map.cells).map(([key, c]) => [key, c.side === 'hive' ? c : { ...c, hold: D(was(key) * (key === worn ? 0.5 : 1)) }]));
    const old = { ...fresh, map: { ...fresh.map, cells }, husks: { ...fresh.husks, next: 300 } };
    const loaded = load(JSON.stringify({ ...JSON.parse(saved({ ...old, vows: {}, nextVows: {} } as GameState)), version: 40 }))!;
    for (const [key, c] of Object.entries(loaded.map.cells)) if (c.side === 'shell') expect(c.hold.toNumber() / fullShellHold(lilith, key).toNumber(), key).toBeCloseTo(key === worn ? 0.5 : 1, 6);
    expect(loaded.husks.next).toBe(TUNING.played.lilith!.surges!.every);
  });

  it('plays on where it stood, its report reads, and the jelly paid back may be spent', () => {
    const s = load()!;
    const on = advanceTo(s, s.clock! + 9 * MIN);
    expect(on.hive.played).toBe(s.hive.played + 540);
    expect(bees(on).total).toBeGreaterThanOrEqual(bees(s).total);
    const ended = acted(on, { type: 'endFocus', at: on.clock! });
    for (const l of returnReport(ended)) expect(`${l.value} ${l.detail}`, l.kind).not.toMatch(/NaN|undefined/);
    const tended = acted(ended, { type: 'dismiss', at: on.clock! });
    expect(permits(tended, { type: 'buyPower', power: 'Moon' })).toBe(true);
  });

  it('round-trips once loaded, and refuses old powers that make no sense', () => {
    const store = createSaveStore(fakeStorage());
    const state = load()!;
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
    expect(load(changed((s) => (s.queen = { fecund: 1.5, viaticum: 0, quickening: 0 })))).toBeNull();
    expect(load(changed((s) => delete s.queen))).toBeNull();
    expect(load(changed((s) => delete s.scout))).toBeNull();
  });
});
