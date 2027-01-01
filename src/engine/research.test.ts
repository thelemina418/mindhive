/** Research (spec 09, Research; #716): the queue, how scouts split themselves, and what studying does. */
import { describe, expect, it } from 'vitest';
import { advance, bees, broughtBy, flowersNow, gatheringNow, idleScouts, initialState, lastQueue, leverReadout, permits, queuedWith, researchReadout, returnReport, studiedNow, TUNING, workingNow, type GameState, type ResearchId, type ShellId } from './engine';
import { acted, habited } from './cadence.test-helper';
import { alsoHeld, broodOf, raised, trained } from './ground.test-helper';
import { scoutingNow, sentNow } from './hive';
import { secondsToStudy, splitScouts } from './research';
import { atRest } from './second-hive';
import { swarm } from './swarm';
import { D } from './num';

/** A hive on Samael, with the Dance floor and Armoury at level 5 and the rest at 1, 40 scouts, ground near its pollen, and `pollen`. */
const hive = (pollen = 0, shell: ShellId = 'samael'): GameState => {
  const s: GameState = { ...initialState(5, shell), habits: habited().habits, clock: 0 };
  const held = alsoHeld({ ...s, pollen: D(pollen), hive: { ...s.hive, ...broodOf(600) } }, '2,0', '1,1', '2,-1', '3,0', '4,0', '5,0');
  const t = trained(raised(held, { armoury: 5, 'dance floor': 5, heart: 1, nursery: 1, lodge: 1 }), { scouts: 40, soldiers: 0 });
  return { ...t, orders: { ...t.orders, wants: { ...t.hive.trained } } };
};
const queued = (s: GameState, ...queue: ResearchId[]): GameState => acted(s, { type: 'setResearch', queue, at: 0 });
const played = (s: GameState, seconds: number): GameState => advance(acted(s, { type: 'beginFocus', planet: 'Saturn', habit: null, minutes: null, at: 0 }), seconds, 'focus');
const beaten = (s: GameState, ...shells: ShellId[]): GameState => ({ ...s, ladder: { ...s.ladder, defeats: shells.map((shell) => ({ shell, vow: 0, credited: 0 })) } });
const may = (s: GameState, ...queue: ResearchId[]) => permits(s, { type: 'setResearch', queue });
const pollen = (s: GameState) => s.pollen.toNumber();

describe('the queue', () => {
  const s = hive();

  it('is set in tending alone, each thing once and one of a pair, whether or not its building is there yet', () => {
    expect(may(s, 'rams', 'broodSong', 'armoury')).toBe(true);
    expect(may(s, 'rams', 'rams')).toEqual({ refused: true });
    expect(may(s, 'rams', 'spearhead')).toEqual({ refused: true });
    expect(may(beaten(s, 'golachab'), 'rams', 'spearhead')).toBe(true);
    expect(may({ ...s, abilities: ['rams'] }, 'spearhead')).toEqual({ refused: true });
    expect(may({ ...s, abilities: ['rams'] }, 'rams')).toEqual({ refused: true });
    expect(may(s)).toEqual({ refused: true });
    expect(may(hive(0, 'gamaliel'), 'rams')).toEqual({ refused: true });
    expect(may(played(s, 1), 'rams')).toEqual({ waits: 'focus' });
  });

  it('takes an ability before what never runs out, and in the place of the other of its pair', () => {
    const t = queued(s, 'rams', 'armoury');
    expect(queuedWith(t, 'broodSong')).toEqual(['rams', 'broodSong', 'armoury']);
    expect(queuedWith(t, 'spearhead')).toEqual(['spearhead', 'armoury']);
    expect(queuedWith(beaten(t, 'golachab'), 'spearhead')).toEqual(['rams', 'spearhead', 'armoury']);
    expect(queuedWith(t, 'heart')).toEqual(['rams', 'armoury', 'heart']);
  });

  it('is studied from its head, passing over what waits for a level or for its building’s first ability', () => {
    expect(studiedNow(queued(s, 'broodSong', 'armoury', 'rams'))).toBe('rams');
    expect(studiedNow(queued(s, 'broodSong'))).toBeNull();
    expect(studiedNow(queued({ ...s, abilities: ['rams'] }, 'broodSong', 'armoury'))).toBe('armoury');
  });

  it('can be what the last hive studied, as far as this one may', () => {
    const t = swarm(beaten({ ...queued(s, 'rams'), abilities: ['choir', 'rams'], research: { ...s.research, endless: { armoury: 2 } } }, 'samael'));
    expect(t.research).toEqual({ queue: [], spent: {}, endless: {}, last: ['choir', 'rams', 'armoury'] });
    const on = { ...hive(), research: t.research };
    expect(lastQueue(on)).toEqual(['choir', 'rams', 'armoury']);
    expect(lastQueue({ ...on, abilities: ['spearhead'] })).toEqual(['choir', 'armoury']);
  });
});

