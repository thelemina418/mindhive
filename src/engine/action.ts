/**
 * Every action the player (or the host) can apply. Each carries `at`, the
 * wall-clock ms it happened: the host passes time up to it first.
 */
import type { Numbers } from './num';
import type { Planet } from './planets';
import type { Power } from './ladder-state';
import type { NewHabit } from './plan';
import type { AbilityId, Growth, HeroAbilityId, HeroId, HeroSlot, Aim, BuildingKind, Length, Limit, Priority, Sheet, SwapsAt, TrainedCaste, Want, WorkKind } from './state';
import type { ShellId } from './shells';
import type { Concept } from './grimoire';
import type { Profile } from './profile';

export type Action =
  /** Begins a focus session given to a planet, labelled with a habit under it (null for none, or a new one, made first) for `minutes` (null for untimed). */
  | { readonly type: 'beginFocus'; readonly planet: Planet; readonly habit: string | null | NewHabit; readonly minutes: number | null; readonly at: number }
  /** Changes the plan as the session planner changes it. */
  | { readonly type: 'setPlan'; readonly planet?: Planet | undefined; readonly habit?: string | null | NewHabit | undefined; readonly length?: Length | undefined; readonly at: number }
  | { readonly type: 'endFocus'; readonly at: number }
  | { readonly type: 'pause'; readonly at: number }
  | { readonly type: 'resume'; readonly at: number }
  | { readonly type: 'createHabit'; readonly name: string; readonly planet: Planet; readonly at: number }
  | { readonly type: 'renameHabit'; readonly habit: string; readonly name: string; readonly at: number }
  | { readonly type: 'setIntention'; readonly planet: Planet; readonly minutes: number | null; readonly at: number }
  | { readonly type: 'archiveHabit'; readonly habit: string; readonly at: number }
  | { readonly type: 'restoreHabit'; readonly habit: string; readonly at: number }
  /** Moves a habit to another planet, at once; no past session moves with it (ADR 0037). */
  | { readonly type: 'moveHabit'; readonly habit: string; readonly planet: Planet; readonly at: number }
  /** Sets a planet's own line, or clears it with an empty one. */
  | { readonly type: 'setOwnLine'; readonly planet: Planet; readonly line: string; readonly at: number }
  /** Labels the history's entry at `entry` with a habit under its planet, or clears its label with null. */
  | { readonly type: 'setLabel'; readonly entry: number; readonly habit: string | null; readonly at: number }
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
  /** The hive screen's single keys (#524), on or off. */
  | { readonly type: 'setKeys'; readonly on: boolean; readonly at: number }
  /** The sheet the game is drawn on: light, dark, or the system's setting (ADR 0024). */
  | { readonly type: 'setSheet'; readonly sheet: Sheet; readonly at: number }
  /** How amounts from a million up are written (#613). */
  | { readonly type: 'setNumbers'; readonly numbers: Numbers; readonly at: number }
  /** The player's name or a look on their card changed (#690). */
  | { readonly type: 'setProfile'; readonly change: Partial<Profile>; readonly at: number }
  /** The Opening's `Begin`: it never shows again. */
  | { readonly type: 'seeOpening'; readonly at: number }
  /** What the story tells now has been read, or skipped: it is not told again by itself, and a Hero it told of has joined. */
  | { readonly type: 'hearStory'; readonly at: number }
  /** The carried plate's dismiss control: it never shows again. */
  | { readonly type: 'seeCarried'; readonly at: number }
  /** The plate of an attempt begun again: dismissed, it never shows again. */
  | { readonly type: 'seeBeganAgain'; readonly at: number }
  /** A Grimoire entry read: its unseen dot clears. */
  | { readonly type: 'readEntry'; readonly concept: Concept; readonly at: number }
  /** What is wanted of a trained caste (spec 09, Bees): a number, or all its building has room for. Any past it are workers again at once. */
  | { readonly type: 'setWant'; readonly caste: TrainedCaste; readonly want: Want; readonly at: number }
  /** The training queue (spec 09, Bees): the next bees to train, one entry a bee, first first. */
  | { readonly type: 'setQueue'; readonly queue: readonly TrainedCaste[]; readonly at: number }
  /** The builders' priority (spec 09, Cells): which of the hive's cells they raise first. */
  | { readonly type: 'setPriority'; readonly priority: Priority; readonly at: number }
  /** A Work ordered on the held cell `cell` (spec 09, Works), in place of any there. */
  | { readonly type: 'orderWork'; readonly cell: string; readonly kind: WorkKind; readonly at: number }
  /** The Work on `cell` taken down, standing or under way. */
  | { readonly type: 'takeWorkDown'; readonly cell: string; readonly at: number }
  /** The Hero that leads the hive, with the Hero abilities in its slots, each in its form (spec 09, Heroes). */
  | { readonly type: 'lead'; readonly hero: HeroId; readonly slots: readonly HeroSlot[]; readonly at: number }
  /** One thing grown on a Hero's tree with royal jelly, in any tending. */
  | { readonly type: 'growHero'; readonly hero: HeroId; readonly grows: Growth; readonly at: number }
  /** The Hero that leads the next hive, and its slots. */
  | { readonly type: 'planHero'; readonly hero: HeroId; readonly slots: readonly HeroSlot[]; readonly at: number }
  /** A Hero ability set off, on `cell` where it is aimed at one: it acts from the next second the hive plays. */
  | { readonly type: 'setOff'; readonly ability: HeroAbilityId; readonly cell: string | null; readonly at: number }
  | { readonly type: 'setLimit'; readonly limit: Limit; readonly at: number }
  | { readonly type: 'setAim'; readonly aim: Aim; readonly at: number }
  /** The beeline (spec 04, The beeline): a chain of the shell's cells, each beside the one before, the first beside the hive's ground, or null to clear it. */
  | { readonly type: 'setBeeline'; readonly beeline: readonly string[] | null; readonly at: number }
  /** A building raised a level for honey, at once (spec 09, Buildings). */
  | { readonly type: 'raise'; readonly building: BuildingKind; readonly at: number }
  /** The comb on the held deposit `cell` raised a level, its workers given up on the spot (spec 04, Combs). */
  | { readonly type: 'raiseComb'; readonly cell: string; readonly at: number }
  /** One of a building's pair taken for pollen, for this hive (spec 09, Pollen and abilities; #486). */
  | { readonly type: 'takeAbility'; readonly ability: AbilityId; readonly at: number }
  /** The swarm by hand (spec 06, Between shells): the attempt left, fallen or standing, for the marked shell. */
  | { readonly type: 'swarm'; readonly at: number }
  /** On the Tree: the shell the next swarm goes to, any open, or null for none (spec 06, Marking). */
  | { readonly type: 'mark'; readonly shell: ShellId; readonly at: number }
  /** The slot for a second hive bought with royal jelly, once (spec 09, The second hive; #602). */
  | { readonly type: 'buySlot'; readonly at: number }
  /** A second hive begun as the next one is planned, the first at rest as it stands. */
  | { readonly type: 'beginSecond'; readonly at: number }
  /** The two hives changed about: the one at rest plays. */
  | { readonly type: 'swap'; readonly at: number }
  /** When the hive at rest takes over in a session: at the heart's fall, or the last cell. */
  | { readonly type: 'setSwapsAt'; readonly swapsAt: SwapsAt; readonly at: number }
  /** One level of a Queen power bought with royal jelly, in any tending (spec 09, What lasts). */
  | { readonly type: 'buyPower'; readonly power: Power; readonly at: number }
  /** On the Tree, once the vow is shown: taken for the next attempt, or set aside (#623). */
  | { readonly type: 'takeVow'; readonly at: number }
  | { readonly type: 'setAsideVow'; readonly at: number };
