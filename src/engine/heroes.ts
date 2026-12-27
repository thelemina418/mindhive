/**
 * The Hero as the player leads by it (spec 09, Heroes; ADR 0039): choosing
 * who leads a hive, and setting a Hero ability off, both in tending. What an
 * ability does while it acts is `hero-rules.ts`'s. Pure.
 */
import { worksCounted, workOn } from './groundworks';
import { cooldownOf, formOf, actsFor, isActing, isAimed, isReady, lullabyOn, lulled, turnsAny } from './hero-rules';
import { struckAt } from './demon-rules';
import { demonAt, demonsOf } from './demons';
import { hasMagic } from './classes';
import { neighbours } from './map';
import { shellOf } from './shells';
import { heroesWon, leadsNext, sameSlots, treeAllows } from './hero-trees';
import { attemptBees, type GameState, type HeroAbilityId, type HeroId, type HeroSlot, type HiveHero } from './state';
import { TUNING } from './tuning';
import { vowBrood } from './vows';

const T = TUNING.heroes;

/** Whether Heroes are met: once a first shell's heart has been taken (Propylaia's gate opened). */
export const showsHeroes = (state: Pick<GameState, 'ladder' | 'hero'>): boolean => state.hero !== null || state.ladder.defeats.length > 0;

/** Whether the hive may still take a Hero, or another: before it has played a second, or while none leads it. */
export const picksHero = (state: Pick<GameState, 'ladder' | 'hero' | 'hive'>): boolean => showsHeroes(state) && (state.hero === null || state.hive.played === 0);

/** Whether `slots` are the hive's own Hero's with only more to them: an empty slot filled, or an ability that is not acting upgraded. Allowed at any time in tending, and what is under way goes on. */
export function addsTo(state: Pick<GameState, 'hero'>, hero: HeroId, slots: readonly HeroSlot[]): boolean {
  if (state.hero?.id !== hero || slots.length < state.hero.slots.length || sameSlots(slots, state.hero.slots)) return false;
  const { slots: had, uses } = state.hero;
  return had.every((was, i) => was.ability === slots[i]!.ability && (was.form === slots[i]!.form || (was.form === 'plain' && !isActing(uses[was.ability]))));
}

/** `state` with the demons its Hero has asleep marked so on the map, and no other (`lulled`). */
function slept(state: GameState): GameState {
  const cells = lulled(shellOf(state), state.map.cells, state.hero);
  return cells === state.map.cells ? state : { ...state, map: { ...state.map, cells } };
}

/** Whether `lead` would act: a Hero won, `slots` as its tree allows and not as they are now, and the hive one that may take a Hero, or its own Hero given more. */
export const mayLead = (state: GameState, hero: HeroId, slots: readonly HeroSlot[]): boolean =>
  heroesWon(state).includes(hero) && treeAllows(state.heroes.trees[hero], hero, slots) && (addsTo(state, hero, slots) || (picksHero(state) && !(state.hero?.id === hero && sameSlots(slots, state.hero.slots))));

/** The bees a hive begins with past its own where `hero` leads it: the Matriarch's. */
const moreBees = (state: Pick<GameState, 'ladder' | 'vows'>, hero: HeroId | undefined): number => (hero === 'matriarch' ? attemptBees(state.ladder.shell) * vowBrood(state.vows) * (T.matriarch - 1) : 0);

/** `state` led by `hero` with `slots`, nothing set off yet, or its own Hero given more (`addsTo`). A Matriarch’s bees come with the choice, and go when another is chosen instead. */
export function lead(state: GameState, hero: HeroId, slots: readonly HeroSlot[]): GameState {
  const set = slots.map(({ ability, form }) => ({ ability, form }));
  if (addsTo(state, hero, slots)) return { ...state, hero: { ...state.hero!, slots: set } };
  const brood = state.hive.brood + moreBees(state, hero) - moreBees(state, state.hero?.id);
  return slept({ ...state, hero: { id: hero, slots: set, uses: {}, own: null }, hive: { ...state.hive, brood } });
}

/** `state`, an attempt just begun, led by whom `last`, as the hive left it, had lead the next (`leadsNext`): every ability ready, and nothing planned past it. */
export function ledOn(state: GameState, last: GameState): GameState {
  const next = leadsNext(last);
  return next === null ? state : { ...lead(state, next.id, next.slots), heroes: { ...state.heroes, next: null } };
}

/** How many cells `ability` of `hero` is aimed at in all. */
const aims = (hero: HiveHero, ability: HeroAbilityId): number => (!isAimed(ability) ? 0 : ability === 'keystone' && formOf(hero, 'keystone') === 'first' ? 2 : 1);

/** Whether `ability`, set off, still waits for another cell: a Keystone on two Works with one chosen, before the hive has played on. */
const wantsMore = (hero: HiveHero, ability: HeroAbilityId): boolean => {
  const use = hero.uses[ability];
  return isActing(use) && use.cells.length < aims(hero, ability) && use.left === actsFor(ability, formOf(hero, ability));
};

