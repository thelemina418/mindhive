/**
 * The Works (spec 09, Works; #536, #583), a rail of icons at the map's left
 * edge once the Lodge is raised: how many the hive has of those the Lodge
 * allows, at which level it allows the next (#587), and a control for each Work offered here, by its shape as the map
 * draws it, with how many stand. A Work is picked up here and set down on a
 * cell beside it (#579): in hand, it is filled with ink and follows the mouse
 * (`HeldWork.tsx`). The one pointed at, or in hand, is read on the card under
 * the map (`WorkCard.tsx`), never here. From a cell's card or by `w` the Work
 * pressed goes to that cell at once (`forCell`). How the shapes stand says
 * which of three it is (`standing`; #577): one is free, and they are filled
 * with honey, to pick up; all are placed, and they lose their boxes, those the
 * hive has in ink and the rest faint, each still picked up to take another's
 * place; the Lodge allows none yet, and all are ghosted. While a session runs
 * they are read, not pressed.
 */
import { useMemo } from 'preact/hooks';
import type { Signal } from '@preact/signals';
import { nextWorkAt, permits, takesWork, waitsFor, workOn, worksHere, worksOf, type Action, type GameState, type Intent, type WorkKind } from '../engine/engine';
import { cellsFor, type Held } from './heldWork';
import { inSession } from './MarkRow';
import { sender } from './send';
import { WORK_LINES, workName } from './workWords';
import { WorkMark } from './workArt';

/** Whether a Work may be ordered on `cell`, or changed: in tending, a held cell but the Heart, once the Lodge allows a Work. */
export const ordersWork = (s: GameState, cell: string): boolean => waitsFor(s, 'orderWork') === null && takesWork(s, cell) && (worksOf(s).may > 0 || workOn(s, cell) !== null);

/** Moves keyboard focus to the Works: the first that may be picked up, else the first. */
export function focusWorks(root: ParentNode = document): void {
  const to = root.querySelector<HTMLElement>('.works-rail [aria-disabled=false]') ?? root.querySelector<HTMLElement>('.works-rail button');
  to?.focus();
}

/** How the Works stand: one is free to be placed, all are placed, or none is allowed yet. */
type Standing = 'free' | 'full' | 'none';

const standing = (s: GameState): Standing => {
  const { has, may } = worksOf(s);
  if (has < may) return 'free';
  return may === 0 ? 'none' : 'full';
};

export interface WorksRailProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The Work pointed at or focused here: the card under the map reads it. */
  read: Signal<WorkKind | null>;
  /** The cell a card asked for a Work for: the one pressed goes there at once. */
  forCell: string | null;
  /** The Work in hand, and picking one up or putting it back. */
  held: Held | null;
  onHold: (held: Held | null) => void;
  /** A Work ordered for the cell its card asked for. */
  onOrdered: () => void;
}

export function WorksRail({ state: s, dispatch, now, read, forCell, held, onHold, onOrdered }: WorksRailProps) {
  const kinds = worksHere(s);
  const session = inSession(s);
  // Which may be picked up: those some cell takes. Worked out as the ground or its Works change, never on every frame.
  const takes = useMemo(() => new Set(session ? [] : kinds.filter((kind) => cellsFor(s, kind).size > 0)), [session, s.map, s.groundworks, s.buildings, s.hero, s.ladder.shell]);
  const { has, may } = worksOf(s);
  // In a new game's first hive they come with the first the Lodge allows (#668); from then on the rail is there with the Lodge.
  if (s.buildings.lodge.level === 0 || (may === 0 && s.ladder.shell === 'propylaia' && s.ladder.defeats.length === 0)) return null;
  const placed = (kind: WorkKind) => Object.values(s.groundworks).filter((w) => w.kind === kind).length;
  const press = (kind: WorkKind, e: MouseEvent) => {
    const order: Intent = { type: 'orderWork', cell: forCell ?? '', kind };
    if (held?.kind === kind) onHold(null);
    else if (forCell !== null && permits(s, order) === true) {
      sender(s, dispatch, now)(order);
      onOrdered();
    } else if (takes.has(kind)) onHold({ kind, at: e.detail > 0 ? { x: e.clientX, y: e.clientY } : null });
  };
  const none = () => (read.value = null);
  return (
    <section class="works-rail" aria-label="Works" data-standing={standing(s)} onPointerLeave={none} onFocusOut={none}>
      <h2>Works</h2>
      <p class="works-count" aria-label={`${has} of ${may} placed`}>
        {has}/{may}
      </p>
      <p class="works-next">
        {may === 0 ? 'first' : 'next'} at <span>Lodge {nextWorkAt(s)}</span>
      </p>
      {kinds.map((kind) => {
        const n = placed(kind);
        const shape = (
          <>
            <WorkMark kind={kind} />
            {n > 0 && <span class="work-n">{n}</span>}
          </>
        );
        const reads = { onPointerEnter: () => void (read.value = kind), onFocus: () => void (read.value = kind) };
        if (session)
          return (
            <span key={kind} class="work-pick" role="img" aria-label={`${workName(kind)}, ${n} placed`} data-work={kind} data-placed={n > 0 || undefined} {...reads}>
              {shape}
            </span>
          );
        return (
          <button key={kind} type="button" class="work-pick" data-work={kind} data-placed={n > 0 || undefined} aria-pressed={held?.kind === kind} aria-disabled={!takes.has(kind)} aria-label={`${forCell === null ? 'Pick up' : 'Build here'} · ${workName(kind)} · ${WORK_LINES[kind]}`} onClick={(e) => press(kind, e)} {...reads}>
            {shape}
          </button>
        );
      })}
    </section>
  );
}
