/**
 * What each Hero ability is worth on a hive under way (spec 09, Heroes;
 * #537): `npx tsx scripts/hero-worth.ts <save file> [--bare]`. It plays a copy of the
 * exported save on in focus, with each ability in each form set off once at
 * the start, against the same Hero with nothing set off, and prints the
 * minutes to the shell's banishing and what changed after `MINUTES`. One aimed
 * at a cell is tried on several, and the best is shown. `--bare` takes the
 * hive's wax and its chandlers away first, for what keeps ground. It writes
 * nothing.
 */
import { readFileSync } from 'node:fs';
import { advance, apply, bees, FORMS, fallen, harvestOrderOf, HEART, HERO_ABILITIES, HERO_IDS, heartOf, isAimed, permits, shellOf, strikePlanOf, type Form, type GameState, type HeroAbilityId, type HeroId, type WorkKind } from '../src/engine/engine';
import { FULL_HEROES } from '../src/engine/heroes.test-helper';
import { D, fmt } from '../src/engine/num';
import { createSaveStore } from '../src/save/store';

const MINUTES = 25;
const MOST = 60;

const file = process.argv[2];
if (file === undefined) throw new Error('Usage: npx tsx scripts/hero-worth.ts <save file>');
const loaded = createSaveStore({ getItem: () => null, setItem: () => {}, }).importText(readFileSync(file, 'utf8'));
if (!loaded.ok) throw new Error('The save could not be read.');

const bare = process.argv.includes('--bare');
const { hive, orders } = loaded.state;
const kept: GameState = bare ? { ...loaded.state, wax: {}, hive: { ...hive, trained: { ...hive.trained, chandlers: 0 } }, orders: { ...orders, wants: { ...orders.wants, chandlers: 0 } } } : loaded.state;

/** The save in tending with nothing owed, led by no one, every Hero won and grown, and auto-swarm off, so the hive stays where it falls. */
const start: GameState = { ...kept, session: { ...kept.session, mode: 'tending' }, report: null, honesty: null, breather: null, banked: null, hero: null, heroes: FULL_HEROES, autoSwarm: false };

/** The richest cells but the Heart, and the held cells soldiers strike from, the strongest edge first. */
const rich = harvestOrderOf(start).map((c) => c.key).filter((key) => key !== HEART);
const edges = [...new Set(strikePlanOf(start).front.flatMap((c) => c.edges.map((e) => e.from)))].filter((key) => key !== HEART);
/** The Works an Architect would have standing. */
const WORKS: readonly (readonly [string | undefined, WorkKind])[] = [[rich[0], 'granary'], [edges[0], 'gatehouse'], [edges[1], 'rampart']];
const worked: GameState = { ...start, groundworks: { ...start.groundworks, ...Object.fromEntries(WORKS.flatMap(([key, kind]) => (key === undefined ? [] : [[key, { kind, work: 0, stands: true }]]))) } };

/** The cells to try an ability on: those it may be aimed at, among the first of the front, the shell's heart, the edges, the richest and the Heart. */
const tries = [...strikePlanOf(start).front.slice(0, 4).map((c) => c.key), heartOf(shellOf(start)), ...edges.slice(0, 3), ...rich.slice(0, 1), HEART];

const led = (hero: HeroId, ability: HeroAbilityId, form: Form): GameState =>
  apply(hero === 'architect' ? worked : start, { type: 'lead', hero, slots: [{ ability, form }, { ability: HERO_ABILITIES[hero].find((a) => a !== ability)!, form: 'plain' }], at: 0 });

/** The hive played on in focus: the minute the shell fell, and the hive as it stood at `MINUTES` (or at the fall). */
function played(from: GameState): { fell: number | null; at: GameState } {
  let s: GameState = { ...from, session: { ...from.session, mode: 'focus' } };
  let at = s;
  for (let t = 0; t < MOST * 60; t += 10) {
    if (fallen(s)) return { fell: t / 60, at: t <= MINUTES * 60 ? s : at };
    if (t === MINUTES * 60) at = s;
    s = advance(s, 10, 'focus');
  }
  return { fell: null, at };
}

/** One run in a row of the table. */
function row(name: string, from: GameState): { line: string; fell: number; lost: number; honey: number } {
  const { fell, at } = played(from);
  const after = at.hive;
  const honey = after.tally.made.sub(from.hive.tally.made);
  const of = (n: number, was: number): string => fmt(D(n - was));
  const cells = [name.padEnd(28), (fell === null ? 'stands' : `${fell.toFixed(1)} min`).padStart(9), of(after.cellsTaken, from.hive.cellsTaken).padStart(6), of(after.cellsLost, from.hive.cellsLost).padStart(5), fmt(honey).padStart(9), of(bees(at).total, 0).padStart(9), of(after.tally.levels, from.hive.tally.levels).padStart(7), of(after.tally.waxLaid, from.hive.tally.waxLaid).padStart(9)];
  return { line: cells.join('  '), fell: fell ?? 1e9, lost: after.cellsLost, honey: honey.toNumber() };
}

console.log(`${shellOf(start).name}, ${bees(start).total} bees. Taken to honey: by ${MINUTES} min, or the fall.`);
console.log(['ability'.padEnd(28), 'banished'.padStart(9), 'taken', ' lost', '    honey', '     bees', ' levels', '      wax'].join('  '));
for (const hero of HERO_IDS) {
  console.log(row(`${hero}, none`, led(hero, HERO_ABILITIES[hero][0], 'plain')).line);
  for (const ability of HERO_ABILITIES[hero])
    for (const form of FORMS) {
      const s = led(hero, ability, form);
      const on = (isAimed(ability) ? [...new Set(tries)] : [null]).filter((cell) => permits(s, { type: 'setOff', ability, cell }) === true);
      const runs = on.map((cell) => {
        const set = apply(s, { type: 'setOff', ability, cell, at: 0 });
        // A Raising day that ends with a Work is given one to end with.
        const work = { type: 'orderWork', cell: cell ?? '', kind: 'gatehouse' } as const;
        const once = ability === 'raisingDay' && form === 'second' && permits(set, work) === true ? apply(set, { ...work, at: 0 }) : set;
        const second = ability === 'keystone' && form === 'first' ? on.find((c) => c !== cell) : undefined;
        return row(`  ${ability} ${form}${cell === null ? '' : ` ${cell}`}`, second === undefined ? once : apply(once, { type: 'setOff', ability, cell: second, at: 0 }));
      });
      const best = runs.sort((a, b) => a.fell - b.fell || a.lost - b.lost || b.honey - a.honey)[0];
      console.log(best?.line ?? `  ${ability} ${form}: nowhere to aim it`);
    }
}
