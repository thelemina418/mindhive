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

/** The shell's unrest: a surface stirred, three waves. */
export const UNREST_MARK = lineMark('M1.5 3.8C3.2 1.8 5.3 1.8 7 3.8S10.8 5.8 12.5 3.8M1.5 7.4C3.2 5.4 5.3 5.4 7 7.4S10.8 9.4 12.5 7.4M1.5 11C3.2 9 5.3 9 7 11S10.8 13 12.5 11');
/** The Heart, where the brood hatches: its ring and dot, as the map and the Inspector's plate draw it. */
export const HEART_MARK = lineMark('M12.2 7A5.2 5.2 0 1 1 1.8 7A5.2 5.2 0 1 1 12.2 7Z', true);
