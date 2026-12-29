/**
 * The mix bar (ADR 0025, The panel is rows of marks and bars; #383): every
 * bee by caste in one segmented bar, each caste a segment as wide as its
 * share, in the order of the Bees group's rows. A segment carries its
 * planet's symbol, the mark of the building that trains it, and its count
 * where they fit (mark-rows.css takes the count, then the symbol, out of a
 * narrow one), and its own fill, the same as that caste's bar in its row, so a
 * caste is told by place, fill, symbol and number, never by hue alone. A
 * caste with no bee has no segment. Its accessible name reads the whole mix.
 */
import { bees, type BuildingKind, type Caste, type GameState } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { KindMark } from './buildArt';

/** The castes in the mix bar's order, each with the name it is read by and the building whose mark it wears, its planet's symbol. A new lever's caste is a row here. */
export const MIX: readonly { caste: Caste; kind: BuildingKind }[] = [
  { caste: 'soldiers', kind: 'armoury' },
  { caste: 'workers', kind: 'heart' },
  { caste: 'nurses', kind: 'nursery' },
  { caste: 'builders', kind: 'lodge' },
  { caste: 'chandlers', kind: 'chandlery' },
  { caste: 'melissae', kind: 'shrine' },
  { caste: 'scouts', kind: 'dance floor' },
];

export function MixBar({ state }: { state: GameState }) {
  const b = bees(state);
  const present = MIX.filter(({ caste }) => b[caste] > 0);
  return (
    <div class="mix" role="img" aria-label={`Bees · ${b.total} · ${present.map(({ caste }) => `${caste} ${b[caste]}`).join(', ') || 'none'}`}>
      {present.map(({ caste, kind }) => {
        const count = fmt(D(b[caste]));
        return (
          <span key={caste} class="mix-seg" data-caste={caste} style={{ flexGrow: b[caste] }}>
            {/* More figures ask a wider segment before they are shown. */}
            <span class="mix-count" data-figures={[2, 3, 5].find((n) => count.length <= n)}>
              <KindMark kind={kind} />
              <b>{count}</b>
            </span>
          </span>
        );
      })}
    </div>
  );
}

/**
 * The mix of castes on the top strip, under the bee count, at all times (ADR
 * 0025, Focus keeps the panel; #386): the mix bar small, a segment a caste
 * in the same fill and order, with no marks or counts on it. Its accessible
 * name reads the mix (`soldiers 830, workers 554`).
 */
export function MixStrip({ state }: { state: GameState }) {
  const b = bees(state);
  const present = MIX.filter(({ caste }) => b[caste] > 0);
  return (
    <span class="mix-strip" role="img" aria-label={present.map(({ caste }) => `${caste} ${b[caste]}`).join(', ') || 'no bees'}>
      {present.map(({ caste }) => (
        <i key={caste} class="mix-seg" data-caste={caste} style={{ flexGrow: b[caste] }} />
      ))}
    </span>
  );
}
