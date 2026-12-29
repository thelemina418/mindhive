import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { decode } from './codec';
import { withPlanets } from './planet-migration';
import { NO_QUEEN, advanceTo, bees, initialState, returnReport, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { D, sub, type Num } from '../engine/num';
import { withOneVow } from './one-vow-migration';
import { everyHero, fakeStorage, KEY } from './store.test-helper';

/**
 * A version 35 save written by the game before #474, mid-session on A'arab
 * Zaraq: a talisman of 1 point and one of 3 placed, a comb raised on a cell
 * only ♀'s talisman had made a deposit (since lifted) and one on a deposit,
 * two blessings picked for Somnium, a kit of a nursery and a nectary landed
 * at Temenos's level 2, a nectary standing on 1,-1 and one marked on 10,-2,
 * two champions, seven of Teth's soldiers and the training off, Temenos held
 * with the other three powers, three shells fallen under vows, Lilith
 * completed, a reliquary taken, and the cut entries read.
 */
const TEXT = readFileSync(join(import.meta.dirname, 'fixtures/v35-mid-session.save.json'), 'utf8');

/** The fixture's state as version 35 held it, its numbers decoded. */
const before = decode(JSON.parse(TEXT).state) as Record<string, any>;
/** The fixture as version 47 gives its sessions to planets (`planet-save.test.ts`), for what else was kept. */
const planeted = withPlanets(before) as Record<string, any>;
const kept = withOneVow({ ...planeted, ladder: everyHero(planeted.ladder) }) as Record<string, any>;
const load = (text: string = TEXT): GameState => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

/** The fixture with its state changed by `change`. */
const changed = (change: (state: Record<string, any>) => void): string => {
  const blob = JSON.parse(TEXT);
  change(blob.state);
  return JSON.stringify(blob);
};

/** Every key in `value`, at any depth. */
const keysIn = (value: unknown): string[] => (value !== null && typeof value === 'object' ? Object.entries(value).flatMap(([k, v]) => [k, ...keysIn(v)]) : []);

describe('version 36 of the save: what the deeper hive cuts, dropped (spec 09; #474)', () => {
  it('is a real version 35 save holding every layer cut', () => {
    expect(JSON.parse(TEXT).version).toBe(35);
    expect(before.talismans.map((t: { points: number }) => t.points)).toEqual([1, 3]);
    expect(before.somnium).toEqual(['Mars', 'Venus']);
    expect(before.kit).toEqual(['nursery', 'nectary']);
    expect(before.queen.temenos).toBe(1);
    expect([before.hive.champions, before.hive.sworn]).toEqual([2, 7]);
    expect([before.buildings['1,-1'], before.sites['10,-2']]).toEqual(['nectary', 'nectary']);
  });

  it('keeps everything real time and the ladder earned', () => {
    const loaded = load() as unknown as Record<string, unknown>;
    for (const field of ['credited', 'planetTime', 'habits', 'habitCount', 'history', 'intentions', 'plan', 'ladder', 'nextVow', 'deeds', 'carried', 'carriedDeeds', 'openingSeen', 'mute', 'sheet', 'overrun']) {
      expect(loaded[field], field).toEqual(kept[field]);
    }
    expect((loaded.ladder as GameState['ladder']).defeats.length).toBeGreaterThan(3);
    expect((loaded.ladder as GameState['ladder']).completions).toHaveLength(1);
    expect((loaded.ladder as GameState['ladder']).reliquaries).toEqual({ lilith: [0] });
  });

  /** The fixture having beaten nothing, so that what its shells would pay now makes nothing up (version 41). */
  const unbeaten = (temenos: number) => load(changed((s) => ((s.queen.temenos = temenos), (s.ladder.defeats = []), (s.ladder.completions = []), (s.ladder.reliquaries = {}))));

  it('pays back the 20 royal jelly Temenos cost, and version 41 the 15 of the first levels of the other three', () => {
    const loaded = unbeaten(1);
    expect(sub(loaded.jelly, before.jelly as Num).toNumber()).toBe(20 + 15);
    expect(loaded.queen).toEqual(NO_QUEEN);
  });

  it('pays nothing back for Temenos to a hive that never held it', () => {
    expect(sub(unbeaten(0).jelly, before.jelly as Num).toNumber()).toBe(15);
  });

  it('begins the hive again on the shell it was attacking, as version 37 does, whatever it held', () => {
    const loaded = load();
    expect(loaded.ladder.shell).toBe('aarab-zaraq');
    expect(loaded.map.seed).toBe((before.map as GameState['map']).seed);
    expect(loaded.combs).toEqual({});
    expect(loaded.buildings).toEqual(initialState().buildings);
    // 12 bees, all workers, and 160 honey: Fecund and Viaticum, which began it on more, are gone (version 41).
    expect(bees(loaded)).toMatchObject({ total: 12, workers: 12 });
    expect(loaded.honey).toEqual(D(160));
  });

  it('leaves no field, count or entry of the cut layers anywhere', () => {
    const loaded = load();
    const gone = ['talismans', 'somnium', 'kit', 'temenos', 'train', 'champions', 'sworn', 'trainedByHive', 'trainingHoney', 'harried', 'nectary'];
    expect(keysIn(loaded).filter((k) => gone.includes(k))).toEqual([]);
    expect(loaded.grimoire).toEqual({ seen: before.grimoire.seen.filter((c: string) => ['Wax', 'Lilith', 'Virtue'].includes(c)), flagged: before.grimoire.flagged.filter((c: string) => c !== 'Harry') });
  });

  it('carries the session under way to its return report', () => {
    const loaded = load();
    const later = advanceTo(loaded, loaded.clock! + 10 * 60_000);
    const ended = acted(later, { type: 'endFocus', at: later.clock! });
    expect(returnReport(ended).find((l) => l.kind === 'header')).toMatchObject({ name: '17 min of focus', value: '☽ Moon', detail: 'Writing' });
  });

  it('loads a save whose session and report kept a half of another shell', () => {
    const halved = load(
      changed((s) => {
        const from = s.session.from;
        s.session.half = { shell: 'samael', defeat: 0, from, to: from };
        s.report = { kind: 'session', at: 0, habit: null, planet: 'Sun', credited: 60, breather: null, from, half: { shell: 'samael', defeat: 0, from, to: from } };
      }),
    );
    expect(halved.session.half).toBeUndefined();
    expect(halved.report).toEqual({ kind: 'session', at: 0, habit: null, planet: 'Sun', credited: 60, breather: null });
  });

  it('round-trips once loaded', () => {
    const store = createSaveStore(fakeStorage());
    const state = load();
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
    // Every shell to Samael and more beaten: made up to what they would pay now (version 41).
    expect(state.jelly.gt(117 + 15)).toBe(true);
  });
});
