import type { Action } from './state';

/**
 * Whether each action is allowed in the bivouac (spec 13, ADR 0010). The rule:
 * the bivouac allows the Queen row, founding the hive, and what touches neither
 * the hive waiting to be founded nor a session (habits, settings, the tab, the
 * Grimoire and the plates). Everything else is refused, so no session or
 * breather begins and that hive is neither laid out nor bought for.
 *
 * `setPlan` is refused too: the Plan is what Begin focus starts, written only
 * from the Begin focus sheet, and no session begins until the hive is founded,
 * so the Plan stays as the player left it in tending.
 *
 * A `Record` over every action type, so a new action does not compile until it
 * is given a place here.
 */
export const IN_THE_BIVOUAC: Readonly<Record<Action['type'], boolean>> = {
  found: true,
  buyQueen: true,
  markSeen: true,
  createHabit: true,
  renameHabit: true,
  reattune: true,
  setIntention: true,
  archiveHabit: true,
  restoreHabit: true,
  hide: true,
  show: true,
  dismiss: true,
  setAutoBuy: true,
  setAutoSwarm: true,
  setOverrun: true,
  setMute: true,
  setTithe: true,
  seeFinale: true,
  seeOpening: true,
  setPlan: false,
  beginFocus: false,
  endFocus: false,
  pause: false,
  resume: false,
  answerHonesty: false,
  takeBreather: false,
  skipBreather: false,
  endBreather: false,
  place: false,
  placeSigil: false,
  move: false,
  swap: false,
  remove: false,
  target: false,
  buySign: false,
  buyDecan: false,
  buyCheapestDecans: false,
  swarm: false,
};
