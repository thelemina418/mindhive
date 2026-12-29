import { useEffect, useRef, useState } from 'preact/hooks';
import type { Refusal } from '../save/store';
import { copiedAt, copyDue, noteCopy, sinceCopy } from './copies';
import { span } from './format';
import { localDayKey } from './host';
import { saveFile } from './keeper';

/** What the save controls say when text is refused. */
export const REFUSED: Record<Refusal, string> = {
  unreadable: 'Not a save',
  builtTooOld: 'Built save is too old · open it in the game as built first',
  stale: 'Newer save in another tab',
};

/** What the save's controls do, as the tab gives it (`tab.ts`). */
export interface Saves {
  /** The current game as save text. */
  exportText: () => string;
  /** The texts of saves the game could not read, set aside in this browser. */
  setAside?: () => readonly string[];
  /** Loads save text into the game: true, or why it was refused. */
  importText: (text: string) => true | Refusal;
  /** Starts a new game over the save: back to the Opening, or, with `keepFocus`, with the focus time, habits and settings as they are. */
  clearSave?: (keepFocus: boolean) => void;
}

export interface SaveControlsProps extends Saves {
  /** The focus the save holds, in seconds: what a copy has in it. */
  credited: number;
  /** The clock, for the file's name. */
  now: () => number;
  /** Another game stands in the save's place, imported or begun again: the sheet over it closes. */
  onDone?: () => void;
  /** Outside tending: Import and Clear save would throw the session away, so they wait, drawn disabled. Export never waits. */
  locked?: boolean;
}

/** What each way of starting over asks before it does. */
const ASKS = {
  game: { name: 'Start the game over', asks: 'Start again from the first hollow? Focus time, planet levels, habits, history and settings stay. Hollows, royal jelly, Queen powers, Heroes and achievements go. This cannot be undone.' },
  all: { name: 'Clear save', asks: 'Clear the save and start a new game? This cannot be undone.' },
} as const;

/** What no copy holds, as Save's line reads it. */
function copyLine(credited: number): string {
  if (copiedAt.value === null) return 'no copy yet';
  const since = sinceCopy(credited);
  return since < 60 ? 'copied' : `${span(since)} of focus since the last copy`;
}

/** When a save set aside was last written, as its day, or null when its text doesn't say. */
function dayOf(text: string): string | null {
  try {
    const at: unknown = JSON.parse(text)?.savedAt;
    return typeof at === 'number' && Number.isFinite(at) ? localDayKey(at) : null;
  } catch {
    return null;
  }
}

/**
 * The save, a row of the Settings (#657), folded away until opened: a copy of it as a file or as text, one
 * read back into the box and imported from there, and two ways of starting
 * over, of the game alone (the focus kept) or of the whole save, each behind
 * a confirmation that offers to export first. Its line says how much focus no
 * copy holds, with the quiet dot once that is worth one (#629). A save the
 * game could not read is offered back as text.
 */
export function SaveControls({ exportText, credited, now, setAside, importText, clearSave, locked = false, onDone }: SaveControlsProps) {
  const [text, setText] = useState('');
  const [refused, setRefused] = useState<Refusal | null>(null);
  const [clearing, setClearing] = useState<keyof typeof ASKS | null>(null);
  const [imported, setImported] = useState(0);
  const picker = useRef<HTMLInputElement>(null);
  // What was just imported, the player has a copy of.
  useEffect(() => {
    if (imported === 0) return;
    noteCopy(credited);
    onDone?.();
  }, [imported]);
  const fill = (next: string) => {
    setText(next);
    setRefused(null);
  };
  const toText = () => {
    fill(exportText());
    noteCopy(credited);
  };
  const aside = setAside?.() ?? [];

  return (
    <details class="save">
      <summary data-unseen={copyDue(credited) || undefined}>
        <span class="name">Save</span>
        {credited >= 60 && <span class="since">{copyLine(credited)}</span>}
      </summary>
      <div class="copies">
        <button
          type="button"
          onClick={() => {
            saveFile(`mindhive-${localDayKey(now())}.json`, exportText());
            noteCopy(credited);
          }}
        >
          Save to a file
        </button>
        <button type="button" onClick={() => picker.current?.click()}>
          Read a file
        </button>
        <input
          ref={picker}
          type="file"
          accept=".json,application/json,text/plain"
          hidden
          onChange={(e) => {
            const input = e.currentTarget;
            void input.files?.[0]?.text().then(fill);
            // The same file may be picked again.
            input.value = '';
          }}
        />
      </div>
      <textarea aria-label="Save text" rows={4} value={text} onInput={(e) => fill(e.currentTarget.value)} />
      <div>
        <button type="button" onClick={toText}>
          Export
        </button>
        <button
          type="button"
          disabled={locked}
          onClick={() => {
            const result = importText(text);
            setRefused(result === true ? null : result);
            if (result === true) setImported((n) => n + 1);
          }}
        >
          Import
        </button>
        {refused && <span class="note">{REFUSED[refused]}</span>}
      </div>
      {aside.map((kept, i) => (
        <div key={i} class="aside">
          <span>{['A save this version could not read', dayOf(kept)].filter((x) => x !== null).join(' · ')}</span>
          <button type="button" class="quiet" onClick={() => fill(kept)}>
            Show its text
          </button>
        </div>
      ))}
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
            <button type="button" onClick={toText}>
              Export first
            </button>
            <button
              type="button"
              class="confirm"
              onClick={() => {
                setClearing(null);
                setText('');
                clearSave(clearing === 'game');
                onDone?.();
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
