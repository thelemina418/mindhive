import { useState } from 'preact/hooks';
import type { Refusal } from '../save/store';

/** What the save controls say when text is refused. */
export const REFUSED: Record<Refusal, string> = {
  unreadable: 'Not a save',
  builtTooOld: 'Built save is too old · open it in the game as built first',
  stale: 'Newer save in another tab',
};

export interface SaveControlsProps {
  /** The current game as save text. */
  exportText: () => string;
  /** Loads save text into the game: true, or why it was refused. */
  importText: (text: string) => true | Refusal;
  /** Starts a new game over the save, back to the Opening. */
  clearSave?: () => void;
  /** Drawn disabled outside tending: the save waits for the end of focus or a breather. */
  disabled?: boolean;
}

/**
 * Export and import of the save as text, folded away until opened, and Clear
 * save behind a confirmation that offers to export first.
 */
export function SaveControls({ exportText, importText, clearSave, disabled = false }: SaveControlsProps) {
  const [text, setText] = useState('');
  const [refused, setRefused] = useState<Refusal | null>(null);
  const [clearing, setClearing] = useState(false);

  return (
    <details class="save">
      <summary>Save</summary>
      <textarea
        aria-label="Save text"
        rows={4}
        disabled={disabled}
        value={text}
        onInput={(e) => {
          setText(e.currentTarget.value);
          setRefused(null);
        }}
      />
      <div>
        <button type="button" disabled={disabled} onClick={() => setText(exportText())}>
          Export
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            const result = importText(text);
            setRefused(result === true ? null : result);
          }}
        >
          Import
        </button>
        {refused && <span class="note">{REFUSED[refused]}</span>}
      </div>
      {clearSave && !clearing && (
        <div>
          <button type="button" class="quiet" disabled={disabled} onClick={() => setClearing(true)}>
            Clear save
          </button>
        </div>
      )}
      {clearSave && clearing && (
        // The question stays open through Export first, so the text can be copied before anything is lost.
        <div class="clear-save" role="alertdialog" aria-labelledby="clear-save-question">
          <p id="clear-save-question">Clear the save and start a new game? This cannot be undone.</p>
          <div>
            <button type="button" disabled={disabled} onClick={() => setText(exportText())}>
              Export first
            </button>
            <button
              type="button"
              class="confirm"
              disabled={disabled}
              onClick={() => {
                setClearing(false);
                setText('');
                clearSave();
              }}
            >
              Clear save
            </button>
            <button type="button" class="quiet" onClick={() => setClearing(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </details>
  );
}
