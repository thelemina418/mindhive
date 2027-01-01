/**
 * What a hive's Hero does to each second (spec 09, Heroes; GLOSSARY.md, Hero
 * ability): the uses that act now read as one set of changes with the
 * abilities the hive has taken (`Acting`, `acting.ts`); and a use as time
 * passes. Choosing a Hero and setting an ability off are `heroes.ts`'s.
 * Pure.
 */
import { NOT_ACTING, type Acting } from './acting';
import { withAbilities } from './ability-rules';
import { ratingsOf } from './classes';
import { demonsOf } from './demons';
import { distance, heartOf, neighbours, type Cell } from './map';
import { shellOf, type Shell } from './shells';
import { TUNING } from './tuning';
import { FORMS, type Form, type GameState, type HeroAbilityId, type HeroUse, type HiveHero } from './state';

/** What a hive has researched: its abilities, and how many times each building's boost is done. */
type Researched = Pick<GameState, 'abilities'> & Pick<GameState['research'], 'endless'>;

const T = TUNING.heroes;

/** `row`'s number for `form`: a table's three are its plain form's and its fork's two. */
export const inForm = <V>(row: readonly [V, V, V], form: Form): V => row[FORMS.indexOf(form)]!;

/** The seconds `ability` acts in `form`. */
export const actsFor = (ability: HeroAbilityId, form: Form): number => inForm(T.minutes[ability], form) * 60;

/** Whether `ability` is aimed at a cell. */
export const isAimed = (ability: HeroAbilityId): boolean => (T.aimed as readonly string[]).includes(ability);

/** The credited focus seconds a use of `ability` in `form` costs: less for one aimed at a cell, but where it would act for all of them. */
export const cooldownOf = (ability: HeroAbilityId, form: Form): number => (isAimed(ability) && inForm(T.minutes[ability], form) < T.cooldown.cell ? T.cooldown.cell : T.cooldown.other) * 60;

/** Float error a second forgives, by sums of small advances. */
const SLACK = 1e-6;
export const isActing = (use: HeroUse | undefined): use is HeroUse => use !== undefined && use.left > SLACK;
export const isReady = (use: HeroUse | undefined): boolean => use === undefined || use.wait <= SLACK;

/** The form `ability` has in `hero`'s slots; `plain` for one it doesn't have. */
export const formOf = (hero: HiveHero, ability: HeroAbilityId): Form => hero.slots.find((s) => s.ability === ability)?.form ?? 'plain';

/** What `hero`, its uses that act taken together, and what the hive has researched do to a second on `shell`. */
export function actingOf(shell: Shell, hero: HiveHero | null, { abilities, endless }: Researched): Acting {
  let out: Acting = NOT_ACTING;
  for (const { ability, form } of hero?.slots ?? []) {
    const use = hero!.uses[ability];
    if (isActing(use)) out = { ...out, ...changes(shell, ability, form, use) };
  }
  return { ...withAbilities(out, abilities), endless };
}

/** What the hive's Hero and its abilities do to a second now. */
export const actingNow = (state: Pick<GameState, 'hero' | 'abilities' | 'research' | 'ladder' | 'vow' | 'map'>): Acting => actingOf(shellOf(state), state.hero, { abilities: state.abilities, endless: state.research.endless });

/** What `use` of `ability` changes while it acts in `form`. */
function changes(shell: Shell, ability: HeroAbilityId, form: Form, { cells, moved }: HeroUse): Partial<Acting> {
  const cell = cells[0]!;
  switch (ability) {
    case 'warCry':
      return { strike: inForm(T.warCry, form) };
    case 'quarry':
      return { quarry: { cell, takes: T.quarry }, ...(form === 'first' ? { unhealed: cell } : {}) };
    case 'charge':
      return { charge: { soldiers: true, melissae: form === 'second' } };
    case 'sanctuary':
      return { sanctuary: new Set(form === 'first' ? [cell, ...neighbours(shell, cell)] : [cell]) };
    case 'movingDay':
      return { moving: { leaves: form === 'second' } };
    case 'keystone':
      return { keystone: { cells, by: inForm(T.keystone, form) } };
    case 'highSummer':
      return { hatch: T.highSummer, train: form === 'second' ? T.highSummer : 1 };
    case 'callToArms':
      return { crowd: form === 'second' ? 'wax' : 'strike' };
    case 'stillness':
      return { still: true, ...(form === 'second' ? { unhealed: 'all' as const } : {}) };
    case 'breach':
      return { breached: new Map([...(form === 'first' ? neighbours(shell, cell).map((k) => [k, T.breach] as const) : []), [cell, moved ? T.breach : 1]]) };
    case 'riposte':
      return { riposte: { strike: T.riposte.strike, cools: form === 'second' ? T.riposte.cools : 0 } };
    case 'footings':
      return { footings: { walls: inForm(T.footings, form), work: form === 'second' } };
    case 'buttress':
      return { wax: { faster: T.buttress.faster, free: form === 'first', walls: form === 'second' ? T.buttress.walls : 0 } };
    case 'honeyflow':
      return { flow: { full: true, deposits: inForm(T.honeyflow, form) } };
    // What sleeps is kept on the map's cells (`lulled`), where every demon's rule reads it.
    case 'lullaby':
      return form === 'second' ? { unhealed: cell } : {};
  }
}

