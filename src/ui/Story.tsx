/**
 * The story as it is told (spec 10, The story; ADR 0042): one plate at a
 * time, its woodcut and Hekate's words, with `Back` and `Skip` beside the one
 * control that goes on. Told by itself it takes the whole screen, before the
 * first screen (`Opening`) or in tending once a hollow is freed (`Told`), and
 * each once; read again it is on the Oak's sheet (`TreeSheet`). Every plate's
 * words keep the room of the longest, so going on moves nothing. Which plate
 * is shown is UI state, never saved: a page reloaded begins the telling again.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { mayReread, STORIES, storyOwed, type Action, type GameState } from '../engine/engine';
import { OPENING, TELLINGS, type Plate } from './storyWords';

export interface PlatesProps {
  plates: readonly Plate[];
  /** What the last plate's button says. */
  last: string;
  onDone: () => void;
}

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
            <div key={p.says} class="plate-says" data-shown={i === at || undefined} aria-hidden={i !== at || undefined}>
              {p.title !== undefined && <h2>{p.title}</h2>}
              <p>{p.says}</p>
            </div>
          ))}
        </div>
        <div class="plate-actions">
          <button ref={on} type="button" class="plate-on" onClick={() => (next ? go(at + 1) : onDone())}>
            {next ? 'Next' : last}
          </button>
          {plates.length > 1 && (
            <>
              <button type="button" class="plate-quiet" disabled={at === 0} onClick={() => go(at - 1)}>
                Back
              </button>
              <button type="button" class="plate-quiet" disabled={next === undefined} onClick={onDone}>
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

/** The Opening: shown once, before the first screen. Its end, or `Skip`, dispatches `seeOpening`; it starts no session. */
export const Opening = ({ dispatch, now }: TellingProps) => (
  <section class="story" aria-label="Opening">
    <Plates plates={OPENING} last="Begin" onDone={() => dispatch({ type: 'seeOpening', at: now() })} />
  </section>
);

/** What the story tells now; nothing while none is owed. */
export function Told({ state: s, dispatch, now }: TellingProps & { state: GameState }) {
  const owed = storyOwed(s);
  const id = STORIES.find((t) => t === owed);
  if (id === undefined) return null;
  return (
    <section class="story" aria-label="Story">
      <Plates key={id} plates={TELLINGS[id]} last="Continue" onDone={() => dispatch({ type: 'hearStory', at: now() })} />
    </section>
  );
}

/** The story so far, to be read again: the Opening, then what each hollow freed has told. */
export const storySoFar = (s: GameState): Plate[] => [...OPENING, ...STORIES.filter((id) => mayReread(s, id)).flatMap((id) => TELLINGS[id])];
