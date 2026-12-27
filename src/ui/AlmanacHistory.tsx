/**
 * The Almanac's history (spec 03, Almanac) as a ruled ledger (#407, item 7):
 * a day's rows under one rule, its date written on the first and kept for a
 * screen reader on the rest; each session marked by its planet's symbol, named with its label, and
 * drawn as a honey bar against the longest session, beside its minutes; a
 * breather a cup, in soft ink, as the session's control draws one. The
 * session's bar is in its planet's hue (almanac.css). A press on a session's
 * label, or on `Add habit` where it has none, sets, changes or clears it.
 * `Breathers` beside the caption shows or hides the breathers' rows: the
 * choice is this browser's (`localStorage`), never the save's.
 */
import { signal } from '@preact/signals';
import { wholeMinutes as minutes } from './format';
import { Cup } from './sessionArt';
import { habitsUnder, PLANET_SYMBOL, type Action, type AlmanacRow, type GameState } from '../engine/engine';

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

/** The entry whose label is being chosen, or null; UI state, never saved. */
const labelling = signal<number | null>(null);

interface LabelProps {
  row: AlmanacRow;
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/** A session's label: its habit, a press on which opens the planet's habits in its place. Nothing where there is none to give it. */
function Label({ row, state, dispatch, now }: LabelProps) {
  const own = row.planet === null ? [] : habitsUnder(state, row.planet);
  if (row.label === null && own.length === 0) return null;
  const when = `${row.day}, ${row.planet}`;
  if (labelling.value !== row.entry) {
    return (
      <button type="button" class={row.label === null ? 'quiet add-label' : 'quiet'} aria-label={row.label === null ? `Add a habit to ${when}` : `${row.label.name}, change the habit of ${when}`} onClick={() => (labelling.value = row.entry)}>
        {row.label?.name ?? 'Add habit'}
      </button>
    );
  }
  const held = row.label?.id ?? '';
  // A habit moved or archived since is still this session's own, though it is offered to no other.
  const options = row.label !== null && !own.some((h) => h.id === held) ? [row.label, ...own] : own;
  return (
    <select
      aria-label={`Habit of ${when}`}
      value={held}
      ref={(el) => {
        if (el && el.dataset.met === undefined) {
          el.dataset.met = '';
          el.focus();
        }
      }}
      onChange={(e) => {
        const habit = (e.currentTarget as HTMLSelectElement).value || null;
        labelling.value = null;
        dispatch({ type: 'setLabel', entry: row.entry, habit, at: now() });
      }}
      onBlur={() => (labelling.value = null)}>
      <option value="" selected={held === ''}>
        No habit
      </option>
      {options.map((h) => (
        <option key={h.id} value={h.id} selected={h.id === held}>
          {h.name}
        </option>
      ))}
    </select>
  );
}

export function History({ rows: all, state, dispatch, now }: Omit<LabelProps, 'row'> & { rows: readonly AlmanacRow[] }) {
  const shown = breathersShown.value;
  const rows = shown ? all : all.filter((r) => r.kind === 'session');
  const hasBreathers = all.some((r) => r.kind !== 'session');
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
      {/* The log as a table: day, planet and habit at the left, time in a right-aligned tabular column. */}
      <table class="history" aria-label="History">
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Planet</th>
            <th scope="col">Time</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const first = i === 0 || rows[i - 1]!.day !== r.day;
            return (
              <tr key={r.entry} class={[first ? 'day-start' : '', r.kind === 'session' ? '' : 'breather'].filter(Boolean).join(' ') || undefined}>
                <td class={first ? undefined : 'again'}>{r.day}</td>
                <td>
                  {r.planet === null ? <Cup /> : <i class="row-mark" data-symbol={PLANET_SYMBOL[r.planet]} aria-hidden="true" />}
                  {r.planet ?? 'Breather'}
                  {r.planet !== null && <Label row={r} state={state} dispatch={dispatch} now={now} />}
                </td>
                <td>
                  {r.kind === 'session' && <i class="time-bar" aria-hidden="true" data-planet={r.planet} style={{ width: `${longest > 0 ? Math.round((r.seconds / longest) * 300) / 100 : 0}rem` }} />}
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
