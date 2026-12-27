/**
 * The sheet a Work is ordered on (spec 09, Works; #536), opened from a held
 * cell's card in tending, on the reports' scrim and card. It says how many
 * the Lodge allows and what one asks on this cell, then lists every Work
 * offered here: its shape as the map draws it, its name and what it does,
 * and the button that orders it. The one the cell has says how far it is
 * built, and is taken down here. Ordering one closes the sheet. Every
 * control asks `permits`.
 */
import type { Signal } from '@preact/signals';
import { isOwnWork, permits, takesWork, waitsFor, workBuilt, workOn, worksHere, worksOf, type Action, type GameState, type Intent } from '../engine/engine';
import { cellLine } from './inspect';
import { Modal } from './Modal';
import { sender } from './send';
import { asksLine, WORK_LINES, workName, worksLine } from './workWords';
import { WorkMark } from './workArt';

/** Whether the sheet may be opened on `cell`: in tending, a held cell but the Heart, once the Lodge allows a Work or a Raising day acts there that it doesn't count. */
export const ordersWork = (s: GameState, cell: string): boolean => waitsFor(s, 'orderWork') === null && takesWork(s, cell) && (worksOf(s).may > 0 || isOwnWork(s, cell) || workOn(s, cell) !== null);

export interface WorkSheetProps {
  state: GameState;
  /** The cell it is open on, or null while it is closed. */
  cell: Signal<string | null>;
  dispatch: (action: Action) => void;
  now: () => number;
}

export function WorkSheet({ state: s, cell, dispatch, now }: WorkSheetProps) {
  const at = cell.value;
  if (at === null || !ordersWork(s, at)) return null;
  const send = sender(s, dispatch, now);
  const close = () => (cell.value = null);
  const here = workOn(s, at);
  return (
    <Modal class="report-modal" card="report works" label="Works" kind="works" onDismiss={close} opensOn=".works-list button:not([disabled])">
      <h2>
        Works <span class="works-count">{worksLine(s)}</span>
      </h2>
      <p class="works-cell">
        {cellLine(s, at)} · {asksLine(s, at)}
        {isOwnWork(s, at) && ' · the Lodge doesn’t count one here'}
      </p>
      <ul class="works-list">
        {worksHere(s).map((kind) => {
          const order: Intent = { type: 'orderWork', cell: at, kind };
          const built = here?.kind === kind ? workBuilt(s, at)! : null;
          return (
            <li key={kind} data-work={kind} data-here={built !== null || undefined}>
              <WorkMark kind={kind} />
              <span class="works-name">{workName(kind)}</span>
              <span class="works-does">{WORK_LINES[kind]}</span>
              {built === null ? (
                <button
                  type="button"
                  aria-label={`${here === null ? 'Build' : 'Build instead'} · ${workName(kind)}`}
                  disabled={permits(s, order) !== true}
                  onClick={() => {
                    send(order);
                    close();
                  }}
                >
                  {here === null ? 'Build' : 'Build instead'}
                </button>
              ) : (
                <button type="button" aria-label={`Take down · ${workName(kind)}`} onClick={() => send({ type: 'takeWorkDown', cell: at })}>
                  Take down
                </button>
              )}
              {built !== null && <span class="works-built">{built >= 1 ? 'stands' : `${Math.floor(built * 100)}% built`}</span>}
            </li>
          );
        })}
      </ul>
      <div class="works-foot">
        <p>A Work is lost with its cell.</p>
        <button type="button" onClick={close}>
          Close
        </button>
      </div>
    </Modal>
  );
}
