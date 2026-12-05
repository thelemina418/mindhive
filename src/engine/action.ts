/** The player's actions, as one type: every change the host hands the engine. */
import type { Hex, Planet, SigilKind, Variety } from './hive';
import type { Concept } from './grimoire';
import type { AutoSwarm, Decan, LevelledQi, Length, QueenItem, Sign, Tithe, VowId } from './state';
import type { NewHabit } from './plan';

/**
 * Every discrete change to the game. Each carries `at`, the wall-clock ms at
 * which the host observed it, so later accounting (trust, save) can work from
 * timestamps without the engine ever reading a clock.
 */
export type Action =
  /**
   * A new `habit` `{ name, planet }` is made and begun on in one action.
   * `minutes` null begins an untimed session. `hour` absent begins on the
   * plan's Hour (`settlePlan`); null begins with none, so only ☉ levels: the
   * pace's plain player, whose no-habit session levelled ☉ alone (ADR 0012).
   */
  | { readonly type: 'beginFocus'; readonly habit: string | null | NewHabit; readonly minutes: number | null; readonly hour?: Planet | null | undefined; readonly at: number }
  /**
   * Changes the plan as the Begin focus sheet's Plan draft changes
   * (`setPlan`); tending only. A field absent or undefined is left as it was;
   * a habit still being made leaves the plan's habit and Hour.
   */
  | { readonly type: 'setPlan'; readonly habit?: string | null | NewHabit | undefined; readonly hour?: Planet | undefined; readonly length?: Length | undefined; readonly at: number }
  | { readonly type: 'endFocus'; readonly at: number }
  | { readonly type: 'pause'; readonly at: number }
  | { readonly type: 'resume'; readonly at: number }
  | { readonly type: 'createHabit'; readonly name: string; readonly planet: Planet; readonly at: number }
  | { readonly type: 'renameHabit'; readonly habit: string; readonly name: string; readonly at: number }
  | { readonly type: 'reattune'; readonly habit: string; readonly planet: Planet; readonly at: number }
  | { readonly type: 'setIntention'; readonly habit: string; readonly minutes: number | null; readonly at: number }
  | { readonly type: 'archiveHabit'; readonly habit: string; readonly at: number }
  | { readonly type: 'restoreHabit'; readonly habit: string; readonly at: number }
  | { readonly type: 'hide'; readonly at: number }
  | { readonly type: 'show'; readonly at: number }
  | { readonly type: 'answerHonesty'; readonly working: boolean; readonly at: number }
  | { readonly type: 'dismiss'; readonly at: number }
  | { readonly type: 'takeBreather'; readonly at: number }
  | { readonly type: 'skipBreather'; readonly at: number }
  | { readonly type: 'markSeen'; readonly concept: Concept; readonly at: number }
  | { readonly type: 'endBreather'; readonly at: number }
  | { readonly type: 'place'; readonly variety: Variety; readonly cell: Hex; readonly at: number }
  | { readonly type: 'placeSigil'; readonly sigil: SigilKind; readonly cell: Hex; readonly at: number }
  | { readonly type: 'move'; readonly from: Hex; readonly to: Hex; readonly at: number }
  | { readonly type: 'swap'; readonly a: Hex; readonly b: Hex; readonly at: number }
  | { readonly type: 'remove'; readonly cell: Hex; readonly at: number }
  | { readonly type: 'target'; readonly cell: Hex; readonly at: number }
  /** One element level, or with `max` as many as honey covers (spec 19). */
  | { readonly type: 'buyElement'; readonly element: LevelledQi; readonly max: boolean; readonly at: number }
  | { readonly type: 'buySign'; readonly sign: Sign; readonly max: boolean; readonly at: number }
  | { readonly type: 'buyDecan'; readonly decan: Decan; readonly max: boolean; readonly at: number }
  | { readonly type: 'buyQueen'; readonly item: QueenItem; readonly max: boolean; readonly at: number }
  /** Revealed decan levels bought cheapest first, DECANS order on a tie, until none is affordable (the pace players' decan buying). */
  | { readonly type: 'buyCheapestDecans'; readonly at: number }
  | { readonly type: 'swarm'; readonly at: number }
  /** Ends the bivouac: the next hive founded from its seed, furnished from the Queen row. */
  | { readonly type: 'found'; readonly at: number }
  /** Takes `vow` (`taken` true) or sets it aside, in the bivouac only (spec 17). */
  | { readonly type: 'setVow'; readonly vow: VowId; readonly taken: boolean; readonly at: number }
  | { readonly type: 'setAutoBuy'; readonly on: boolean; readonly at: number }
  | { readonly type: 'setAutoSwarm'; readonly setting: AutoSwarm; readonly at: number }
  | { readonly type: 'setOverrun'; readonly on: boolean; readonly at: number }
  | { readonly type: 'setMute'; readonly on: boolean; readonly at: number }
  | { readonly type: 'setTithe'; readonly tithe: Tithe; readonly at: number }
  | { readonly type: 'seeFinale'; readonly at: number }
  | { readonly type: 'seeOpening'; readonly at: number };
