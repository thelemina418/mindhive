/**
 * Whether to take a Work down (#583), asked before a right click on its cell
 * or its key does it, since either may be a slip; the card's own control takes
 * it down at once. Focus opens on `Take down`, so Enter does it and Escape
 * keeps it.
 */
import { workBuilt, workOn, type GameState } from '../engine/engine';
import { Modal } from './Modal';
import { workName, workTime } from './workWords';

export function TakeDown({ state: s, cell, onTake, onKeep }: { state: GameState; cell: string; onTake: () => void; onKeep: () => void }) {
  const work = workOn(s, cell);
  if (work === null) return null;
  const name = workName(work.kind);
  return (
    <Modal class="report-modal" card="report take-down" label={`Take down the ${name}`} kind="take-down" onDismiss={onKeep} opensOn=".take-it">
      <h2>Take down the {name}?</h2>
      <p>{work.stands ? `Its place is free for another. To build it here again takes ${workTime(s, cell)}.` : `It is ${Math.floor(workBuilt(s, cell)! * 100)}% built, and what is built is lost.`}</p>
      <div class="report-actions">
        <button type="button" onClick={onKeep}>
          Keep
        </button>
        <button type="button" class="take-it" onClick={onTake}>
          Take down
        </button>
      </div>
    </Modal>
  );
}
