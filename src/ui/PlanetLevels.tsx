/**
 * The planets' levels on the hive screen (spec 07, UI): the seven in Tree
 * order at the left of the line over the Inspector, each its symbol and level
 * over a band of its hue as full as the way to its next level, from the first
 * level any reaches (`showsPlanets`); the one the session, or the plan, is
 * given to in ink. And in the header while a session runs, that way as a
 * hairline under its planet's name (#573), with the part this session has added in the hue whole
 * (`LevelWay`).
 */
import { levelProgress, levelThreshold, PLANET_SYMBOL, PLANETS, showsPlanets, type GameState } from '../engine/engine';

const pc = (share: number): string => `${(100 * Math.max(0, Math.min(1, share))).toFixed(2)}%`;

export function PlanetLevels({ state }: { state: GameState }) {
  if (!showsPlanets(state)) return null;
  const given = state.session.mode === 'focus' ? state.session.planet : state.plan.planet;
  return (
    <ul class="planet-levels" aria-label="Planets’ levels">
      {PLANETS.map((p) => {
        const { level, share } = levelProgress(state, p);
        return (
          <li key={p} data-planet={p} data-given={p === given || undefined}>
            <span aria-hidden="true">{PLANET_SYMBOL[p]}</span>
            <span class="visually-hidden">{p}, level </span>
            <b>{level}</b>
            <span class="band" aria-hidden="true">
              <i style={{ width: pc(share) }} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** The way to the next level of the planet the session is given to, as a hairline, its level told to a screen reader: what stood before the session paler, what it has added since whole. Null while no session runs, or no planet has a level. */
export function LevelWay({ state }: { state: GameState }) {
  const { planet } = state.session;
  if (state.session.mode !== 'focus' || planet === null || !showsPlanets(state)) return null;
  const { level, share, hours, next } = levelProgress(state, planet);
  const from = level === 0 ? 0 : levelThreshold(level, planet);
  const before = (hours - state.session.trusted / 3600 - from) / (next - from);
  return (
    <span class="level-way" data-planet={planet}>
      <span class="visually-hidden">level {level}</span>
      <i style={{ width: pc(share) }} />
      <i class="before" style={{ width: pc(before) }} />
    </span>
  );
}