/** Of what the shell's cell `key` recovers, the share it does while `acting`: all or none. */
export const heals = ({ unhealed }: Acting, key: string): number => (unhealed === 'all' || unhealed === key ? 0 : 1);

const withUses = (hero: HiveHero, change: (use: HeroUse, ability: HeroAbilityId) => HeroUse): HiveHero => ({
  ...hero,
  uses: Object.fromEntries(Object.entries(hero.uses).map(([a, u]) => [a, change(u, a as HeroAbilityId)])),
});

/** `hero` a second of the hive's play later, with the abilities that ended in it. */
export function actedOn(hero: HiveHero): { hero: HiveHero; ended: HeroAbilityId[] } {
  const ended: HeroAbilityId[] = [];
  const next = withUses(hero, (use, ability) => {
    if (!isActing(use)) return use;
    const left = use.left - 1;
    if (left > SLACK) return { ...use, left };
    ended.push(ability);
    return { ...use, left: 0 };
  });
  return { hero: next, ended };
}

/** `hero` with its cooldowns `seconds` further run down: by credited focus, and by the ground a Warrior takes. */
export const cooled = (hero: HiveHero | null, seconds: number): HiveHero | null =>
  hero === null || !(seconds > 0) || Object.values(hero.uses).every((u) => u.wait <= 0) ? hero : withUses(hero, (use) => ({ ...use, wait: Math.max(0, use.wait - seconds) }));

/** Whether the shell's cell `key` turns any strike or magic away. */
export const turnsAny = (shell: Shell, key: string): boolean => Object.values(ratingsOf(shell, key)).some((turned) => turned > 0);

/** The cells `hero`'s Lullaby has asleep: the demon's it was set off on, and in its first form every one of its kind's, whoever holds them. */
export function lullabyOn(shell: Shell, hero: HiveHero | null): ReadonlySet<string> {
  const use = hero?.uses.lullaby;
  if (hero === null || !isActing(use)) return new Set();
  if (formOf(hero, 'lullaby') !== 'first') return new Set(use.cells);
  const demons = demonsOf(shell);
  return new Set(Object.keys(demons).filter((key) => demons[key] === demons[use.cells[0]!]));
}

/** `cells` with those of `hero`'s Lullaby marked asleep and no other: `cells` themselves where they are already. */
export function lulled(shell: Shell, cells: Readonly<Record<string, Cell>>, hero: HiveHero | null): Readonly<Record<string, Cell>> {
  const on = lullabyOn(shell, hero);
  const wrong = Object.keys(cells).filter((key) => on.has(key) !== (cells[key]!.asleep === true));
  if (wrong.length === 0) return cells;
  const awake = ({ side, hold, yield: y }: Cell): Cell => ({ side, hold, yield: y });
  return { ...cells, ...Object.fromEntries(wrong.map((key) => [key, on.has(key) ? { ...cells[key]!, asleep: true as const } : awake(cells[key]!)])) };
}

/** `use` of a Quarry or a Breach once its cell fell: over, or where it `moves`, on the shell's cell beside it nearest the shell's heart that it does something to, for the time it has left. */
function fellFrom(shell: Shell, cells: Readonly<Record<string, Cell>>, use: HeroUse, moves: boolean, does: (key: string) => boolean): HeroUse {
  const heart = heartOf(shell);
  const next = neighbours(shell, use.cells[0]!)
    .filter((k) => cells[k]?.side === 'shell' && does(k))
    .sort((a, b) => distance(shell, a, heart) - distance(shell, b, heart) || (a < b ? -1 : 1))[0];
  return moves && next !== undefined ? { ...use, cells: [next], moved: true } : { ...use, left: 0 };
}

/**
 * `hero` once the hive has taken `taken`, `cells` as they stand after it: a
 * Warrior's cooldowns shorter for each, and a Quarry or a Breach whose cell
 * fell over or gone on (`fellFrom`). A Breach of the cells beside it too acts
 * on for those.
 */
export function tookGround(shell: Shell, cells: Readonly<Record<string, Cell>>, hero: HiveHero | null, taken: ReadonlySet<string>): HiveHero | null {
  if (hero === null) return hero;
  const cut = hero.id === 'warrior' ? cooled(hero, T.warrior * 60 * taken.size)! : hero;
  return withUses(cut, (use, ability) => {
    if (!isActing(use) || !taken.has(use.cells[0] ?? '')) return use;
    const form = formOf(cut, ability);
    if (ability === 'quarry') return fellFrom(shell, cells, use, form === 'second', () => true);
    if (ability === 'breach' && form !== 'first') return fellFrom(shell, cells, use, form === 'second', (key) => turnsAny(shell, key));
    return use;
  });
}

/** `hero` once Works have moved as `moves` says, from cell to cell: a Keystone goes with its Work. */
export const keptWith = (hero: HiveHero | null, moves: ReadonlyMap<string, string>): HiveHero | null =>
  hero === null || moves.size === 0 || !isActing(hero.uses.keystone) ? hero : withUses(hero, (use, ability) => (ability === 'keystone' ? { ...use, cells: use.cells.map((key) => moves.get(key) ?? key) } : use));
