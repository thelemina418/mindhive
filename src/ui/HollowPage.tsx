/**
 * The hollows' page of the Grimoire (#677): one at a time, chosen from a row
 * of their sigils, each once the hive has come to it. Its woodcut, the gate
 * and the animal it is named for, and once it is freed what it means here
 * (`hollowWords.ts`). Styled in grimoire-hollows.css.
 */
import { useState } from 'preact/hooks';
import { defeatsOf, opens, SHELLS, type GameState, type NamedShellId, type StoryId } from '../engine/engine';
import { CELL } from './heroArt';
import { GATES } from './gates';
import { HOLLOW_WORDS } from './hollowWords';
import { Sigil } from './mapArt';
import { Rich } from './Rich';
import { lookOf } from './sigils';
import { OPENING, TELLINGS, type Plate } from './storyWords';

const freed = (s: GameState, id: NamedShellId): boolean => defeatsOf(s.ladder.defeats, id) > 0;

/** The hollows the hive has come to, in order: the one it is in, those freed, and those it has been told of. */
export const hollowsMet = (s: GameState): readonly NamedShellId[] =>
  SHELLS.map((shell) => shell.id as NamedShellId).filter((id) => s.ladder.shell === id || freed(s, id) || (opens(s, id) && (s.told as readonly string[]).includes(`${id}-before`)));

/** The picture told last of `id`; the Gate's first is the hollow Hekate comes out of, in the Opening. */
function plateOf(s: GameState, id: NamedShellId): Plate | undefined {
  const told = (when: 'before' | 'after') => (TELLINGS as Readonly<Partial<Record<StoryId, readonly Plate[]>>>)[`${id}-${when}`]?.[0];
  return (freed(s, id) ? told('after') : undefined) ?? (id === 'propylaia' ? OPENING[1] : told('before'));
}

export function HollowPage({ state: s }: { state: GameState }) {
  const met = hollowsMet(s);
  const [chosen, choose] = useState<NamedShellId>(met.includes(s.ladder.shell as NamedShellId) ? (s.ladder.shell as NamedShellId) : met.at(-1)!);
  const { name } = SHELLS.find((shell) => shell.id === chosen)!;
  const { animal, gate, means, rule } = HOLLOW_WORDS[chosen];
  const plate = plateOf(s, chosen);
  const told = [['The animal', animal], ['The gate', gate], ['What it means here', freed(s, chosen) ? means : undefined], ['Its own rule', rule]] as const;
  return (
    <>
      <div class="hollow-row" role="group" aria-label="Hollow">
        {met.map((id) => (
          <button key={id} type="button" class="hollow-cell" aria-pressed={id === chosen} aria-label={SHELLS.find((shell) => shell.id === id)!.name} onClick={() => choose(id)}>
            <svg viewBox="-46 -53 92 106" aria-hidden="true">
              <path d={CELL} />
              <g>
                <Sigil strokes={lookOf({ id }).sigil} size={52} width={3} />
              </g>
            </svg>
          </button>
        ))}
      </div>
      <div class="hollow-told">
        {plate !== undefined && <img src={plate.art} alt={plate.shows} width={480} height={600} />}
        <div>
          <p class="hollow-gate">{GATES[chosen]}</p>
          <h4>{name}</h4>
          {told.map(
            ([head, words]) =>
              words !== undefined && (
                <section key={head}>
                  <h5>{head}</h5>
                  <p>
                    <Rich>{words}</Rich>
                  </p>
                </section>
              ),
          )}
        </div>
      </div>
    </>
  );
}
