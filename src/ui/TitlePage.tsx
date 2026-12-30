/**
 * The title page (spec 10, The story): what a new game opens on, before the
 * Opening: the game's name, what it is in a line, and two ways on, its story
 * or a save brought from elsewhere. Drawn as an old treatise's first leaf
 * (`scripts/story/title.ts`). Styled with the plates (`story.css`).
 */
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Refusal } from '../save/store';
import { REFUSED } from './SaveControls';
import art from './story/title.svg';

export interface TitlePageProps {
  onBegin: () => void;
  /** Loads a save's text in place of the new game: true, or why it was refused. */
  onRestore: (text: string) => true | Refusal;
}

export function TitlePage({ onBegin, onRestore }: TitlePageProps) {
  const [refused, setRefused] = useState<Refusal | null>(null);
  const begin = useRef<HTMLButtonElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => begin.current?.focus(), []);
  const read = (text: string) => {
    const result = onRestore(text);
    setRefused(result === true ? null : result);
  };
  return (
    <main class="story" aria-label="Title page">
      <div class="plates title-page">
        <img class="plate-art" src={art} alt="A bee in a cell of comb, twelve small cells threaded round it, in rays of light." width={480} height={600} />
        <div class="plate-side">
          <h1>Mindhive</h1>
          <p>A game you play by doing your own work.</p>
          <p class="title-how">Start a focus session, then go and do something else. While you’re away your hive takes ground. Come back, spend its honey, and go again.</p>
          <div class="plate-actions">
            <button ref={begin} type="button" class="plate-on" onClick={onBegin}>
              Begin
            </button>
            <button type="button" class="plate-quiet" onClick={() => picker.current?.click()}>
              Restore a save
            </button>
            <input
              ref={picker}
              type="file"
              aria-label="Save file"
              accept=".json,application/json,text/plain"
              hidden
              onChange={(e) => {
                const input = e.currentTarget;
                void input.files?.[0]?.text().then(read);
                // The same file may be picked again.
                input.value = '';
              }}
            />
          </div>
          <p class="title-refused" role="status">
            {refused !== null && REFUSED[refused]}
          </p>
          <p class="title-early">
            <b>Early access.</b> The first eight hollows, about 60 hours of focus. Free, with no account. Your save stays in this browser.
          </p>
        </div>
      </div>
    </main>
  );
}
