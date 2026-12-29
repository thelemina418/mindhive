/**
 * What the tended hive discloses as the thing it acts on first exists
 * (philosophy, Disclosure; #346), and Hekate's lines, one a thing, read from
 * one table (ADR 0020; spec 06, Propylaia and Hekate). The buildings and
 * their castes are there from the first screen (spec 09, The panel); the shell's
 * unrest, with the Chandlery's row, shows on a shell whose heart sends surges:
 * never on Propylaia.
 * Which have been met, and which lines heard, are the page's to keep. Pure.
 */
import type { GameState } from './state';
import { showsWalls } from './walls';

/** A thing disclosed once it first exists: a section of the tending panel, or a control in one. */
export type Disclosed = 'wax';

/** Each thing, in the tending panel's order, with whether it exists in `state` now. */
const EXISTS: Readonly<Record<Disclosed, (state: GameState) => boolean>> = {
  wax: showsWalls,
};

/** The things in the tending panel's order. */
export const DISCLOSED = Object.keys(EXISTS) as readonly Disclosed[];

/** The things that exist in `state` now, in the panel's order. */
export const disclosedNow = (state: GameState): Disclosed[] => DISCLOSED.filter((d) => EXISTS[d](state));

/** What a line of Hekate's names: the threshold, met on the first screen, or a thing disclosed. */
export type HekateTopic = 'threshold' | Disclosed;

/** The topics in the order their lines are shown. */
export const HEKATE_TOPICS: readonly HekateTopic[] = ['threshold', ...DISCLOSED];

/** Hekate's lines by topic: a topic left out has none. */
export type HekateTable = Readonly<Partial<Record<HekateTopic, string>>>;

/** Hekate's lines, one or two sentences a topic: the author's. Empty until they are written, so none is shown. */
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
