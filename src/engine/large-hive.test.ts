/**
 * A hive without end (spec 09, Second to second; #476): a second's work is
 * bounded by the cells, never by the bees or the levels, and the bees handed
 * out at once are those one-at-a-time training would give.
 */
import { describe, expect, it } from 'vitest';
import { advance, bees, BUILDING_KINDS, buildersNow, leverReadout, posts, workingNow, type ByCaste, type GameState } from './engine';
import { budget } from '../test-budget';
import { habited } from './cadence.test-helper';
import { alsoHeld, broodOf, raised } from './ground.test-helper';
import { D } from './num';
import { trainedOn, wantedOf, trainable, type Classes, type Trainers } from './training';

const WAY = ['2,-2', '2,-1', '2,0', '1,1', '0,2', '3,-3', '3,-2', '3,-1', '2,1', '1,2', '0,3', '4,-2'];

/** A hive of `brood` bees on Lilith, sixteen cells held, its buildings raised as far as they have room for three in five of them, and its cells at `level`. Her cells hold past any strike, set by hand: a billion bees would take her heart in the first second, and leave no such hive to play. */
function hive(brood: number, level: number): GameState {
  const ground = alsoHeld({ ...habited(), hive: { ...habited().hive, ...broodOf(brood) } }, ...WAY);
  // 5 × 1.36^(n − 1) is a fifth of them.
  const n = Math.max(1, Math.ceil(Math.log(brood / 25) / Math.log(1.36)) + 1);
  const s = raised(ground, Object.fromEntries(BUILDING_KINDS.map((k) => [k, n])));
  const cells = Object.fromEntries(Object.entries(s.map.cells).map(([k, c]) => [k, c.side === 'hive' ? c : { ...c, hold: D(1e40) }]));
  return { ...s, map: { ...s.map, cells }, honey: D(1e30), levels: Object.fromEntries(Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'hive').map((k) => [k, { level, work: 0 }])) };
}

describe('a hive of a billion bees (#476)', () => {
  /** The quickest of three runs of a 25-minute session, in milliseconds. */
  const timed = (s: GameState): number =>
    Math.min(
      ...[0, 1, 2].map(() => {
        const t = performance.now();
        advance(s, 25 * 60, 'focus');
        return performance.now() - t;
      }),
    );

  it('plays a 25-minute session about as quickly as one of a thousand', () => {
    const [small, large] = [hive(1000, 2), hive(1e9, 60)];
    advance(small, 60, 'focus');
    const [quick, slow] = [timed(small), timed(large)];
    process.stderr.write(`25 minutes played: ${quick.toFixed(0)} ms at a thousand bees, ${slow.toFixed(0)} ms at a billion\n`);
    expect(bees(advance(large, 25 * 60, 'focus')).total).toBeGreaterThan(1e9);
    // The same work a second. The slack is what a busy machine differs by.
    expect(slow).toBeLessThan(3 * quick + budget(100));
  });

  it('reads its posts and its rows by the cell too, every bee in one of them', () => {
    const s = advance(hive(1e9, 60), 600, 'focus');
    const t = performance.now();
    const all = Object.values(posts(s));
    leverReadout(s);
    expect(performance.now() - t).toBeLessThan(budget(100));
    expect(all.length).toBeLessThanOrEqual(Object.values(s.map.cells).filter((c) => c.side === 'hive').length);
    const count = all.reduce((n, p) => n + p.workers + p.chandlers + p.builders + p.soldiers + p.nurses + p.melissae, 0);
    expect(count).toBe(bees(s).total);
    expect(buildersNow(s)).toHaveLength(6);
    // The chandlers with nothing to lay wait at the Heart, and are counted there.
    expect(all.reduce((n, p) => n + p.chandlers, 0)).toBe(bees(s).chandlers);
  });
});

/** `trainedOn` with every bee given out one at a time, to the caste furthest behind what is wanted of it: what a second's training means. */
function oneByOne(classes: Classes, spare: number, trainers: Trainers): Classes {
  const { works, orders } = trainers;
  const wanted = (c: keyof ByCaste): number => wantedOf(orders.wants, trainers, c);
  const building = { nurses: 'nursery', builders: 'lodge', soldiers: 'armoury', chandlers: 'chandlery', melissae: 'shrine' } as const;
  const trained = { ...classes.trained };
  const training = { ...classes.training };
  for (const c of trainable(classes.trained, trainers)) training[c] += 1 / works[building[c]].every;
  for (let left = spare; left > 0; left--) {
    const next = trainable(trained, trainers)
      .filter((c) => training[c] >= 1 - 1e-9)
      .sort((a, b) => trained[a] / wanted(a) - trained[b] / wanted(b))[0];
    if (next === undefined) break;
    trained[next]++;
    training[next] -= 1;
  }
  return { trained, training };
}

describe('training by the hundred (spec 09, Bees)', () => {
  const NONE: ByCaste = { nurses: 0, builders: 0, soldiers: 0, chandlers: 0, melissae: 0 };

  it('gives each caste as many as one at a time would', () => {
    // Buildings that train from a few to thousands a second: levels 20 to 60.
    for (const [nursery, lodge, armoury] of [[20, 20, 20], [35, 30, 25], [30, 45, 38], [50, 20, 44], [40, 40, 40]] as const) {
      const works = workingNow(raised(alsoHeld(habited(), '1,1', '2,0'), { nursery, lodge, armoury }));
      for (const spare of [3, 40, 700, 9000]) {
        for (const queue of [[], ['builders'], ['soldiers', 'nurses']] as const) {
          const trainers: Trainers = { works, work: { chandlers: 0 }, orders: { wants: { nurses: 'all', builders: 5000, soldiers: 'all', chandlers: 0, melissae: 0 }, queue: [...queue] } };
          for (const trained of [NONE, { nurses: 2000, builders: 10, soldiers: 0, chandlers: 0, melissae: 0 }]) {
            const at = { trained, training: NONE };
            const [got, want] = [trainedOn(at, spare, trainers).trained, oneByOne(at, spare, trainers).trained];
            const said = `levels ${nursery}/${lodge}/${armoury}, ${spare} spare, queue ${queue.join()}`;
            // A tie at a share both have reached may go either way by one.
            for (const c of ['nurses', 'builders', 'soldiers'] as const) expect(Math.abs(got[c] - want[c]), `${said}: ${c} ${got[c]} for ${want[c]}`).toBeLessThanOrEqual(1);
            expect(got.nurses + got.builders + got.soldiers, said).toBe(want.nurses + want.builders + want.soldiers);
          }
        }
      }
    }
  });

  it('keeps the part of a second left over for the bee after, so a building faster than one a second loses none', () => {
    const works = workingNow(raised(habited(), { armoury: 19 }));
    const every = works.armoury.every;
    expect(every).toBeLessThan(1);
    let at: Classes = { trained: NONE, training: NONE };
    const trainers: Trainers = { works, work: { chandlers: 0 }, orders: { wants: { nurses: 0, builders: 0, soldiers: 'all', chandlers: 0, melissae: 0 }, queue: [] } };
    for (let i = 0; i < 100; i++) at = trainedOn(at, 1000, trainers);
    expect(at.trained.soldiers).toBe(Math.floor(100 / every + 1e-6));
  });
});
