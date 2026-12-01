import { useState } from 'preact/hooks';

export interface SaveControlsProps {
  /** The current game as save text. */
  exportText: () => string;
  /** Loads save text into the game; false when the text is not a save. */
  importText: (text: string) => boolean;
  /** Starts a new game over the save, back to the Opening. */
  clearSave?: () => void;
}

/**
 * Export and import of the save as text, folded away until opened, and Clear
 * save behind a confirmation that offers to export first.
 */
export function SaveControls({ exportText, importText, clearSave }: SaveControlsProps) {
  const [text, setText] = useState('');
  const [rejected, setRejected] = useState(false);
  const [clearing, setClearing] = useState(false);

  return (
    <details class="save">
      <summary>Save</summary>
      <textarea
        aria-label="Save text"
        rows={4}
        value={text}
        onInput={(e) => {
          setText(e.currentTarget.value);
          setRejected(false);
        }}
      />
      <div>
        <button type="button" onClick={() => setText(exportText())}>
          Export
        </button>
        <button type="button" onClick={() => setRejected(!importText(text))}>
          Import
        </button>
        {rejected && <span class="note">Not a save</span>}
      </div>
      {clearSave && !clearing && (
        <div>
          <button type="button" class="quiet" onClick={() => setClearing(true)}>
            Clear save
          </button>
        </div>
      )}
      {clearSave && clearing && (
        // The question stays open through Export first, so the text can be copied before anything is lost.
        <div class="clear-save" role="alertdialog" aria-labelledby="clear-save-question">
          <p id="clear-save-question">Clear the save and start a new game? This cannot be undone.</p>
          <div>
            <button type="button" onClick={() => setText(exportText())}>
              Export first
            </button>
            <button
              type="button"
              class="confirm"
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
