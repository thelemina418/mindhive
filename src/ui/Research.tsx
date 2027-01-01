/**
 * The ways into the Research screen from the Buildings (spec 09, Research;
 * #716), from the hollow pollen is met on: what the scouts study now, at the
 * group's head, and each building's own mark on its row, in a cell that says how
 * its research stands: dotted until the level that offers it, filled with honey
 * while it has something to study and nothing in the queue, filled as far as
 * the one studied has come, and with ink once it has what it may. Read in a
 * session too. The screen is `ResearchSheet.tsx`. Styled in abilities.css.
 */
import { idleScouts, researchReadout, type BuildingKind, type GameState, type ResearchReadout, type ResearchRow } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { researchName } from './abilityWords';
import { KindMark } from './buildArt';
import { Sign } from './mapArt';
import { inSession } from './MarkRow';
import { PollenMark } from './pollenArt';
import { capitalise } from './words';

/** The seconds left of a study, in words: `14 min`, `2 h 5 min`; what it waits for where there is no end to read. */
export function leftWords(r: ResearchReadout): string {
  const left = r.now?.left ?? null;
  if (left === null) return r.students === 0 ? 'waits for scouts' : 'waits for pollen';
  const minutes = Math.max(1, Math.ceil(left / 60));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return hours >= 24 ? 'over a day' : `${hours} h${minutes % 60 === 0 ? '' : ` ${minutes % 60} min`}`;
}

/** The share of `put` in `price`, as a percentage. */
export const shareOf = ({ put, price }: { readonly put: number; readonly price: number }): number => Math.floor((100 * put) / price);

/** At the head of the Buildings: what is studied, or that nothing is, and the pollen held. Pressed, it opens the screen. */
export function ResearchWay({ s, onOpen }: { s: GameState; onOpen: () => void }) {
  const r = researchReadout(s);
  if (r === null) return null;
  const idle = idleScouts(s);
  return (
    <button type="button" class="research-way" data-idle={idle || undefined} aria-haspopup="dialog" onClick={onOpen}>
      <span class="research-what" data-studied={r.now === null ? undefined : shareOf(r.now)}>
        {r.now !== null && <i class="research-come" style={{ width: `${shareOf(r.now)}%` }} />}
        {r.now !== null ? (
          <>
            {researchName(r.now.id)} <span class="research-left">{leftWords(r)}</span>
            <span class="visually-hidden">, {shareOf(r.now)}% studied</span>
          </>
        ) : idle && !inSession(s) ? (
          'Choose research'
        ) : (
          'Research'
        )}
      </span>
      <span class="pollen-have goods-amount">
        {fmt(D(r.pollen))}
        <PollenMark />
        <span class="visually-hidden"> pollen</span>
      </span>
    </button>
  );
}

/** How a building's research stands: not offered yet, something to choose, something queued or studied, or all it may have. */
type Stands = 'ahead' | 'ready' | 'busy' | 'taken';

function standsOf({ pair, boost }: ResearchRow): Stands {
  const mine = [...pair, boost];
  if (pair.some((p) => p.stands === 'now' || (p.place !== null && p.stands === 'open')) || boost.stands === 'now') return 'busy';
  if (pair.some((p) => p.stands === 'open')) return 'ready';
  return mine.some((p) => p.stands === 'done') ? 'taken' : 'ahead';
}

/** A building's mark, in its research's cell where it has any. */
export function ResearchCell({ s, kind, onOpen }: { s: GameState; kind: BuildingKind; onOpen: () => void }) {
  const row = researchReadout(s)?.rows.find((r) => r.kind === kind);
  if (row === undefined)
    return (
      <span class="mark">
        <KindMark kind={kind} />
      </span>
    );
  const stands = standsOf(row);
  const now = [...row.pair, row.boost].find((p) => p.stands === 'now');
  const had = row.pair.filter((p) => p.stands === 'done').map((p) => researchName(p.id));
  const next = now !== undefined ? `studying ${researchName(now.id)}, ${shareOf(now)}%` : stands === 'ready' ? 'one may be studied' : row.waits === null ? null : `${had.length > 0 ? 'the other' : 'offered'} at level ${row.waits}`;
  return (
    <button type="button" class="mark ability-cell" data-stands={stands} aria-haspopup="dialog" aria-label={`${capitalise(kind)}, research: ${[...had, next].filter((x) => x !== null).join(', ')}`} onClick={onOpen}>
      <svg class="sign-mark" viewBox="-7 -8 14 16" aria-hidden="true">
        <path class="cell" d="M0,-7.4 L6.4,-3.7 V3.7 L0,7.4 L-6.4,3.7 V-3.7Z" />
        {now !== undefined && (
          <>
            <clipPath id={`study-${kind.replace(' ', '-')}`}>
              <path d="M0,-7.4 L6.4,-3.7 V3.7 L0,7.4 L-6.4,3.7 V-3.7Z" />
            </clipPath>
            <rect class="studied" x={-7} width={14} height={15} y={7.5 - (15 * shareOf(now)) / 100} clip-path={`url(#study-${kind.replace(' ', '-')})`} />
          </>
        )}
        <Sign kind={kind} />
      </svg>
    </button>
  );
}

/** Whether `kind`'s next level brings something to study. */
export const bringsResearch = (s: GameState, kind: BuildingKind): boolean => {
  const row = researchReadout(s)?.rows.find((r) => r.kind === kind);
  return row !== undefined && row.waits !== null && row.level === row.waits - 1;
};
