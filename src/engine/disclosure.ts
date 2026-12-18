/**
 * What the tended hive discloses as the thing it acts on first exists
 * (philosophy, Disclosure; spec 04, The tended hive, Not settled by the
 * prototype; #346), and Hekate's lines, one a thing, read from one table
 * (ADR 0020; spec 06, Propylaia and Hekate). The first screen's nine are the
 * seven always there, the buildings section (a point to place) and strength
 * (the honey covers a level); later the nurses' rows when a nursery stands,
 * the champions' line when the hive has room for one, the build-up order when
 * a building stands, and the wax section, with her alarm, wax processing and
 * the chandlery, on a shell whose heart sends husks: never on Propylaia.
 * Which have been met, and which lines heard, are the page's to keep. Pure.
 */
import { showsBuildings } from './buildings';
import { showsStrength } from './buying';
import { showsNurses } from './caste-mix';
import { showsChampions } from './champions';
import type { GameState } from './state';
import { showsWalls } from './walls';

/** A thing disclosed once it first exists: a section of the tending panel, or a control in one. */
export type Disclosed = 'wax' | 'buildings' | 'strength' | 'nurses' | 'champions' | 'buildUp';

/** Each thing, in the tending panel's order, with whether it exists in `state` now. */
const EXISTS: Readonly<Record<Disclosed, (state: GameState) => boolean>> = {
  wax: showsWalls,
  buildings: showsBuildings,
  strength: showsStrength,
  nurses: showsNurses,
  champions: showsChampions,
  buildUp: (state) => Object.keys(state.buildings).length > 0,
};

/** The things in the tending panel's order. */
export const DISCLOSED = Object.keys(EXISTS) as readonly Disclosed[];

/** The things that exist in `state` now, in the panel's order. */
export const disclosedNow = (state: GameState): Disclosed[] => DISCLOSED.filter((d) => EXISTS[d](state));

/** What a line of Hekate's names: the threshold, met on the first screen, or a thing disclosed. */
export type HekateTopic = 'threshold' | Disclosed;

/** The topics in the order their lines are shown. */
export const HEKATE_TOPICS: readonly HekateTopic[] = ['threshold', ...DISCLOSED];

/**
 * Hekate's lines, one or two sentences a topic: the author's, the next ticket
 * of #338. Empty until then, so none is shown.
 */
/** Hekate's lines by topic: a topic left out has none. */
export type HekateTable = Readonly<Partial<Record<HekateTopic, string>>>;

export const HEKATE_LINES: HekateTable = {};

/** One of Hekate's lines as shown. */
export interface HekateLine {
  readonly topic: HekateTopic;
  readonly text: string;
}

/** The lines to show: each topic met and not yet heard that has a line, in `HEKATE_TOPICS`' order. */
export const hekateLines = (met: ReadonlySet<HekateTopic>, heard: ReadonlySet<HekateTopic>, lines: HekateTable = HEKATE_LINES): HekateLine[] =>
  HEKATE_TOPICS.flatMap((topic) => {
    const text = lines[topic];
    return met.has(topic) && !heard.has(topic) && text !== undefined ? [{ topic, text }] : [];
  });
