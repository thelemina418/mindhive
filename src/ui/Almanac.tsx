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
      {days.map((d) => (
        <i style={{ height: `${(d / most) * 100}%` }} />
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
    <>
      <ul class="habits">
        {a.habits.map((h) => {
          const choices = planets.includes(h.planet) ? planets : [h.planet, ...planets];
          return (
            <li key={h.id}>
              <p>{`${h.name} · ${PLANET_SYMBOL[h.planet]} · ${minutes(h.total)} min in all`}</p>
              <p class="readout">
                {h.intention === null
                  ? `${h.name} · ${minutes(h.today)} min today`
                  : `${h.name} · ${minutes(h.today)} / ${h.intention} min today`}
              </p>
              <Strip label={`${h.name}, last 7 days`} days={h.last7} />
              <Strip label={`${h.name}, last 30 days`} days={h.last30} />
              <div class="plan">
                <label>
                  Intention{' '}
                  <input
                    type="number"
                    min={1}
                    step={1}
                    aria-label={`${h.name} intention, minutes a day`}
                    value={h.intention ?? ''}
                    onChange={(e) => {
                      const text = valueOf(e).trim();
                      dispatch({ type: 'setIntention', habit: h.id, minutes: text ? Number(text) : null, at: now() });
                    }}
                  />
                  <span> min a day</span>
                </label>
                <label>
                  Planet{' '}
                  <select
                    aria-label={`${h.name} planet`}
                    value={h.planet}
                    onChange={(e) => dispatch({ type: 'reattune', habit: h.id, planet: valueOf(e) as Planet, at: now() })}
                  >
                    {choices.map((p) => (
                      <option value={p}>{PLANET_SYMBOL[p]}</option>
                    ))}
                  </select>
                </label>
              </div>
            </li>
          );
        })}
      </ul>
      {a.history.length > 0 && (
        <table class="history" aria-label="History">
          <tbody>
            {a.history.map((r) => (
              <tr key={r.at}>
                <td>{r.day}</td>
                <td>{r.habit ?? (r.jelly ? 'Swarm' : 'Breather')}</td>
                <td>{r.habit === null ? '—' : `${minutes(r.credited)} min`}</td>
                <td>{r.jelly ? `+${fmt(r.jelly)} jelly` : `+${fmt(r.honey)} honey`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