describe('the scouts', () => {
  const flowers = [{ key: 'a', holds: 6 }, { key: 'b', holds: 4 }];
  const split = (scouts: number, held = 0, busy = true, at = flowers) => splitScouts({ flowers: at, scouts, each: 0.01, baskets: 1, held, busy });

  it('split at all in a hive of more than numbers count by ones', () => {
    for (const n of [1e15, 1e17, 1e25, 1e60]) expect(split(n).students / n, String(n)).toBeCloseTo(split(1e12).students / 1e12, 3);
  });

  it('split so that what is brought is used, however many they are', () => {
    for (const n of [3, 12, 400, 1e6]) {
      const { at, students, uses } = split(n);
      expect(students + at.reduce((sum, g) => sum + g.scouts, 0)).toBeCloseTo(n, 6);
      expect(uses, `${n}`).toBeGreaterThanOrEqual(broughtBy(at));
      // One fewer at study would leave some of it.
      expect(split(n).students === 0 || (students - 1) * 0.01 * TUNING.research.study < broughtBy(split(n).at) * 1.5).toBe(true);
    }
  });

  it('all fetch with nothing to study, one at the least while there is something, and all study with no pollen in reach', () => {
    expect(split(9, 1e9, false).students).toBe(0);
    expect(split(9, 1e9).students).toBe(8);
    expect(split(1, 1e9).students).toBe(0);
    expect(split(9, 1e9, true, [])).toMatchObject({ students: 9, at: [] });
    expect(split(0, 10)).toMatchObject({ students: 0, at: [] });
  });

  it('are all wanted while there is something to study, and as the pollen in reach has places for with nothing', () => {
    const row = (s: GameState) => leverReadout(s).find((r) => r.kind === 'dance floor')!;
    const s = hive();
    expect(flowersNow(s).length).toBeGreaterThan(0);
    expect(row(s).all).toBe(Math.min(row(s).room!, flowersNow(s).length * TUNING.places.scouts));
    expect(row(queued(s, 'rams')).all).toBe(row(s).room);
  });

  it('are idle where there is something they might study and nothing queued', () => {
    expect([idleScouts(hive()), idleScouts(queued(hive(), 'rams')), idleScouts(initialState(5, 'gamaliel'))]).toEqual([true, false, false]);
  });
});

describe('studying', () => {
  it('uses pollen as it goes, and gives the ability in the middle of a session', () => {
    const s = queued(hive(100), 'rams');
    const first = played(s, 1);
    const { at, uses } = scoutingNow(s);
    expect(pollen(first)).toBeCloseTo(100 + broughtBy(at) - uses, 6);
    expect(first.research.spent.rams).toBeCloseTo(uses, 6);
    const done = played(s, 4000);
    expect(done.abilities).toEqual(['rams']);
    expect(done.research).toMatchObject({ queue: [], spent: {} });
    // No more than its price went into it.
    expect(pollen(done)).toBeCloseTo(100 + done.hive.tally.pollen.toNumber() - TUNING.abilities.price, 4);
    expect(done.hive.tally.researched).toEqual(['rams']);
  });

  it('plays the same in one go as in many', () => {
    const s = queued(hive(60), 'rams', 'armoury');
    const whole = played(s, 900);
    let parts = played(s, 1);
    for (let i = 0; i < 29; i++) parts = advance(parts, 31, 'focus');
    // What the Grimoire flags is noted between one call and the next, so a cell held and lost within one isn't.
    expect({ ...parts, grimoire: whole.grimoire }).toEqual(whole);
  });

  it('waits for pollen where there is none, and loses nothing by being put off', () => {
    const s = queued(hive(), 'rams');
    const t = played({ ...s, hive: { ...s.hive, trained: { ...s.hive.trained, scouts: 0 } }, orders: { ...s.orders, wants: { ...s.orders.wants, scouts: 0 } } }, 600);
    expect([t.abilities, t.research.spent]).toEqual([[], {}]);
    const half = { ...s, research: { ...s.research, spent: { rams: 4 } } };
    const other = queued(half, 'armoury');
    expect(other.research.spent).toEqual({ rams: 4 });
    expect(researchReadout(queued(other, 'rams'))!.now).toMatchObject({ id: 'rams', put: 4, price: 10 });
  });

  it('never runs out: a building’s own goes back to the queue’s end, dearer and stronger each time', () => {
    const { price, dearer, gives } = TUNING.research;
    const s = queued({ ...hive(price * (1 + dearer) + 1), abilities: ['rams', 'broodSong'], research: { ...hive().research, spent: { nursery: price - 1 } }, queen: { ...hive().queen, Mercury: 20 } }, 'armoury', 'nursery');
    const t = played(s, 1200);
    expect(t.hive.tally.researched.slice(0, 2)).toEqual(['armoury', 'nursery']);
    expect(t.research.queue).toHaveLength(2);
    const times = t.research.endless.armoury!;
    expect(times).toBeGreaterThanOrEqual(1);
    const was = { ...t, research: { ...t.research, endless: {} } };
    expect(workingNow(t).armoury.each / workingNow(was).armoury.each).toBeCloseTo(gives ** times, 9);
    expect(workingNow(t).heart.each).toBe(workingNow(was).heart.each);
    expect(researchReadout(t)!.rows.find((r) => r.kind === 'armoury')!.boost).toMatchObject({ times, price: price * dearer ** times });
  });

  it('is told in the return report, and kept by a hive at rest', () => {
    const done = acted(played(queued(hive(100), 'rams'), 4000), { type: 'endFocus', at: 4_000_000 });
    expect(returnReport(done).find((l) => l.kind === 'research')).toMatchObject({ name: 'Researched', research: ['rams'] });
    expect(atRest(done).research).toBe(done.research);
  });
});

