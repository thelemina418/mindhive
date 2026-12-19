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

/** A wall: two courses of blocks. */
export const WALL = lineMark('M1.5 3.5H12.5V10.5H1.5ZM1.5 7H12.5M7 3.5V7M4.2 7V10.5M9.8 7V10.5');
/** Her alarm: a bell. */
export const BELL = lineMark('M3 10.5C4 9.5 3.8 7.5 4.2 5.6A2.9 2.9 0 0 1 9.8 5.6C10.2 7.5 10 9.5 11 10.5ZM6 12.4H8M7 1.5V2.7');
/** The training that goes on by itself: a turning line. */
export const TURNS = lineMark('M11.5 7A4.5 4.5 0 1 1 9.6 3.3M9.9 1.2V3.6H7.5');
/** The Heart, where the brood hatches: its ring and dot, as the map and the Inspector's plate draw it. */
export const HEART_MARK = lineMark('M12.2 7A5.2 5.2 0 1 1 1.8 7A5.2 5.2 0 1 1 12.2 7Z', true);
