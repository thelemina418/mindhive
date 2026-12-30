/**
 * The story as it is told (spec 10, The story; ADR 0042): one plate at a
 * time, its woodcut and Hekate's words, with `Back` and `Skip` beside the one
 * control that goes on, or where a Hero is met, what it and Hekate say by turns. Told by itself it takes the whole screen, before the
 * first screen (`Opening`) or in tending once a hollow is freed or a Hero found (`Told`), and
 * each once; read again it is on the Oak's sheet (`TreeSheet`). Every plate's
 * words keep the room of the longest, so going on moves nothing. Which plate
 * is shown is UI state, never saved: a page reloaded begins the telling again.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { hallOwed, mayReread, metIn, STORIES, storyOwed, type Action, type GameState, type HeroId } from '../engine/engine';
import { OPENING, TELLINGS, type Line, type Plate } from './storyWords';
import { TitlePage, type TitlePageProps } from './TitlePage';

export interface PlatesProps {
  plates: readonly Plate[];
  /** What the last plate's button says. */
  last: string;
  /** The last plate left, or the rest skipped. */
  onDone: (skipped: boolean) => void;
}

/** What a plate says: one voice alone, a paragraph to a line, or each line after the name of who says it. */
const Said = ({ says }: { says: string | readonly Line[] }) =>
  typeof says === 'string' ? (
    <>
      {says.split('\n').map((line) => (
        <p key={line}>{line}</p>
      ))}
    </>
  ) : (
    <>
      {says.map(([who, line]) => (
        <p key={line} class="plate-line">
          <b>{who}</b> {line}
        </p>
      ))}
    </>
  );

export function Plates({ plates, last, onDone }: PlatesProps) {
  const [at, go] = useState(0);
  const on = useRef<HTMLButtonElement>(null);
  const plate = plates[at]!;
  const next = plates[at + 1];
  // Fetched while this one is read, so going on never shows an empty plate.
  useEffect(() => {
    if (next) new Image().src = next.art;
  }, [next]);
  useLayoutEffect(() => on.current?.focus(), []);
  return (
    <div class="plates">
      <img class="plate-art" src={plate.art} alt={plate.shows} width={480} height={600} />
      <div class="plate-side">
        <div class="plate-words" aria-live="polite">
          {plates.map((p, i) => (
            // Each stands in the one place, so the longest sets its height.
            <div key={p.art} class="plate-says" data-shown={i === at || undefined} aria-hidden={i !== at || undefined}>
              {p.title !== undefined && <h2>{p.title}</h2>}
              <Said says={p.says} />
            </div>
          ))}
        </div>
        <div class="plate-actions">
          <button ref={on} type="button" class="plate-on" onClick={() => (next ? go(at + 1) : onDone(false))}>
            {next ? 'Next' : last}
          </button>
          {plates.length > 1 && (
            <>
              <button type="button" class="plate-quiet" disabled={at === 0} onClick={() => go(at - 1)}>
                Back
              </button>
              <button type="button" class="plate-quiet" disabled={next === undefined} onClick={() => onDone(true)}>
                Skip
              </button>
              <span class="plate-count">
                {at + 1} of {plates.length}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface TellingProps {
  dispatch: (action: Action) => void;
  now: () => number;
}

/** The Opening: shown once, before the first screen, after the title page where the game is `fresh`, with no focus in it. Its end, or `Skip`, dispatches `seeOpening`; it starts no session. `onIn` hears of one read to its end. */
export function Opening({ fresh, dispatch, now, onIn, onRestore }: TellingProps & { fresh: boolean; onIn: () => void; onRestore: TitlePageProps['onRestore'] }) {
  const [begun, setBegun] = useState(false);
  if (fresh && !begun) return <TitlePage onBegin={() => setBegun(true)} onRestore={onRestore} />;
  return (
    <main class="story" aria-label="Opening">
      <h1 class="visually-hidden">Mindhive</h1>
      <Plates
        plates={OPENING}
        last="Begin"
        onDone={(skipped) => {
          if (!skipped) onIn();
          dispatch({ type: 'seeOpening', at: now() });
        }}
      />
    </main>
  );
}

/** What the story tells now, or at the crossroads what is told there; nothing while none is owed. `onMet` hears of a Hero it was the meeting with. */
export function Told({ state: s, dispatch, now, onMet }: TellingProps & { state: GameState; onMet: (hero: HeroId) => void }) {
  const owed = storyOwed(s) ?? hallOwed(s);
  const id = STORIES.find((t) => t === owed);
  if (id === undefined) return null;
  const done = () => {
    const hero = metIn(id);
    dispatch({ type: 'hearStory', at: now() });
    if (hero !== null) onMet(hero);
  };
  return (
    <main class="story" aria-label="Story">
      <h1 class="visually-hidden">Mindhive</h1>
      <Plates key={id} plates={TELLINGS[id]} last="Continue" onDone={done} />
    </main>
  );
}

/** The story so far, to be read again: the Opening, then what each hollow freed has told and each Hero met. */
export const storySoFar = (s: GameState): Plate[] => [...OPENING, ...STORIES.filter((id) => mayReread(s, id)).flatMap((id) => TELLINGS[id])];
