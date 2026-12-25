/**
 * Every action the player (or the host) can apply. Each carries `at`, the
 * wall-clock ms it happened: the host passes time up to it first.
 */
import type { Planet } from './planets';
import type { NewHabit } from './plan';
import type { Aim, BuildingKind, Length, Priority, QueenPower, Sheet, TrainedCaste, VowId, Want } from './state';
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
  /** What is wanted of a trained caste (spec 09, Bees): a number, or all its building has room for. Any past it are workers again at once. */
  | { readonly type: 'setWant'; readonly caste: TrainedCaste; readonly want: Want; readonly at: number }
  /** The training queue (spec 09, Bees): the castes filled before the rest, first first. */
  | { readonly type: 'setQueue'; readonly queue: readonly TrainedCaste[]; readonly at: number }
  /** The builders' priority (spec 09, Cells): which of the hive's cells they raise first. */
  | { readonly type: 'setPriority'; readonly priority: Priority; readonly at: number }
  | { readonly type: 'setAim'; readonly aim: Aim; readonly at: number }
  /** The beeline (spec 04, The beeline): a chain of her cells, each beside the one before, the first beside the hive's ground, or null to clear it. */
  | { readonly type: 'setBeeline'; readonly beeline: readonly string[] | null; readonly at: number }
  /** A building raised a level for honey, at once (spec 09, Buildings): its first stands it on the free held cell nearest the Heart. */
  | { readonly type: 'raise'; readonly building: BuildingKind; readonly at: number }
  /** A building moved to another free held cell, at no cost. */
  | { readonly type: 'moveBuilding'; readonly building: BuildingKind; readonly to: string; readonly at: number }
  /** The comb on the held deposit `cell` raised a level, its workers given up on the spot (spec 04, Combs). */
  | { readonly type: 'raiseComb'; readonly cell: string; readonly at: number }
  /** Walls to keep (spec 04, Orders): on each of the hive's cells of the front, every wall a cell can hold (`'all'`, the tick box) or a number. */
  | { readonly type: 'setKeep'; readonly keep: Want; readonly at: number }
  /** The swarm by hand (spec 06, Between shells): the attempt left, fallen or standing, for the scouted shell. */
  | { readonly type: 'swarm'; readonly at: number }
  /** On the Tree: the shell the next swarm goes to, any open, or null for none (spec 06, Scouting). */
  | { readonly type: 'scout'; readonly shell: ShellId | null; readonly at: number }
  /** One level of a Queen power bought with royal jelly, in any tending (spec 06, Queen powers). */
  | { readonly type: 'buyPower'; readonly power: QueenPower; readonly at: number }
  /** On the Tree, once vows are shown: a vow taken for the next attempt, or set aside (spec 06, Vows). */
  | { readonly type: 'takeVow'; readonly vow: VowId; readonly level: number; readonly at: number }
  | { readonly type: 'setAsideVow'; readonly vow: VowId; readonly at: number };
