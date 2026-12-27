/**
 * The Works group (spec 09, Works; #536, #556), under the buildings in the
 * tending panel once the Lodge is raised: how many the hive has of those the
 * Lodge allows, a button for each Work offered here, by its shape as the map
 * draws it, and one line under them. A Work is picked up here and set down on
 * a cell of the map (#579): in hand, it is filled with ink, the line under
 * the row becomes a band that names it, says what setting it down on the cell
 * pointed at would do, and puts it back, and it follows the mouse
 * (`HeldWork.tsx`). From a cell's card the Work pressed goes to that cell at
 * once (`forCell`). How the shapes stand says which of three it is
 * (`standing`; #577): one is free, and they are filled with honey, to pick up;
 * all are placed, and they lose their boxes, those the hive has in ink and
 * the rest faint, each still picked up to take another's place; the Lodge
 * allows none yet, and all are ghosted. Any may still be read. The line says
 * what the one pointed at does, else what stands on the cell selected, which
 * is taken down from there, else what to do first. While a session runs they
 * are read, not pressed.
 */
import { useMemo, useState } from 'preact/hooks';
import { nextWorkAt, isOwnWork, permits, takesWork, waitsFor, workBuilt, workOn, worksHere, worksOf, type Action, type GameState, type Intent, type WorkKind } from '../engine/engine';
import { cellsFor, setsDown, type Held } from './heldWork';
import { inSession } from './MarkRow';
import { sender } from './send';
import { WORK_LINES, workName, workTime } from './workWords';
import { WorkMark } from './workArt';

/** Whether a Work may be ordered on `cell`, or changed: in tending, a held cell but the Heart, once the Lodge allows a Work or a Raising day acts there that it doesn't count. */
export const ordersWork = (s: GameState, cell: string): boolean => waitsFor(s, 'orderWork') === null && takesWork(s, cell) && (worksOf(s).may > 0 || isOwnWork(s, cell) || workOn(s, cell) !== null);

/** Moves keyboard focus to the Works in the panel: the first that may be picked up, else the first. */
export function focusWorks(root: ParentNode = document): void {
  const to = root.querySelector<HTMLElement>('.works-row [aria-disabled=false]') ?? root.querySelector<HTMLElement>('.works-row button');
  to?.focus();
}

/** How the Works stand: one is free to be placed, all are placed, or none is allowed yet. */
type Standing = 'free' | 'full' | 'none';

const standing = (s: GameState, forCell: string | null): Standing => {
  const { has, may } = worksOf(s);
  if (has < may || (forCell !== null && isOwnWork(s, forCell))) return 'free';
  return may === 0 ? 'none' : 'full';
};

export interface WorksGroupProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The cell selected on the map, or null: what stands on it is read, and taken down. */
  cell: string | null;
  /** The cell a card asked for a Work for: the one pressed goes there at once. */
  forCell?: string | null | undefined;
  /** The Work in hand, and picking one up or putting it back. */
  held?: Held | null | undefined;
  onHold?: ((held: Held | null) => void) | undefined;
  /** The cell pointed at: what setting the Work in hand down there would do is said. */
  over?: string | null | undefined;
  /** A Work ordered for the cell its card asked for. */
  onOrdered?: (() => void) | undefined;
}

export function WorksGroup({ state: s, dispatch, now, cell, forCell = null, held = null, onHold, over = null, onOrdered }: WorksGroupProps) {
  const [read, setRead] = useState<WorkKind | null>(null);
  const kinds = worksHere(s);
  const session = inSession(s);
  // Which may be picked up: those some cell takes. Worked out as the ground or its Works change, never on every frame.
  const takes = useMemo(() => new Set(session ? [] : kinds.filter((kind) => cellsFor(s, kind).size > 0)), [session, s.map, s.groundworks, s.buildings, s.hero, s.ladder.shell]);
  if (s.buildings.lodge.level === 0) return null;
  const send = sender(s, dispatch, now);
  const { has, may } = worksOf(s);
  const at = cell !== null && takesWork(s, cell) ? cell : null;
  const here = at === null ? null : workOn(s, at);
  const placed = (kind: WorkKind) => Object.values(s.groundworks).filter((w) => w.kind === kind).length;
  const press = (kind: WorkKind, e: MouseEvent) => {
    const order: Intent = { type: 'orderWork', cell: forCell ?? '', kind };
    if (held?.kind === kind) onHold?.(null);
    else if (forCell !== null && permits(s, order) === true) {
      send(order);
      onOrdered?.();
    } else if (takes.has(kind)) onHold?.({ kind, at: e.detail > 0 ? { x: e.clientX, y: e.clientY } : null });
  };
  return (
    <section class="group works" aria-label="Works" data-standing={standing(s, forCell)}>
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
        {kinds.map((kind) => {
          const n = placed(kind);
          const shape = (
            <>
              <WorkMark kind={kind} />
              {n > 1 && <span class="work-n">{n}</span>}
            </>
          );
          const reads = { onPointerEnter: () => setRead(kind), onFocus: () => setRead(kind) };
          if (session)
            return (
              <span key={kind} class="work-pick" role="img" aria-label={workName(kind)} data-work={kind} data-placed={n > 0 || undefined} {...reads}>
                {shape}
              </span>
            );
          return (
            <button key={kind} type="button" class="work-pick" data-work={kind} data-placed={n > 0 || undefined} aria-pressed={held?.kind === kind} aria-disabled={!takes.has(kind)} aria-label={`${forCell === null ? 'Pick up' : 'Build here'} · ${workName(kind)} · ${WORK_LINES[kind]}`} onClick={(e) => press(kind, e)} {...reads}>
              {shape}
            </button>
          );
        })}
      </div>
      {held !== null ? (
        <p class="works-line works-held" role="status">
          <WorkMark kind={held.kind} />
          <span>
            <b>{workName(held.kind)} in hand.</b> {setsDown(s, held.kind, over)}
          </span>
          <button type="button" onClick={() => onHold?.(null)}>
            Put back
          </button>
        </p>
      ) : (
        <p class="works-line">
          <span>{read === null ? wants(s, at, forCell) : `${workName(read)}: ${WORK_LINES[read]}.`}</span>
          {read === null && here !== null && !session && (
            <button type="button" aria-label={`Take down · ${workName(here.kind)}`} onClick={() => send({ type: 'takeWorkDown', cell: at! })}>
              Take down
            </button>
          )}
        </p>
      )}
    </section>
  );
}

/** The line with no Work pointed at and none in hand: what the cell a card asked for would ask, or what the one selected has, else what is wanted before one may be built. */
export function wants(s: GameState, cell: string | null, forCell: string | null = null): string {
  const { has, may } = worksOf(s);
  const here = cell === null ? null : workOn(s, cell);
  if (here !== null) return here.stands ? `${workName(here.kind)} stands here.` : `${workName(here.kind)} here, ${Math.floor(workBuilt(s, cell!)! * 100)}% built, ${workTime(s, cell!)} more.`;
  const own = forCell !== null && isOwnWork(s, forCell);
  if (may === 0 && !own) return `The Lodge allows the first at level ${nextWorkAt(s)}.`;
  if (inSession(s)) return has >= may ? '' : 'Placed in tending, and built by the builders in a session.';
  if (has >= may && !own) return 'Pick one up to put it in place of another.';
  return forCell === null ? 'Pick one up, then click a cell for it.' : `Choose one for this cell: ${workTime(s, forCell)} to build.`;
}
