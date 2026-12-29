/**
 * Reliquaries (spec 06, Between shells; GLOSSARY.md, Reliquary): a few
 * cells of each shell from Lilith on, laid out by the attempt's seed off the
 * straight road to its heart, seen from the first tending as demons are.
 * Taking one pays royal jelly the first time any attempt takes it, and a
 * cache of honey on every attempt after; each pays once an attempt. A
 * reliquary is never a demon's cell, a deposit or the shell's heart. Derived, never
 * stored: what the state keeps is which were taken (`ladder.reliquaries`,
 * `hive.reliquaries`), by their place in the list. Pure.
 */
import { D, fmt, toNumber } from './num';
import { levelPrice } from './levers';
import { depthOf, distance, heartOf, mapCells, neighbours, type ShellMap } from './map';
import { demonsOf } from './demons';
import { rolls, toSeed } from './rng';
import { bringsRelic } from './hero-trees';
import { firstBounty } from './ladder';
import { shellOf, type Shell } from './shells';
import { TUNING } from './tuning';
import type { GameState, Ladder } from './state';

/** The fewest cells apart two reliquaries stand: never side by side, nor one cell between. */
const APART = 3;

/** How far off the road a reliquary is laid when the ground has room: two cells, so reaching it is a turn aside. */
const OFF = 2;

/** How many reliquaries `shell` holds: none on Propylaia, Lilith's `count[0]`, every shell after `count[1]`. */
export const reliquaryCount = (shell: Shell): number => (shell.place < 0 ? 0 : (TUNING.reliquary.count[Math.min(shell.place, TUNING.reliquary.count.length - 1)] ?? 0));

/** The cells on a shortest way along the ground from the Heart to the shell's heart: the straight road. */
function roadOf(shell: Shell): Set<string> {
  const heart = heartOf(shell);
  const far = depthOf(shell, heart);
  return new Set(mapCells(shell).map((p) => p.key).filter((k) => depthOf(shell, k) + distance(shell, k, heart) === far));
}

/** Each cell's distance along the ground from the nearest of `from`. */
function fieldFrom(shell: Shell, from: ReadonlySet<string>): Map<string, number> {
  const field = new Map([...from].map((k) => [k, 0]));
  const queue = [...from];
  for (let i = 0; i < queue.length; i++) {
    const d = field.get(queue[i]!)! + 1;
    for (const n of neighbours(shell, queue[i]!)) {
      if (field.has(n)) continue;
      field.set(n, d);
      queue.push(n);
    }
  }
  return field;
}

/** How far each cell of `shell` lies off the straight road to its heart, along the ground. */
export const offRoad = (shell: Shell): ReadonlyMap<string, number> => fieldFrom(shell, roadOf(shell));

/** Each shell's reliquaries as laid out, by seed: worked out once a seed. */
const LAID = new WeakMap<Shell, Map<number, readonly string[]>>();

/**
 * `shell`'s reliquaries on `map`, nearest the Heart first (then by key):
 * `reliquaryCount` of the shell's cells past the cells beside the Heart, each ×1 and
 * no demon's or its heart, off the straight road (`OFF` cells where it has
 * room, else one), drawn by the map's seed in a roll of their own (the
 * deposits' roll is untouched), each `APART` cells or more from the others.
 * Fewer where the shell's ground has no room for them.
 */
export function reliquariesOf(shell: Shell, map: Pick<ShellMap, 'seed' | 'cells'>): readonly string[] {
  let bySeed = LAID.get(shell);
  if (!bySeed) LAID.set(shell, (bySeed = new Map()));
  const known = bySeed.get(map.seed);
  if (known) return known;
  const count = reliquaryCount(shell);
  const laid = count === 0 ? [] : lay(shell, map, count);
  bySeed.set(map.seed, laid);
  return laid;
}

