/**
 * The one-time Re-attunement (spec 14, #117, ADR 0011): a save made under the
 * old rules, with a habit on ☉ or a planet holding several, opens with this
 * dialog over the game. Its habits are re-attuned or archived here, outside
 * the bivouac, until every planet holds at most one habit and ☉ none; then it
 * closes for good. Archived habits keep their history.
 */
import { activeHabits, attunablePlanets, PLANET_SYMBOL, type Action, type GameState, type Habit, type Planet } from '../engine/engine';

export interface ReattunementProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/** Whether `habit` breaks the rules: it is on ☉, or shares its planet with another active habit. */
const breaks = (state: GameState, habit: Habit): boolean =>
  habit.planet === 'Sun' || activeHabits(state).filter((h) => h.planet === habit.planet).length > 1;

/** The Re-attunement dialog, shown while `state.reattunement` holds. */
export function Reattunement({ state, dispatch, now }: ReattunementProps) {
  if (!state.reattunement) return null;
  const free = attunablePlanets(state);
  return (
    <section class="reattunement sheet" role="dialog" aria-modal="true" aria-label="Re-attunement">
      <h2>Re-attunement</h2>
      <p>
        {`A planet now holds one practice. ${PLANET_SYMBOL.Sun} takes none: it levels from all focus. Give each habit below a planet of its own, or archive it. Its history and earned levels are kept.`}
      </p>
      <ul class="habits">
        {activeHabits(state).map((h) => {
          const wrong = breaks(state, h);
          return (
            <li key={h.id} class={wrong ? 'habit breaks' : 'habit'}>
              <span>{`${h.name} · ${PLANET_SYMBOL[h.planet]}`}</span>
              <select
                aria-label={`${h.name} re-attune`}
                value={h.planet}
                onChange={(e) => dispatch({ type: 'reattune', habit: h.id, planet: (e.currentTarget as HTMLSelectElement).value as Planet, at: now() })}
              >
                {/* A planet holding a habit is never free, so its own is not offered twice. */}
                {[h.planet, ...free].map((p) => (
                  <option key={p} value={p} selected={p === h.planet}>{`${PLANET_SYMBOL[p]} ${p}`}</option>
                ))}
              </select>
              <button type="button" class="quiet" aria-label={`Archive ${h.name}`} onClick={() => dispatch({ type: 'archiveHabit', habit: h.id, at: now() })}>
                Archive
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
