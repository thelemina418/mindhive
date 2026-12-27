/**
 * The Works group (spec 09, Works; #536, #556), under the buildings in the
 * tending panel once the Lodge is raised: how many the hive has of those the
 * Lodge allows, a button for each Work offered here, by its shape as the map
 * draws it, and one line under them. A Work goes on the cell selected on the
 * map: until that is a held one that may take it, the shapes are ghosted,
 * still to be read. The line says what the one pointed at does, else what the
 * selected cell has or would ask, else what is wanted first. The one the
 * cell has is filled, and is taken down from the line. While a session runs
 * they are read, not pressed.
 */
import { useState } from 'preact/hooks';
import { isOwnWork, nextWorkAt, permits, takesWork, waitsFor, workBuilt, workOn, worksHere, worksOf, type Action, type GameState, type Intent, type WorkKind } from '../engine/engine';
import { inSession } from './MarkRow';
import { sender } from './send';
import { capitalise } from './words';
import { WORK_LINES, workName, workTime } from './workWords';
import { WorkMark } from './workArt';

/** Whether a Work may be ordered on `cell`, or changed: in tending, a held cell but the Heart, once the Lodge allows a Work or a Raising day acts there that it doesn't count. */
export const ordersWork = (s: GameState, cell: string): boolean => waitsFor(s, 'orderWork') === null && takesWork(s, cell) && (worksOf(s).may > 0 || isOwnWork(s, cell) || workOn(s, cell) !== null);

/** Moves keyboard focus to the Works in the panel: the first that may be ordered, else the first. */
export function focusWorks(root: ParentNode = document): void {
  const to = root.querySelector<HTMLElement>('.works-row [aria-disabled=false]') ?? root.querySelector<HTMLElement>('.works-row button');
  to?.focus();
}

export interface WorksGroupProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The cell selected on the map, or null: where a Work ordered goes. */
  cell: string | null;
}

export function WorksGroup({ state: s, dispatch, now, cell }: WorksGroupProps) {
  const [read, setRead] = useState<WorkKind | null>(null);
  if (s.buildings.lodge.level === 0) return null;
  const send = sender(s, dispatch, now);
  const { has, may } = worksOf(s);
  const at = cell !== null && takesWork(s, cell) ? cell : null;
  const here = at === null ? null : workOn(s, at);
  return (
    <section class="group works" aria-label="Works">
      <div class="group-head">
        <h2 class="section-head">Works</h2>
        <span class="works-count">
          <b>
            {has} of {may}
          </b>
          {` · ${may === 0 ? 'first' : 'next'} at Lodge ${nextWorkAt(s)}`}
        </span>
      </div>
      <div class="works-row" onPointerLeave={() => setRead(null)} onFocusOut={() => setRead(null)}>
        {worksHere(s).map((kind) => {
          const order: Intent = { type: 'orderWork', cell: at ?? '', kind };
          const allowed = at !== null && permits(s, order) === true;
          const on = here?.kind === kind;
          const reads = { onPointerEnter: () => setRead(kind), onFocus: () => setRead(kind) };
          if (inSession(s))
            return (
              <span key={kind} class="work-pick" role="img" aria-label={workName(kind)} data-work={kind} data-here={on || undefined} {...reads}>
                <WorkMark kind={kind} />
              </span>
            );
          return (
            <button key={kind} type="button" class="work-pick" data-work={kind} data-here={on || undefined} aria-disabled={!allowed} aria-label={`${on ? 'Here' : here === null ? 'Build' : 'Build instead'} · ${workName(kind)} · ${WORK_LINES[kind]}`} onClick={() => allowed && send(order)} {...reads}>
              <WorkMark kind={kind} />
            </button>
          );
        })}
      </div>
      <p class="works-line">
        <span>{read === null ? wants(s, at) : `${workName(read)}: ${WORK_LINES[read]}${here !== null && here.kind !== read && !inSession(s) ? `. Built here, it takes the place of the ${workName(here.kind)}` : ''}.`}</span>
        {read === null && here !== null && !inSession(s) && (
          <button type="button" aria-label={`Take down · ${workName(here.kind)}`} onClick={() => send({ type: 'takeWorkDown', cell: at! })}>
            Take down
          </button>
        )}
      </p>
    </section>
  );
}

/** The line with no Work pointed at: what the cell selected has or would ask, else what is wanted before one may be built. */
export function wants(s: GameState, cell: string | null): string {
  const { has, may } = worksOf(s);
  const here = cell === null ? null : workOn(s, cell);
  if (here !== null) return here.stands ? `${workName(here.kind)} stands here.` : `${workName(here.kind)} here, ${Math.floor(workBuilt(s, cell!)! * 100)}% built, ${workTime(s, cell!)} more.`;
  const own = cell !== null && isOwnWork(s, cell);
  if (may === 0 && !own) return `The Lodge allows the first at level ${nextWorkAt(s)}.`;
  if (has >= may && !own) return `All the Lodge allows are placed. The next comes at level ${nextWorkAt(s)}.`;
  if (inSession(s)) return 'Placed in tending, and built by the builders in a session.';
  return cell === null ? 'Pick a held cell on the map to build one there.' : `${capitalise(workTime(s, cell))} to build one on this cell.`;
}
