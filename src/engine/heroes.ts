/**
 * The Hero as the player leads by it (spec 09, Heroes; ADR 0039): choosing
 * who leads a hive, and setting a Hero ability off, both in tending. What an
 * ability does while it acts is `hero-rules.ts`'s. Pure.
 */
import { workOn } from './groundworks';
import { cooldownOf, formOf, actsFor, isActing, isAimed, isReady } from './hero-rules';
import { struckAt } from './demon-rules';
import { neighbours } from './map';
import { shellOf } from './shells';
import { attemptBees, FORMS, HERO_ABILITIES, HERO_IDS, type GameState, type HeroAbilityId, type HeroId, type HeroSlot, type HiveHero } from './state';
import { TUNING } from './tuning';
import { vowBrood } from './vows';

const T = TUNING.heroes;

/** Whether Heroes are met: once a first shell's heart has been taken (Propylaia's gate opened). */
export const showsHeroes = (state: Pick<GameState, 'ladder' | 'hero'>): boolean => state.hero !== null || state.ladder.defeats.length > 0;

/** Whether the hive may still take a Hero, or another: before it has played a second, or while none leads it. */
export const picksHero = (state: Pick<GameState, 'ladder' | 'hero' | 'hive'>): boolean => showsHeroes(state) && (state.hero === null || state.hive.played === 0);

/** Whether `slots` fill the slots of `hero`: its own abilities, no two the same, as many as there are slots. */
export const slotsFit = (hero: HeroId, slots: readonly HeroSlot[]): boolean =>
  slots.length === T.slots && new Set(slots.map((s) => s.ability)).size === slots.length && slots.every((s) => (HERO_ABILITIES[hero] as readonly string[]).includes(s.ability) && FORMS.includes(s.form));

/** Whether `lead` would act: the hive may take a Hero, and `slots` fill `hero`'s, not as they are now. */
export const mayLead = (state: GameState, hero: HeroId, slots: readonly HeroSlot[]): boolean =>
  picksHero(state) && HERO_IDS.includes(hero) && slotsFit(hero, slots) && !(state.hero?.id === hero && slots.every((s, i) => s.ability === state.hero!.slots[i]?.ability && s.form === state.hero!.slots[i]?.form));

/** The bees a hive begins with past its own where `hero` leads it: the Matriarch's. */
const moreBees = (state: Pick<GameState, 'ladder' | 'vows'>, hero: HeroId | undefined): number => (hero === 'matriarch' ? attemptBees(state.ladder.shell) * vowBrood(state.vows) * (T.matriarch - 1) : 0);

/** `state` led by `hero` with `slots`, nothing set off yet. A Matriarch’s bees come with the choice, and go when another is chosen instead. */
export function lead(state: GameState, hero: HeroId, slots: readonly HeroSlot[]): GameState {
  const brood = state.hive.brood + moreBees(state, hero) - moreBees(state, state.hero?.id);
  return { ...state, hero: { id: hero, slots: slots.map(({ ability, form }) => ({ ability, form })), uses: {}, own: null }, hive: { ...state.hive, brood } };
}

/** `state`, an attempt just begun, led on by `hero`, who led the last: every ability ready. */
export const ledOn = (state: GameState, hero: HiveHero | null): GameState => (hero === null ? state : lead(state, hero.id, hero.slots));

/** How many cells `ability` of `hero` is aimed at in all. */
const aims = (hero: HiveHero, ability: HeroAbilityId): number => (!isAimed(ability) ? 0 : ability === 'keystone' && formOf(hero, 'keystone') === 'first' ? 2 : 1);

/** Whether `ability`, set off, still waits for another cell: a Keystone on two Works with one chosen, before the hive has played on. */
const wantsMore = (hero: HiveHero, ability: HeroAbilityId): boolean => {
  const use = hero.uses[ability];
  return isActing(use) && use.cells.length < aims(hero, ability) && use.left === actsFor(ability, formOf(hero, ability));
};

/** Whether `ability` may be aimed at `cell`: Quarry at the shell's; Sanctuary at a held one its husks may strike; Raising day at any held; Keystone at one whose Work stands. */
export function aimsAt(state: GameState, ability: HeroAbilityId, cell: string): boolean {
  const side = state.map.cells[cell]?.side;
  if (ability === 'quarry') return side === 'shell';
  if (side !== 'hive') return false;
  if (ability === 'sanctuary') return struckAt(shellOf(state), cell);
  return ability === 'raisingDay' || (ability === 'keystone' && workOn(state, cell)?.stands === true);
}

/** Whether `ability` does anything on the shell attempted: what meets its husks, only where it sends them. */
const servesHere = (state: GameState, hero: HiveHero, ability: HeroAbilityId): boolean =>
  shellOf(state).surges !== null || !(ability === 'sanctuary' || ability === 'stillness' || (ability === 'callToArms' && formOf(hero, ability) === 'second'));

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
  const use = { cells: cell === null ? [] : [...more, cell], left: actsFor(ability, formOf(hero, ability)), wait: cooldownOf(ability) };
  const set: GameState = { ...state, hero: { ...hero, uses: { ...hero.uses, [ability]: use } } };
  return ability === 'raisingDay' && formOf(hero, ability) === 'second' ? ownWork(set, cell!) : set;
}

/** `state` with the Work on `cell` the one the Lodge doesn't count. There is one at a time: the last comes down, unless the Lodge allows it. */
function ownWork(state: GameState, cell: string): GameState {
  const was = state.hero!.own;
  const next: GameState = { ...state, hero: { ...state.hero!, own: cell } };
  if (was === null || was === cell || next.groundworks[was] === undefined) return next;
  const counted = Object.keys(next.groundworks).filter((k) => k !== cell).length;
  if (counted <= Math.floor(next.buildings.lodge.level / TUNING.works.each)) return next;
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

/** The cells a Hero ability acts on now: those it was aimed at, and the held ones beside them where its form takes them in. */
export function coveredBy(state: Pick<GameState, 'map' | 'ladder'>, { ability, form, cells }: SlotReadout): string[] {
  const wide = form === 'first' && (ability === 'sanctuary' || ability === 'raisingDay');
  const beside = wide ? cells.flatMap((k) => neighbours(shellOf(state), k)).filter((k) => state.map.cells[k]?.side === 'hive') : [];
  return [...new Set([...cells, ...beside])];
}

/** The hive's Hero's slots as they stand now, none without one. */
export const slotReadouts = (state: Pick<GameState, 'hero'>): SlotReadout[] =>
  (state.hero?.slots ?? []).map(({ ability, form }) => {
    const use = state.hero!.uses[ability];
    const acts = isActing(use);
    return { ability, form, ready: isReady(use), more: wantsMore(state.hero!, ability), acts: acts ? use.left : 0, wait: use?.wait ?? 0, cells: acts ? use.cells : [] };
  });
