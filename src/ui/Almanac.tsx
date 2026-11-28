import { fmt } from '../engine/num';
import { wholeMinutes as minutes } from './format';
import { almanac, PLANET_SYMBOL, unsealedPlanets, type Action, type GameState, type LocalDay, type Planet } from '../engine/engine';


/** The value of the form control an event came from. */
const valueOf = (e: Event): string => (e.currentTarget as HTMLInputElement).value;

export interface AlmanacViewProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  localDay: LocalDay;
}

/** A small bar per day, scaled to the strip's fullest day. */
function Strip({ label, days }: { label: string; days: readonly number[] }) {
  const most = Math.max(...days, 1);
  return (
    <span class="strip" role="img" aria-label={label}>
      {/* A day with no time is a short faint tick on the baseline, so the strip reads as days, not as stray rules. */}
      {days.map((d) => (
        <i class={d > 0 ? undefined : 'empty'} style={d > 0 ? { height: `${(d / most) * 100}%` } : undefined} />
      ))}
    </span>
  );
}

/**
 * The Almanac (spec 03): per habit, its time and planet, a 7- and 30-day
 * strip, an optional daily intention and re-attuning; then the history. A
 * planning view only: nothing here touches the hive.
 */
export function AlmanacView({ state, dispatch, now, localDay }: AlmanacViewProps) {
  const a = almanac(state, localDay);
  const planets = unsealedPlanets(state);
  return (
    <div class="almanac-body">
      <ul class="habits">
        {a.habits.map((h) => {
          const choices = planets.includes(h.planet) ? planets : [h.planet, ...planets];
          return (
            // A habit on a grid: its two readout lines across, then labelled rows with the values aligned in one column.
            <li key={h.id} class="habit">
              <p class="habit-head">{`${h.name} · ${PLANET_SYMBOL[h.planet]} · ${minutes(h.total)} min in all`}</p>
              <p class="readout today">
                {h.intention === null
                  ? `${h.name} · ${minutes(h.today)} min today`
                  : `${h.name} · ${minutes(h.today)} / ${h.intention} min today`}
              </p>
              <span class="label">7 days</span>
              <Strip label={`${h.name}, last 7 days`} days={h.last7} />
              <span class="label">30 days</span>
              <Strip label={`${h.name}, last 30 days`} days={h.last30} />
              <label class="label" for={`intention-${h.id}`}>
                Intention
              </label>
              <span class="control">
                <input
                  id={`intention-${h.id}`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  aria-label={`${h.name} intention, minutes a day`}
                  value={h.intention ?? ''}
                  onChange={(e) => {
                    const text = valueOf(e).trim();
                    dispatch({ type: 'setIntention', habit: h.id, minutes: text ? Number(text) : null, at: now() });
                  }}
                />
                <span>min a day</span>
              </span>
              <label class="label" for={`planet-${h.id}`}>
                Planet
              </label>
              <span class="control">
                <select
                  id={`planet-${h.id}`}
                  aria-label={`${h.name} planet`}
                  value={h.planet}
                  onChange={(e) => dispatch({ type: 'reattune', habit: h.id, planet: valueOf(e) as Planet, at: now() })}
                >
                  {choices.map((p) => (
                    <option value={p} selected={p === h.planet}>{`${PLANET_SYMBOL[p]} ${p}`}</option>
                  ))}
                </select>
              </span>
            </li>
          );
        })}
      </ul>
      {a.history.length > 0 && (
        <section class="log" aria-labelledby="almanac-history">
          <h3 id="almanac-history">History</h3>
          {/* The log as a table: day and habit at the left, time and yield in right-aligned tabular columns. */}
          <table class="history" aria-label="History">
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">Habit</th>
                <th scope="col">Time</th>
                <th scope="col">Yield</th>
              </tr>
            </thead>
            <tbody>
              {a.history.map((r, i) => (
                <tr key={`${r.at}-${i}`}>
                  <td>{r.day}</td>
                  <td>{r.habit ?? (r.jelly ? 'Swarm' : 'Breather')}</td>
                  <td>{r.habit === null ? '—' : `${minutes(r.credited)} min`}</td>
                  <td>{r.jelly ? `+${fmt(r.jelly)} jelly` : `+${fmt(r.honey)} honey`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
