/**
 * The Almanac's history (spec 03, Almanac) as a ruled ledger (#407, item 7):
 * a day's rows under one rule, its date written on the first and kept for a
 * screen reader on the rest; each session marked by its habit's planet and
 * drawn as a honey bar against the longest session, beside its minutes; a
 * breather a cup, in soft ink, as the session's control draws one. The
 * session's bar is in its planet's hue (almanac.css), the Sun's for no habit.
 * `Breathers` beside the caption shows or hides the breathers' rows: the
 * choice is this browser's (`localStorage`), never the save's.
 */
import { signal } from '@preact/signals';
import { wholeMinutes as minutes } from './format';
import { Cup } from './sessionArt';
import { PLANET_SYMBOL, type AlmanacHabit, type AlmanacRow, type Planet } from '../engine/engine';

/** A row's mark: its planet's symbol, written by the stylesheet so the cell's words stay the habit's alone; empty, its place kept, where the words already write it (`No habit · ☉`). */
const PlanetMark = ({ planet }: { planet: Planet | undefined }) => <i class="row-mark" data-symbol={planet && PLANET_SYMBOL[planet]} aria-hidden="true" />;

const KEY = 'mindhive:history-breathers';

/** Reads the browser's choice, shown unless it was hidden; a browser that keeps nothing shows them. */
function readShown(): boolean {
  try {
    return globalThis.localStorage?.getItem(KEY) !== 'hidden';
  } catch {
    return true;
  }
}

/** Whether the history shows the breathers' rows, kept across reloads in this browser. */
export const breathersShown = signal(readShown());

function setShown(shown: boolean): void {
  breathersShown.value = shown;
  try {
    globalThis.localStorage?.setItem(KEY, shown ? 'shown' : 'hidden');
  } catch {
    // A browser that keeps nothing still toggles for the page's life.
  }
}

export function History({ rows: all, habits }: { rows: readonly AlmanacRow[]; habits: readonly AlmanacHabit[] }) {
  const shown = breathersShown.value;
  const rows = shown ? all : all.filter((r) => r.kind === 'session');
  const hasBreathers = all.some((r) => r.kind !== 'session');
  const planetOf = new Map(habits.map((h) => [h.name, h.planet] as const));
  const longest = Math.max(0, ...rows.filter((r) => r.kind === 'session').map((r) => r.seconds));
  return (
    <section class="log" aria-labelledby="almanac-history">
      <div class="log-head">
        <h3 id="almanac-history">History</h3>
        {hasBreathers && (
          <button type="button" class="quiet breathers-toggle" aria-pressed={shown} onClick={() => setShown(!shown)}>
            <Cup />
            Breathers
          </button>
        )}
      </div>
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
            // No habit's time is the Sun's (`No habit · ☉`): its bar in the Sun's hue, its mark's place empty, as its words write the ☉.
            const hue = r.kind === 'session' ? (planet ?? 'Sun') : undefined;
            return (
              <tr key={`${r.at}-${i}`} class={[first ? 'day-start' : '', r.kind === 'session' ? '' : 'breather'].filter(Boolean).join(' ') || undefined}>
                <td class={first ? undefined : 'again'}>{r.day}</td>
                <td>
                  {r.kind === 'session' ? <PlanetMark planet={planet} /> : <Cup />}
                  {r.kind === 'session' ? (r.habit ?? `No habit · ${PLANET_SYMBOL.Sun}`) : 'Breather'}
                </td>
                <td>
                  {r.kind === 'session' && <i class="time-bar" aria-hidden="true" data-planet={hue} style={{ width: `${longest > 0 ? Math.round((r.seconds / longest) * 300) / 100 : 0}rem` }} />}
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
