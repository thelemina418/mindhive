/**
 * A caste's map mark, small (DESIGN.md, the map): what a row of the tending
 * panel and a segment of the mix bar carry before their name or count.
 */

/** What a caste's mark is drawn as: the map's shapes (DESIGN.md, the map), and the champion's star. */
export type Mark = 'worker' | 'builder' | 'soldier' | 'nurse' | 'champion';

/** A star's outline on ten points about the centre. */
const STAR = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 2.9 : 6.4;
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  return `${i ? 'L' : 'M'}${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
}).join('');

const MARKS: Readonly<Record<Mark, preact.JSX.Element>> = {
  worker: <circle r="4.6" />,
  builder: <path d="M0-5.8L5.8 0 0 5.8-5.8 0Z" />,
  soldier: <path d="M-4.6-5.1L6 0-4.6 5.1Z" />,
  nurse: <rect x="-4.4" y="-4.4" width="8.8" height="8.8" />,
  champion: <path d={`${STAR}Z`} />,
};

/** A caste's map mark, small, in its caste's own hue with an ink outline (panels.css; #412): a worker a dot, a builder a diamond, a soldier a dart, a nurse a square. Drawn, never read out: the row's name says it. */
export function CasteMark({ mark }: { mark: Mark }) {
  return (
    <svg class="caste-mark" data-caste={mark} viewBox="-7 -7 14 14" aria-hidden="true">
      {MARKS[mark]}
    </svg>
  );
}
