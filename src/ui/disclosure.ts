/**
 * What the page has disclosed while it is open (philosophy, Disclosure;
 * #346): each thing of the tended hive (`disclosedNow`), kept once it first
 * exists, so a section or control appears once and never moves after, even
 * when its thing goes (a nursery taken down keeps the nurses' rows); and
 * Hekate's lines (ADR 0020). A line shows when its thing is met: first seen
 * while the page is open, or on the first screen of a game whose Opening the
 * page showed (the threshold among them). It shows through focus and tending
 * until the next focus session begins, and is heard then: shown once. UI
 * state, never saved: a page opened on a save shows no line for what was
 * already there.
 */
import { disclosedNow, HEKATE_LINES, hekateLines, showsOpening, type Disclosed, type GameState, type HekateLine, type HekateTopic, type Mode } from '../engine/engine';

export interface PageDisclosure {
  /** The things disclosed while the page is open. */
  readonly disclosed: Set<Disclosed>;
  /** The topics there when the page first drew the screen: no line for them. Null until then. */
  baseline: ReadonlySet<HekateTopic> | null;
  /** Whether the page opened on the Opening: a new game, whose first screen is all met. */
  readonly fresh: boolean;
  /** The topics met while the page is open. */
  readonly met: Set<HekateTopic>;
  /** The topics whose line has been shown and heard. */
  readonly heard: Set<HekateTopic>;
  /** The mode at the last draw. */
  mode: Mode | null;
  /** The lines shown at the last draw. */
  shown: readonly HekateLine[];
}

/** A page's disclosure, opened on `state`. */
export const pageDisclosure = (state: GameState): PageDisclosure => ({ disclosed: new Set(), baseline: null, fresh: showsOpening(state), met: new Set(), heard: new Set(), mode: null, shown: [] });

/** Takes in `state` as the screen draws it, and returns Hekate's lines to show (`lines` the table, `HEKATE_LINES` unless a test names its own). */
export function disclose(page: PageDisclosure, state: GameState, lines: Readonly<Partial<Record<HekateTopic, string>>> = HEKATE_LINES): readonly HekateLine[] {
  const now = disclosedNow(state);
  for (const d of now) page.disclosed.add(d);
  const present = new Set<HekateTopic>(['threshold', ...now]);
  page.baseline ??= page.fresh ? new Set() : present;
  for (const topic of present) if (!page.baseline.has(topic)) page.met.add(topic);
  // A focus session begins: the lines shown before it are heard.
  if (state.session.mode === 'focus' && page.mode !== null && page.mode !== 'focus') for (const line of page.shown) page.heard.add(line.topic);
  page.mode = state.session.mode;
  page.shown = hekateLines(page.met, page.heard, lines);
  return page.shown;
}
