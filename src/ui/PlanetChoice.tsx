/**
 * The seven planets a focus session may be given to, at the head of the
 * session planner (spec 10, part 1; ADR 0037): one a segment, its symbol over
 * its name on a band of its own hue, the chosen one filled. Once any planet has
 * a level each says its own, and its band fills with the way to the next. While none is
 * chosen what each means stands under them, a line a planet: the player's own
 * line, or what it suits. Once one is, its own lines take their place
 * (`PlannedPlanet.tsx`).
 */
import { levelProgress, PLANET_SYMBOL, PLANETS, showsPlanets, type GameState, type Planet } from '../engine/engine';
import { PLANET_LINES } from './planetLines';

/** What `planet` means, in one line: the player's own words, else the practices it suits. */
export const meaning = (state: Pick<GameState, 'ownLines'>, planet: Planet): string => state.ownLines[planet] ?? PLANET_LINES[planet].suits;

export function PlanetChoice({ state, chosen, onChoose }: { state: GameState; chosen: Planet | null; onChoose: (planet: Planet) => void }) {
  const levels = showsPlanets(state);
  return (
    <>
      <span class="label" id="begin-planet">
        Planet
      </span>
      <div class="planet-choice" role="group" aria-labelledby="begin-planet">
        {PLANETS.map((p) => {
          const { level, share } = levelProgress(state, p);
          return (
            <button key={p} type="button" aria-label={p} aria-describedby={levels ? `level-${p}` : undefined} aria-pressed={p === chosen} data-planet={p} onClick={() => p !== chosen && onChoose(p)}>
              <span class="planet" aria-hidden="true">
                {PLANET_SYMBOL[p]}
              </span>
              <span class="planet-word" aria-hidden="true">
                {p}
              </span>
              {levels && (
                <span class="planet-level" id={`level-${p}`}>
                  level {level}
                </span>
              )}
              <span class="band" aria-hidden="true">
                <i style={{ width: levels ? `${(100 * share).toFixed(1)}%` : '100%' }} />
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}

/** What each of the seven means, while none is chosen. */
export function PlanetMeanings({ state }: { state: GameState }) {
  return (
    <ul class="planet-meanings" aria-label="What each planet means">
      {PLANETS.map((p) => (
        <li key={p}>
          <span class="planet" aria-hidden="true">
            {PLANET_SYMBOL[p]}
          </span>
          <b>{p}</b>
          <span class="visually-hidden"> · </span>
          <span>{meaning(state, p)}</span>
        </li>
      ))}
    </ul>
  );
}
