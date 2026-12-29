/**
 * The seven planets as one comb (#659): ☉ in the middle, whose level is from
 * all focus, and the six round it where they stand on the Tree, ♄ over it and
 * ☽ under it. The cells are the Oak's, flat side up, sharing their edges
 * (DESIGN.md, The Cell Rule), but with their words in them, for the level is
 * what they are for. Each fills from its foot in its planet's hue with the
 * way to its next level. A press opens the planet's page under the comb.
 */
import { pressPlanet, shownPlanet } from './almanacPlace';
import { span } from './format';
import { levelProgress, PLANET_SYMBOL, PLANETS, showsPlanets, type GameState, type Planet } from '../engine/engine';

/** A cell's reach from its middle to a point, and to a side. */
const R = 68;
const SIDE = (R * Math.sqrt(3)) / 2;

/** Where each stands from the middle: columns of three quarters of a cell, and halves of a cell down. */
const PLACES: Readonly<Record<Planet, readonly [number, number]>> = {
  Saturn: [0, -2],
  Jupiter: [1, -1],
  Mars: [-1, -1],
  Sun: [0, 0],
  Venus: [1, 1],
  Mercury: [-1, 1],
  Moon: [0, 2],
};

/** A flat-topped cell's outline about the origin, reaching `r`. */
const hex = (r: number): string =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i;
    return `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`;
  }).join(' ');

/** What a planet's level still needs, in words: `3h 35m to 7`. */
export const toNext = (state: GameState, planet: Planet): string => {
  const { level, hours, next } = levelProgress(state, planet);
  return `${span((next - hours) * 3600)} to ${level + 1}`;
};

export function Comb({ state }: { state: GameState }) {
  const levels = showsPlanets(state);
  return (
    <svg class="comb" viewBox={`${-2.5 * R - 1} ${-3 * SIDE - 1} ${5 * R + 2} ${6 * SIDE + 2}`} role="group" aria-label="The seven planets">
      <clipPath id="comb-cell">
        <polygon points={hex(R)} />
      </clipPath>
      {PLANETS.map((planet) => {
        const [x, y] = PLACES[planet];
        const { level, share } = levelProgress(state, planet);
        const top = SIDE - 2 * SIDE * Math.max(0, Math.min(1, share));
        return (
          <g
            key={planet}
            class="comb-cell"
            data-planet={planet}
            transform={`translate(${x * 1.5 * R} ${(y * SIDE).toFixed(2)})`}
            role="button"
            tabIndex={0}
            aria-label={levels ? `${planet}, level ${level}, ${toNext(state, planet)}` : planet}
            aria-pressed={shownPlanet.value === planet}
            onClick={() => pressPlanet(planet)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              pressPlanet(planet);
            }}
          >
            <polygon class="ground" points={hex(R)} />
            <g clip-path="url(#comb-cell)">
              <rect class="way" x={-R} width={2 * R} y={top.toFixed(2)} height={(SIDE - top).toFixed(2)} />
              <polygon class="ring" points={hex(R)} />
            </g>
            <polygon class="edge" points={hex(R)} />
            <polygon class="chosen" points={hex(R - 5)} />
            <text class="symbol" y={levels ? -26 : -2}>
              {PLANET_SYMBOL[planet]}
            </text>
            {levels && (
              <text class="level" y={18}>
                {level}
              </text>
            )}
            <text class="name" y={levels ? 41 : 30}>
              {planet}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
