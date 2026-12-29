/**
 * A caste's map mark, small (DESIGN.md, the map): what a row of the tending
 * panel carries before its name.
 */

/** What a caste's mark is drawn as: the map's shapes (DESIGN.md, the map). */
export type Mark = 'worker' | 'builder' | 'soldier' | 'nurse' | 'chandler' | 'melissa' | 'scout';

const MARKS: Readonly<Record<Mark, preact.JSX.Element>> = {
  worker: <circle r="4.6" />,
  builder: <path d="M0-5.8L5.8 0 0 5.8-5.8 0Z" />,
  soldier: <path d="M-4.6-5.1L6 0-4.6 5.1Z" />,
  nurse: <rect x="-4.4" y="-4.4" width="8.8" height="8.8" />,
  chandler: <rect x="-2.6" y="-5.8" width="5.2" height="11.6" rx="2.6" />,
  melissa: <path d="M-2.9-5.7A6 6 0 1 1-2.9 5.7A6.5 6.5 0 0 0-2.9-5.7Z" />,
  scout: <path d="M-5.6-4.6L0-1.3 5.6-4.6V4.6L0 1.3-5.6 4.6Z" />,
};

/** A caste's map mark, small, in its planet's hue with an ink outline (mark-rows.css; #497): a worker a dot, a builder a diamond, a soldier a dart, a nurse a square, a chandler a taper, a melissa a crescent, a scout two wings. Drawn, never read out: the row's name says it. */
export function CasteMark({ mark }: { mark: Mark }) {
  return (
    <svg class="caste-mark" data-caste={mark} viewBox="-7 -7 14 14" aria-hidden="true">
      {MARKS[mark]}
    </svg>
  );
}
