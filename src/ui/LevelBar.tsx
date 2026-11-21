import { levelProgress, PLANET_SYMBOL, type GameState, type Planet } from '../engine/engine';

/** How many cells the bar has. */
const CELLS = 9;

/** Hours to one decimal place, truncated (with float slack) so a level is never shown reached early. */
const hoursOf = (h: number): string => (Math.floor(h * 10 + 1e-9) / 10).toFixed(1);

/** `☉ Sun · Lv 2 ▕██████░░░▏ 1.1h / 1.5h`: a planet's level, filled by the share of the way to the next. */
export function levelLine(state: GameState, planet: Planet): string {
  const p = levelProgress(state, planet);
  const filled = Math.min(CELLS, Math.floor(p.share * CELLS + 1e-9));
  const bar = '█'.repeat(filled) + '░'.repeat(CELLS - filled);
  return `${PLANET_SYMBOL[planet]} ${planet} · Lv ${p.level} ▕${bar}▏ ${hoursOf(p.hours)}h / ${hoursOf(p.next)}h`;
}

/** The flow screen's level bar for the planet the session's habit is attuned to. */
export function LevelBar({ state }: { state: GameState }) {
  const planet = state.habits.find((h) => h.id === state.session.habit)?.planet;
  return planet ? <p class="readout level">{levelLine(state, planet)}</p> : null;
}
