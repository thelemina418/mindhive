/**
 * A Work as the card under the map reads it (#583), in the Inspector's place
 * and at its size: the one pointed at on the rail (`WorksRail.tsx`), and the
 * one in hand until it is set down or put back. Its shape in a cell of honey,
 * its name, what it does, how many the Lodge allows, and what comes next: with
 * one in hand, what setting it down on the cell pointed at would do. In hand
 * the whole card is filled with ink.
 */
import { nextWorkAt, isOwnWork, worksOf, type GameState, type WorkKind } from '../engine/engine';
import { CELL } from './heroArt';
import { setsDown } from './heldWork';
import { inSession } from './MarkRow';
import { WORK_LINES, workName, workTime } from './workWords';
import { WorkShape } from './workArt';
import { capitalise } from './words';

export interface WorkCardProps {
  state: GameState;
  kind: WorkKind;
  /** Whether it is in hand, and what puts it back. */
  held: boolean;
  onPutBack: () => void;
  /** The cell pointed at, for one in hand; the cell its card asked for one for. */
  over: string | null;
  forCell: string | null;
}

export function WorkCard({ state: s, kind, held, onPutBack, over, forCell }: WorkCardProps) {
  const { has, may } = worksOf(s);
  const n = Object.values(s.groundworks).filter((w) => w.kind === kind).length;
  return (
    <aside class="inspector work-card" aria-label="Work" data-held={held || undefined}>
      <svg class="cell-emblem" viewBox="-45.5 -52.5 91 105" aria-hidden="true" focusable="false">
        <path class="cell" d={CELL} />
        <g transform="scale(4.2)">
          <WorkShape kind={kind} />
        </g>
      </svg>
      <div class="work-told">
        <p class="inspector-head">
          <span class="title">{workName(kind)}</span>
          <span class="note">{held ? 'in hand' : n === 0 ? 'none here' : `${n} here`}</span>
        </p>
        <p class="work-does">{capitalise(WORK_LINES[kind])}.</p>
        <p class="work-next" role={held ? 'status' : undefined}>
          {held ? setsDown(s, kind, over) : wants(s, forCell)}
        </p>
      </div>
      <p class="work-may">
        <b>
          {has} of {may}
        </b>{' '}
        Works placed
        <span>{`${may === 0 ? 'First' : 'Next'} at Lodge ${nextWorkAt(s)}`}</span>
      </p>
      {held && (
        <button type="button" class="put-back" onClick={onPutBack}>
          Put back
        </button>
      )}
    </aside>
  );
}

/** What comes next with none in hand: what the cell a card asked for would take, else what is wanted before one may be built. */
function wants(s: GameState, forCell: string | null): string {
  const { has, may } = worksOf(s);
  const own = forCell !== null && isOwnWork(s, forCell);
  if (may === 0 && !own) return `The Lodge allows the first at level ${nextWorkAt(s)}.`;
  if (inSession(s)) return has >= may ? '' : 'Placed in tending, and built by the builders in a session.';
  if (forCell !== null) return `Press for the cell selected: ${workTime(s, forCell)} to build.`;
  if (has >= may) return 'Pick it up to put it in place of another.';
  return 'Pick it up, then click a cell for it.';
}
