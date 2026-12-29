/**
 * The panel's small line marks (ADR 0025, The panel is rows of marks and
 * bars): what a row that is no caste's carries in its mark's place, drawn in
 * ink line in a 14-unit box as the map's building marks are. Drawn, never
 * read out: the row's name says it.
 */

/** A small line mark in a 14-unit box, in ink. */
const lineMark = (d: string, dot = false) => (
  <svg class="line-mark" viewBox="0 0 14 14" aria-hidden="true">
    <path d={d} />
    {dot && <circle class="dot" cx="7" cy="7" r="1.7" />}
  </svg>
);

/** The Heart, where the brood hatches: its ring and dot, as the map and the Inspector's plate draw it. */
export const HEART_MARK = lineMark('M12.2 7A5.2 5.2 0 1 1 1.8 7A5.2 5.2 0 1 1 12.2 7Z', true);
