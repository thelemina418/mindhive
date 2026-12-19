/**
 * The Almanac's history (spec 03, Almanac) as a ruled ledger (#407, item 7):
 * a day's rows under one rule, its date written on the first and kept for a
 * screen reader on the rest; each session marked by its habit's planet and
 * drawn as a honey bar against the longest session, beside its minutes; a
 * breather a cup, in soft ink, as the session's control draws one.
 */
import { wholeMinutes as minutes } from './format';
import { Cup } from './sessionArt';
import { PLANET_SYMBOL, type AlmanacHabit, type AlmanacRow, type Planet } from '../engine/engine';

/** A row's mark: its planet's symbol, written by the stylesheet so the cell's words stay the habit's alone; empty, its place kept, where the words already write it (`No habit · ☉`). */
const PlanetMark = ({ planet }: { planet: Planet | undefined }) => <i class="row-mark" data-symbol={planet && PLANET_SYMBOL[planet]} aria-hidden="true" />;

export function History({ rows, habits }: { rows: readonly AlmanacRow[]; habits: readonly AlmanacHabit[] }) {
  const planetOf = new Map(habits.map((h) => [h.name, h.planet] as const));
  const longest = Math.max(0, ...rows.filter((r) => r.kind === 'session').map((r) => r.seconds));
  return (
    <section class="log" aria-labelledby="almanac-history">
      <h3 id="almanac-history">History</h3>
      {/* The log as a table: day and habit at the left, time in a right-aligned tabular column. */}
      <table class="history" aria-label="History">
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Habit</th>
            <th scope="col">Time</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const first = i === 0 || rows[i - 1]!.day !== r.day;
            const planet = r.kind === 'session' && r.habit !== null ? planetOf.get(r.habit) : undefined;
            return (
              <tr key={`${r.at}-${i}`} class={[first ? 'day-start' : '', r.kind === 'session' ? '' : 'breather'].filter(Boolean).join(' ') || undefined}>
                <td class={first ? undefined : 'again'}>{r.day}</td>
                <td>
                  {r.kind === 'session' ? <PlanetMark planet={planet} /> : <Cup />}
                  {r.kind === 'session' ? (r.habit ?? `No habit · ${PLANET_SYMBOL.Sun}`) : 'Breather'}
                </td>
                <td>
                  {r.kind === 'session' && <i class="time-bar" aria-hidden="true" style={{ width: `${longest > 0 ? Math.round((r.seconds / longest) * 300) / 100 : 0}rem` }} />}
                  {`${minutes(r.seconds)} min`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
