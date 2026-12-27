/**
 * What a hive's Hero does to each second (spec 09, Heroes; GLOSSARY.md, Hero
 * ability): the uses that act now read as one set of changes (`Acting`),
 * which `play` and every readout take, so both read the same; and a use as
 * time passes. Choosing a Hero and setting an ability off are `heroes.ts`'s.
 * Pure.
 */
import { ratingsOf } from './classes';
import { demonsOf } from './demons';
import { distance, heartOf, neighbours, type Cell } from './map';
import { shellOf, type Shell } from './shells';
import { TUNING } from './tuning';
import { FORMS, type Form, type GameState, type Groundworks, type HeroAbilityId, type HeroUse, type HiveHero } from './state';

/** Every change a Hero makes to a second: 1, none or false where nothing acts. */
export interface Acting {
  /** The soldiers' strike, × this: War cry's. */
  readonly strike: number;
  /** The shell's cell that takes × `takes` of what is worn off it, or none: Quarry's. */
  readonly quarry: { readonly cell: string; readonly takes: number } | null;
  /** Whether soldiers, and melissae, crowding work in full: Charge's. */
  readonly charge: { readonly soldiers: boolean; readonly melissae: boolean };
  /** The cells no husk can take: Sanctuary's. */
  readonly sanctuary: ReadonlySet<string>;
  /** The cell every builder works on in full, and the share of it the held cells beside gain: Raising day's. */
  readonly raising: { readonly cell: string; readonly beside: number } | null;
  /** The cells whose Work adds × `by` of what it adds: Keystone's. */
  readonly keystone: { readonly cells: readonly string[]; readonly by: number } | null;
  /** The hatching and the training, × these: High summer's. */
  readonly hatch: number;
  readonly train: number;
  /** What a share of the workers crowding the honey do instead (`calledFrom`): Call to arms's. */
  readonly crowd: 'strike' | 'wax' | null;
  /** Whether the shell sends no husk: Stillness's. */
  readonly still: boolean;
  /** The shell's cells that turn less away, each with the share less, 1 for one that turns nothing: Breach's. */
  readonly breached: ReadonlyMap<string, number>;
  /** What each husk that dies on wax does: the minutes of strike it costs the front, and those it cuts off every cooldown. Riposte's. */
  readonly riposte: { readonly strike: number; readonly cools: number } | null;
  /** What a cell taken starts with besides the level of the best beside it: its walls, and whether a Work. Footings'. */
  readonly footings: { readonly walls: number; readonly work: boolean } | null;
  /** How much faster wax is laid, whether it costs no honey, and the walls more a cell holds: Buttress's. */
  readonly wax: { readonly faster: number; readonly free: boolean; readonly walls: number };
  /** Whether workers crowding the honey work in full, and what a deposit gives, × this: Honeyflow's. */
  readonly flow: { readonly full: boolean; readonly deposits: number };
  /** The shell's cells that recover nothing: all of them, or the one named. */
  readonly unhealed: 'all' | string | null;
  /** How much faster the builders build a Work, always: the Architect's. */
  readonly works: number;
}

/** What a hive with no Hero, or one with nothing under way, has. */
export const NOT_ACTING: Acting = {
  strike: 1,
  quarry: null,
  charge: { soldiers: false, melissae: false },
  sanctuary: new Set(),
  raising: null,
  keystone: null,
  hatch: 1,
  train: 1,
  crowd: null,
  still: false,
  breached: new Map(),
  riposte: null,
  footings: null,
  wax: { faster: 1, free: false, walls: 0 },
  flow: { full: false, deposits: 1 },
  unhealed: null,
  works: 1,
};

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

/** What `hero` does to a second on `shell`, its uses that act taken together. */
export function actingOf(shell: Shell, hero: HiveHero | null): Acting {
  if (hero === null) return NOT_ACTING;
  let out: Acting = hero.id === 'architect' ? { ...NOT_ACTING, works: T.architect } : NOT_ACTING;
  for (const { ability, form } of hero.slots) {
    const use = hero.uses[ability];
    if (isActing(use)) out = { ...out, ...changes(shell, ability, form, use) };
  }
  return out;
}

/** What the hive's Hero does to a second now. */
export const actingNow = (state: Pick<GameState, 'hero' | 'ladder' | 'map'>): Acting => actingOf(shellOf(state), state.hero);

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
    case 'raisingDay':
      return { raising: { cell, beside: form === 'first' ? T.raisingDay : 0 } };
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

/** `groundworks` once a Raising day of `hero` ends: in its second form, the Work under way on its cell stands. */
export function raisedOn(hero: HiveHero, groundworks: Groundworks): Groundworks {
  const cell = hero.uses.raisingDay?.cells[0];
  const work = cell === undefined ? undefined : groundworks[cell];
  if (work === undefined || work.stands || formOf(hero, 'raisingDay') !== 'second') return groundworks;
  return { ...groundworks, [cell!]: { ...work, work: 0, stands: true } };
}
