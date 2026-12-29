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
  /** Starts a new game over the save: back to the Opening, or, with `keepFocus`, with the focus time, habits and settings as they are. */
  clearSave?: (keepFocus: boolean) => void;
  /** Outside tending: Import and Clear save would throw the session away, so they wait, drawn disabled. Export never waits. */
  locked?: boolean;
}

/** What each way of starting over asks before it does. */
const ASKS = {
  game: { name: 'Start the game over', asks: 'Start again from the first shell? Focus time, planet levels, habits, history and settings stay. Shells, royal jelly, Queen powers, Heroes and achievements go. This cannot be undone.' },
  all: { name: 'Clear save', asks: 'Clear the save and start a new game? This cannot be undone.' },
} as const;

/**
 * Export and import of the save as text, folded away until opened, and two
 * ways of starting over, of the game alone (the focus kept) or of the whole
 * save, each behind a confirmation that offers to export first.
 */
export function SaveControls({ exportText, importText, clearSave, locked = false }: SaveControlsProps) {
  const [text, setText] = useState('');
  const [refused, setRefused] = useState<Refusal | null>(null);
  const [clearing, setClearing] = useState<keyof typeof ASKS | null>(null);

  return (
    <details class="save">
      <summary>Save</summary>
      <textarea
        aria-label="Save text"
        rows={4}
       
        value={text}
        onInput={(e) => {
          setText(e.currentTarget.value);
          setRefused(null);
        }}
      />
      <div>
        <button type="button" onClick={() => setText(exportText())}>
          Export
        </button>
        <button
          type="button"
          disabled={locked}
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
          {(['game', 'all'] as const).map((what) => (
            <button key={what} type="button" class="quiet" disabled={locked} onClick={() => setClearing(what)}>
              {ASKS[what].name}
            </button>
          ))}
        </div>
      )}
      {clearSave && clearing && !locked && (
        // The question stays open through Export first, so the text can be copied before anything is lost.
        <div class="clear-save" role="alertdialog" aria-labelledby="clear-save-question">
          <p id="clear-save-question">{ASKS[clearing].asks}</p>
          <div>
            <button type="button" onClick={() => setText(exportText())}>
              Export first
            </button>
            <button
              type="button"
              class="confirm"
             
              onClick={() => {
                setClearing(null);
                setText('');
                clearSave(clearing === 'game');
              }}
            >
              {ASKS[clearing].name}
            </button>
            <button type="button" class="quiet" onClick={() => setClearing(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </details>
  );
}
