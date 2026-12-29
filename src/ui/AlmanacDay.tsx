/**
 * One day of the Almanac (spec 03, Almanac; #659), today unless another is
 * pressed on the calendar: its focus, its strip (`DayStrip.tsx`), and its
 * sessions as a ruled ledger, each when it began, its planet's symbol and
 * name, its habit, and a bar of its time in the planet's hue against the
 * day's longest. A press on a session's habit, or on
 * `Add habit` where it has none, sets, changes or clears it. What runs now
 * and time away not yet answered stand last. The breathers are on the strip,
 * and in the ledger once `Breathers` is pressed: the choice is this
 * browser's (`localStorage`), never the save's.
 */
import { signal } from '@preact/signals';
import { dayName } from './calendar';
import { DayStrip } from './DayStrip';
import { span, wholeMinutes as minutes } from './format';
import { localClock } from './host';
import { Cup } from './sessionArt';
import { dayView, habitsUnder, PLANET_SYMBOL, type Action, type AlmanacRow, type DayBlock, type GameState, type LocalDay, type Planet } from '../engine/engine';

const KEY = 'mindhive:history-breathers';

/** Reads the browser's choice, hidden unless they were shown. */
function readShown(): boolean {
  try {
    return globalThis.localStorage?.getItem(KEY) === 'shown';
  } catch {
    return false;
  }
}

/** Whether the ledger shows the breathers' rows, kept across reloads in this browser. */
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
  const when = `${localClock(row.start)}, ${row.planet}`;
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

/** What stands before a row's words: its planet's symbol, or a cup. */
const Mark = ({ planet }: { planet: Planet | null }) => (planet === null ? <Cup /> : <i class="row-mark" data-symbol={PLANET_SYMBOL[planet]} aria-hidden="true" />);

/** What the history does not hold yet, as a row: the session or breather running now, or time away not yet answered. */
function Unended({ block: b }: { block: Extract<DayBlock, { kind: 'running' | 'held' }> }) {
  const mins = `${minutes((b.end - b.start) / 1000)} min`;
  return (
    <tr data-kind={b.kind} class={b.kind === 'running' && b.planet === null ? 'breather' : undefined}>
      <td>{localClock(b.start)}</td>
      <td>
        {b.kind === 'held' ? (
          'Away, not yet answered'
        ) : (
          <>
            <Mark planet={b.planet} />
            {b.planet ?? 'Breather'}
            {b.habit !== null && <span class="running-habit">{b.habit}</span>}
          </>
        )}
      </td>
      <td>{b.kind === 'running' ? `${mins} so far` : mins}</td>
    </tr>
  );
}

export interface DayProps extends Omit<LabelProps, 'row'> {
  /** The day shown, and today. */
  day: string;
  today: string;
  /** The whole history. */
  rows: readonly AlmanacRow[];
  localDay: LocalDay;
}

export function Day({ day, today, rows: all, state, dispatch, now, localDay }: DayProps) {
  const own = all.filter((r) => r.day === day);
  const sessions = own.filter((r) => r.kind === 'session');
  const rows = breathersShown.value ? own : sessions;
  const view = dayView(state, localDay, day);
  const unended = view.blocks.filter((b) => b.kind === 'running' || b.kind === 'held');
  const longest = Math.max(0, ...sessions.map((r) => r.seconds));
  const credited = sessions.reduce((n, r) => n + r.credited, 0);
  return (
    <section class="log" aria-labelledby="almanac-day">
      <div class="page-head">
        <h3 id="almanac-day">{day === today ? 'Today' : dayName(day, today)}</h3>
        <span class="fact">{`${span(credited)} · ${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'}`}</span>
        {all.some((r) => r.kind !== 'session') && (
          <button type="button" class="quiet breathers-toggle" aria-pressed={breathersShown.value} onClick={() => setShown(!breathersShown.value)}>
            <Cup />
            Breathers
          </button>
        )}
      </div>
      {view.blocks.length > 0 && <DayStrip day={view} />}
      {rows.length + unended.length === 0 ? (
        <p class="fact">No sessions</p>
      ) : (
        <table class="history" aria-labelledby="almanac-day">
          <thead class="visually-hidden">
            <tr>
              <th scope="col">Began</th>
              <th scope="col">Planet</th>
              <th scope="col">Time</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.entry} class={r.kind === 'session' ? undefined : 'breather'}>
                <td>{localClock(r.start)}</td>
                <td>
                  <Mark planet={r.planet} />
                  {r.planet ?? 'Breather'}
                  {r.planet !== null && <Label row={r} state={state} dispatch={dispatch} now={now} />}
                </td>
                <td>
                  {r.kind === 'session' && <i class="time-bar" aria-hidden="true" data-planet={r.planet} style={{ width: `${longest > 0 ? Math.round((r.seconds / longest) * 400) / 100 : 0}rem` }} />}
                  {`${minutes(r.seconds)} min`}
                </td>
              </tr>
            ))}
            {unended.map((b) => (
              <Unended key={b.kind} block={b} />
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
