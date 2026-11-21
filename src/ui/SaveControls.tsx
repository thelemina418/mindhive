import { useState } from 'preact/hooks';

export interface SaveControlsProps {
  /** The current game as save text. */
  exportText: () => string;
  /** Loads save text into the game; false when the text is not a save. */
  importText: (text: string) => boolean;
}

/** Export and import of the save as text, folded away until opened. */
export function SaveControls({ exportText, importText }: SaveControlsProps) {
  const [text, setText] = useState('');
  const [rejected, setRejected] = useState(false);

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
    </details>
  );
}
