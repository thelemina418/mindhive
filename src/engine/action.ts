/**
 * Every action the player (or the host) can apply. Each carries `at`, the
 * wall-clock ms it happened: the host passes time up to it first.
 */
import type { Planet } from './planets';
import type { NewHabit } from './plan';
import type { BuildingKind, Kept, Length, Aim, QueenPower, Sheet, StrengthKind, VowId, Want } from './state';
import type { TalismanPoints } from './hive-state';
import type { Levels } from './buying';
import type { ShellId } from './shells';
import type { Concept } from './grimoire';

export type Action =
  /** Begins a focus session on a habit (null for none, or a new one, made first) for `minutes` (null for untimed). */
  | { readonly type: 'beginFocus'; readonly habit: string | null | NewHabit; readonly minutes: number | null; readonly at: number }
  /** Changes the plan as the Begin focus sheet changes it. */
  | { readonly type: 'setPlan'; readonly habit?: string | null | NewHabit | undefined; readonly length?: Length | undefined; readonly at: number }
  | { readonly type: 'endFocus'; readonly at: number }
  | { readonly type: 'pause'; readonly at: number }
  | { readonly type: 'resume'; readonly at: number }
  | { readonly type: 'createHabit'; readonly name: string; readonly planet: Planet; readonly at: number }
  | { readonly type: 'renameHabit'; readonly habit: string; readonly name: string; readonly at: number }
  | { readonly type: 'setIntention'; readonly habit: string; readonly minutes: number | null; readonly at: number }
  | { readonly type: 'archiveHabit'; readonly habit: string; readonly at: number }
  | { readonly type: 'restoreHabit'; readonly habit: string; readonly at: number }
  /** Re-attunes a habit to another planet on the Tree: it moves at the next swarm (ADR 0028); its own planet sets a waiting one aside. */
  | { readonly type: 'reattuneHabit'; readonly habit: string; readonly planet: Planet; readonly at: number }
  /** The tab hidden or shown: hidden focus time may be held. */
  | { readonly type: 'hide'; readonly at: number }
  | { readonly type: 'show'; readonly at: number }
  | { readonly type: 'answerHonesty'; readonly working: boolean; readonly at: number }
  | { readonly type: 'dismiss'; readonly at: number }
  | { readonly type: 'takeBreather'; readonly at: number }
  | { readonly type: 'skipBreather'; readonly at: number }
  | { readonly type: 'endBreather'; readonly at: number }
  | { readonly type: 'setOverrun'; readonly on: boolean; readonly at: number }
  | { readonly type: 'setMute'; readonly on: boolean; readonly at: number }
  /** The sheet the game is drawn on: light, dark, or the system's setting (ADR 0024). */
  | { readonly type: 'setSheet'; readonly sheet: Sheet; readonly at: number }
  /** The Opening's `Begin`: it never shows again. */
  | { readonly type: 'seeOpening'; readonly at: number }
  /** The carried plate's dismiss control: it never shows again. */
  | { readonly type: 'seeCarried'; readonly at: number }
  /** The plate of an attempt begun again: dismissed, it never shows again. */
  | { readonly type: 'seeBeganAgain'; readonly at: number }
  /** A Grimoire entry read: its unseen dot clears. */
  | { readonly type: 'readEntry'; readonly concept: Concept; readonly at: number }
  /** The caste mix: the soldiers' share of the workers and soldiers, in whole percent, kept every second. */
  | { readonly type: 'setCastes'; readonly soldiers: number; readonly at: number }
  /** The caste mix's tick box: no more soldiers than the front can use. */
  | { readonly type: 'setOnlyUsable'; readonly onlyUsable: boolean; readonly at: number }
  /** The caste mix: what the nurses or the builders want of the new bees, a number or all their room. */
  | { readonly type: 'setWant'; readonly caste: Kept; readonly want: Want; readonly at: number }
  /** The caste mix: which of the nurses and the builders is offered a new bee first. */
  | { readonly type: 'setFirst'; readonly caste: Kept; readonly at: number }
  /** Bees moved by hand to the nurses or the builders from the workers and soldiers, or (negative) back. */
  | { readonly type: 'moveBees'; readonly caste: Kept; readonly bees: number; readonly at: number }
  | { readonly type: 'setAim'; readonly aim: Aim; readonly at: number }
  /** The beeline (spec 04, The beeline): a chain of her cells, each beside the one before, the first beside the hive's ground, or null to clear it. */
  | { readonly type: 'setBeeline'; readonly beeline: readonly string[] | null; readonly at: number }
  /** A building of `kind` placed on `cell`, its propolis free: standing at once on held ground, else a site (spec 04, The tended hive). */
  | { readonly type: 'place'; readonly kind: BuildingKind; readonly cell: string; readonly at: number }
  /** A standing building or a site moved from its cell to another, at no cost (spec 04, Placement and sites). */
  | { readonly type: 'moveBuilding'; readonly from: string; readonly to: string; readonly at: number }
  /** The building or site on `cell` taken down: its propolis freed, its levels lost. */
  | { readonly type: 'takeDown'; readonly cell: string; readonly at: number }
  /** One entry for the building on `cell` added to the end of the build-up order: one level more (spec 04, The tended hive, Orders). */
  | { readonly type: 'orderLevel'; readonly cell: string; readonly at: number }
  /** The last entry for the building on `cell` taken out of the build-up order, at no cost. */
  | { readonly type: 'unorderLevel'; readonly cell: string; readonly at: number }
  /** The comb on the held deposit `cell` raised a level, its workers given up on the spot (spec 04, Combs and propolis). */
  | { readonly type: 'raiseComb'; readonly cell: string; readonly at: number }
  /** A talisman of `planet` costing `points` (1 when absent) placed on the held cell `cell`, from its planet's points in hand (spec 07, Talismans). */
  | { readonly type: 'placeTalisman'; readonly planet: Planet; readonly cell: string; readonly points?: TalismanPoints; readonly at: number }
  /** One of `planet`'s talismans (of `points`, any when absent) moved from `from` to the held cell `to`, at no cost. */
  | { readonly type: 'moveTalisman'; readonly planet: Planet; readonly from: string; readonly to: string; readonly points?: TalismanPoints; readonly at: number }
  /** One of `planet`'s talismans (of `points`, any when absent) on `cell` taken back to its planet's hand. */
  | { readonly type: 'liftTalisman'; readonly planet: Planet; readonly cell: string; readonly points?: TalismanPoints; readonly at: number }
  /** In the planet row, once Somnium is held: `planet`'s blessing picked for Somnium to strengthen in a breather (`picked` true), or set aside (spec 06, The spheres' virtues). */
  | { readonly type: 'pickBlessing'; readonly planet: Planet; readonly picked: boolean; readonly at: number }
  /** The champions' training tick box: whether the hive trains champions by itself in a session. */
  | { readonly type: 'setTraining'; readonly on: boolean; readonly at: number }
  /** Walls to keep (spec 04, The tended hive, Orders): on each of the hive's cells of the front, every wall a cell can hold (`'all'`, the tick box) or a number. */
  | { readonly type: 'setKeep'; readonly keep: Want; readonly at: number }
  /** One champion trained by hand from a soldier, its honey paid. */
  | { readonly type: 'train'; readonly at: number }
  /** Levels of one strength kind bought with honey (spec 05, Made exact #343): `levels` of them (one when left out), or `'all'` the honey covers, each level's price paid. */
  | { readonly type: 'buyLevel'; readonly kind: StrengthKind; readonly levels?: Levels; readonly at: number }
  /** One measure of propolis bought with honey: its price paid, the propolis raised by one (spec 05). */
  | { readonly type: 'buyPropolis'; readonly at: number }
  /** The swarm by hand (spec 06, Between shells): the attempt left, fallen or standing, for the scouted shell. */
  | { readonly type: 'swarm'; readonly at: number }
  /** On the Tree: the shell the next swarm goes to, any open, or null for none (spec 06, Scouting). */
  | { readonly type: 'scout'; readonly shell: ShellId | null; readonly at: number }
  /** On the Tree: the kit, the kinds the next attempt brings, in order (spec 06, The kit). */
  | { readonly type: 'setKit'; readonly kinds: readonly BuildingKind[]; readonly at: number }
  /** One level of a Queen power bought with royal jelly, in any tending (spec 06, Queen powers). */
  | { readonly type: 'buyPower'; readonly power: QueenPower; readonly at: number }
  /** On the Tree, once vows are shown: a vow taken for the next attempt, or set aside (spec 06, Vows). */
  | { readonly type: 'takeVow'; readonly vow: VowId; readonly level: number; readonly at: number }
  | { readonly type: 'setAsideVow'; readonly vow: VowId; readonly at: number };