function lay(shell: Shell, map: Pick<ShellMap, 'seed' | 'cells'>, count: number): string[] {
  const heart = heartOf(shell);
  const demons = demonsOf(shell);
  const road = roadOf(shell);
  const off = fieldFrom(shell, road);
  const open = mapCells(shell)
    .map((p) => p.key)
    .filter((k) => depthOf(shell, k) > 1 && k !== heart && !road.has(k) && map.cells[k]?.yield === 1 && demons[k] === undefined);
  const far = open.filter((k) => (off.get(k) ?? 0) >= OFF);
  const pool = far.length >= count ? far : open;
  // A roll of the reliquaries' own, so the deposits' roll from the same seed is untouched.
  const roll = rolls(toSeed(map.seed ^ 0x52454c49));
  const shuffled = [...pool].sort();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(roll() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }
  const picked: string[] = [];
  for (const k of shuffled) {
    if (picked.length === count) break;
    if (picked.every((p) => distance(shell, p, k) >= APART)) picked.push(k);
  }
  return picked.sort((a, b) => depthOf(shell, a) - depthOf(shell, b) || (a < b ? -1 : 1));
}

/** The reliquaries of the shell `state` attempts, on its map. */
export const reliquariesNow = (state: Pick<GameState, 'ladder' | 'vow' | 'map'>): readonly string[] => reliquariesOf(shellOf(state), state.map);

/** The royal jelly a reliquary of `shell` pays on its first take ever: `reliquary.jelly` × the shell's first bounty, at least 1, rounded. */
export const reliquaryJelly = (shell: Shell): number => Math.round(Math.max(1, TUNING.reliquary.jelly * firstBounty(shell)));

/** The honey a reliquary of `shell` pays on every take after its first: raising a building to level `reliquary.level`, × the shell's prices, rounded. */
export const reliquaryHoney = (shell: Shell): number => Math.round(toNumber(levelPrice(TUNING.reliquary.level - 1)) * shell.prices);

/** What the reliquary on `key` is to `state`: its place in the shell's list, whether it was taken before by any attempt, and whether this attempt has taken it; null where none is. */
export function reliquaryAt(state: Pick<GameState, 'ladder' | 'vow' | 'map' | 'hive'>, key: string): { readonly index: number; readonly ever: boolean; readonly now: boolean } | null {
  const index = reliquariesNow(state).indexOf(key);
  if (index < 0) return null;
  return { index, ever: (state.ladder.reliquaries[state.ladder.shell] ?? []).includes(index), now: state.hive.reliquaries.includes(index) };
}

/** The reliquary's line in the Inspector: what taking it pays now (`Reliquary · 2 royal jelly`, `Reliquary · 2.4K honey`), or that this attempt has taken it. */
export function reliquaryLine(state: GameState, key: string): string | null {
  const at = reliquaryAt(state, key);
  if (at === null) return null;
  if (at.now) return 'Reliquary · taken';
  const shell = shellOf(state);
  return at.ever ? `Reliquary · ${fmt(D(reliquaryHoney(shell)))} honey` : `Reliquary · ${reliquaryJelly(shell)} royal jelly${bringsRelic(state) ? ' and a Hero’s relic' : ''}`;
}

/**
 * What taking `taken` pays in reliquaries of `shell` (`relics`, the shell's list), each
 * once an attempt (`taking`, its places taken already): royal jelly on a
 * reliquary's first take ever, recorded on `ladder`; a cache
 * of honey on a take after. Null when none of `taken` is one not yet taken.
 */
export function takeReliquaries(shell: Shell, relics: readonly string[], taken: ReadonlySet<string>, taking: readonly number[], ladder: Ladder): { readonly taking: readonly number[]; readonly ladder: Ladder; readonly count: number; readonly jelly: number; readonly honey: number } | null {
  const fresh = [...taken].map((key) => relics.indexOf(key)).filter((index) => index >= 0 && !taking.includes(index));
  if (fresh.length === 0) return null;
  const ever = ladder.reliquaries[ladder.shell] ?? [];
  const first = fresh.filter((index) => !ever.includes(index));
  return {
    taking: [...taking, ...fresh],
    ladder: first.length === 0 ? ladder : { ...ladder, reliquaries: { ...ladder.reliquaries, [ladder.shell]: [...ever, ...first] } },
    count: fresh.length,
    jelly: first.length * reliquaryJelly(shell),
    honey: (fresh.length - first.length) * reliquaryHoney(shell),
  };
}