describe('the screen', () => {
  it('reads how each stands, and what it will ask once its turn comes', () => {
    const s = queued({ ...hive(50), abilities: ['choir'] }, 'rams', 'broodSong', 'shrine');
    const r = researchReadout(s)!;
    const row = (kind: string) => r.rows.find((x) => x.kind === kind)!;
    expect(row('armoury').pair.map((i) => [i.stands, i.place, i.price])).toEqual([['open', null, 60], ['now', 1, 60]]);
    expect(row('nursery')).toMatchObject({ waits: 5, pair: [{ stands: 'ahead', place: 2, price: 360 }, { stands: 'ahead', place: null, price: 360 }] });
    expect(row('shrine').pair.map((i) => i.stands)).toEqual(['done', 'shut']);
    expect([row('shrine').boost.stands, row('armoury').boost.stands]).toEqual(['open', 'ahead']);
    expect(r.next.map((i) => i.id)).toEqual(['broodSong', 'shrine']);
    expect(r.fetching + r.students).toBe(bees(s).scouts);
    expect(researchReadout(initialState(5, 'gamaliel'))).toBeNull();
  });

  it('says how long there is to go to within a few hundredths, whatever pollen is held and however many scouts there are', () => {
    const base = sentNow(queued({ ...hive(0), abilities: ['choir'] }, 'rams'));
    for (const scouts of [2, 10, 40, 200])
      for (const held of [0, 5, 20, 50, 58, 400])
        for (const need of [60, 360]) {
          const s = { ...base, scouts, held };
          // Played as the rules play it, a second at a time.
          let [t, left, has] = [0, need, held];
          for (; left > 1e-9 && t < 200_000; t++) {
            const { at, uses } = splitScouts({ ...s, held: has });
            has += broughtBy(at);
            const used = Math.min(uses, left, has);
            [left, has] = [left - used, has - used];
          }
          const says = secondsToStudy(s, need)!;
          expect(Math.abs(says - t), `${scouts} scouts, ${held} held of ${need}: ${says} for ${t}`).toBeLessThan(Math.max(3, t * 0.04));
        }
    expect(secondsToStudy({ ...base, flowers: [], held: 20 }, 60)).toBeNull();
    expect(secondsToStudy({ ...base, flowers: [], held: 80 }, 60)).toBeGreaterThan(0);
    expect(secondsToStudy({ ...base, scouts: 0, held: 80 }, 60)).toBeNull();
  });

  it('says how long there is to go, as it is played', () => {
    const s = queued(hive(100), 'rams');
    const left = researchReadout(s)!.now!.left!;
    expect(played(s, Math.ceil(left * 1.25) + 2).abilities).toEqual(['rams']);
    expect(played(s, Math.floor(left * 0.75) - 1).abilities).toEqual([]);
    expect(gatheringNow(s).length).toBeGreaterThan(0);
  });
});