/** Whether `ability` may be aimed at `cell`: Quarry at the shell's; Breach at one of those that turns something away, or in its first form beside one; Lullaby at a demon's; Sanctuary at a held one its husks may strike; Raising day at any held; Keystone at one whose Work stands. */
export function aimsAt(state: GameState, ability: HeroAbilityId, cell: string): boolean {
  const { cells } = state.map;
  const side = cells[cell]?.side;
  const shell = shellOf(state);
  if (ability === 'quarry') return side === 'shell';
  if (ability === 'lullaby') return demonAt(shell, cells, cell) !== null;
  if (ability === 'breach') return side === 'shell' && [cell, ...(state.hero !== null && formOf(state.hero, 'breach') === 'first' ? neighbours(shell, cell) : [])].some((k) => cells[k]?.side === 'shell' && turnsAny(shell, k));
  if (side !== 'hive') return false;
  if (ability === 'sanctuary') return struckAt(shell, cell);
  return ability === 'raisingDay' || (ability === 'keystone' && workOn(state, cell)?.stands === true);
}

/** Whether `ability` does anything on the shell attempted: what meets its husks, only where it sends them; a Breach, where its ground turns anything away; a Lullaby, where a demon stands. */
export function servesHere(state: GameState, hero: HiveHero, ability: HeroAbilityId): boolean {
  const shell = shellOf(state);
  if (ability === 'breach') return hasMagic(shell);
  if (ability === 'lullaby') return Object.keys(demonsOf(shell)).some((key) => state.map.cells[key]?.side === 'shell');
  const meets = ['sanctuary', 'stillness', 'riposte', 'buttress'].includes(ability) || (ability === 'callToArms' && formOf(hero, ability) === 'second');
  return shell.surges !== null || !meets;
}

/** Whether `ability` may be set off now, on `cell` where it is aimed (null for one that isn't): in a slot of the hive's Hero, its cooldown run down, or a second cell still to choose. */
export function maySetOff(state: GameState, ability: HeroAbilityId, cell: string | null): boolean {
  const { hero } = state;
  if (hero === null || !hero.slots.some((s) => s.ability === ability) || !servesHere(state, hero, ability)) return false;
  if (isAimed(ability) !== (cell !== null)) return false;
  if (cell !== null && !aimsAt(state, ability, cell)) return false;
  return isReady(hero.uses[ability]) || (wantsMore(hero, ability) && !hero.uses[ability]!.cells.includes(cell!));
}

/** `state` with `ability` set off, on `cell` where it is aimed: it acts from the next second the hive plays, and its cooldown begins. */
export function setOff(state: GameState, ability: HeroAbilityId, cell: string | null): GameState {
  const hero = state.hero!;
  const more = wantsMore(hero, ability) ? hero.uses[ability]!.cells : [];
  const use = { cells: cell === null ? [] : [...more, cell], left: actsFor(ability, formOf(hero, ability)), wait: cooldownOf(ability, formOf(hero, ability)) };
  const set = slept({ ...state, hero: { ...hero, uses: { ...hero.uses, [ability]: use } } });
  return ability === 'raisingDay' && formOf(hero, ability) === 'second' ? ownWork(set, cell!) : set;
}

/** `state` with the Work on `cell` the one the Lodge doesn't count. There is one at a time: the last comes down, unless the Lodge allows it. */
function ownWork(state: GameState, cell: string): GameState {
  const was = state.hero!.own;
  const next: GameState = { ...state, hero: { ...state.hero!, own: cell } };
  if (was === null || was === cell || next.groundworks[was] === undefined) return next;
  if (worksCounted(next.groundworks, cell) <= Math.floor(next.buildings.lodge.level / TUNING.works.each)) return next;
  return { ...next, groundworks: Object.fromEntries(Object.entries(next.groundworks).filter(([k]) => k !== was)) };
}

/** A Hero ability in a slot as it stands now: whether it is ready, the hive's seconds it still acts, the credited focus seconds of its cooldown left, and the cells it is on. */
export interface SlotReadout extends HeroSlot {
  readonly ready: boolean;
  readonly more: boolean;
  readonly acts: number;
  readonly wait: number;
  readonly cells: readonly string[];
}

/** The cells a Hero ability acts on now: those it was aimed at, and where its form takes them in, the held ones beside them, the shell's ones beside a Breach's, and every demon of a Lullaby's kind. */
export function coveredBy(state: Pick<GameState, 'map' | 'ladder' | 'hero'>, { ability, form, cells }: SlotReadout): string[] {
  const shell = shellOf(state);
  const on = (key: string, side: 'hive' | 'shell'): boolean => state.map.cells[key]?.side === side;
  if (cells.length === 0) return [];
  if (ability === 'lullaby') return [...lullabyOn(shell, state.hero)].filter((k) => on(k, 'shell'));
  if (form !== 'first' || !['sanctuary', 'raisingDay', 'breach'].includes(ability)) return [...cells];
  const side = ability === 'breach' ? 'shell' : 'hive';
  return [...new Set([...cells, ...cells.flatMap((k) => neighbours(shell, k))])].filter((k) => on(k, side));
}

/** The hive's Hero's slots as they stand now, none without one. */
export const slotReadouts = (state: Pick<GameState, 'hero'>): SlotReadout[] =>
  (state.hero?.slots ?? []).map(({ ability, form }) => {
    const use = state.hero!.uses[ability];
    const acts = isActing(use);
    return { ability, form, ready: isReady(use), more: wantsMore(state.hero!, ability), acts: acts ? use.left : 0, wait: use?.wait ?? 0, cells: acts ? use.cells : [] };
  });
