import { fmt } from '../engine/num';
import { span, wholeMinutes as minutes } from './format';
import { signal } from '@preact/signals';
import { DayView, showDay, shownDay } from './DayView';
import { almanac, attunablePlanets, isIntention, mayRestore, nameTaken, PLANET_SYMBOL, practiceMayChange, type Action, type AlmanacDay, type AlmanacStats, type GameState, type LocalDay, type Planet } from '../engine/engine';


/** The value of the form control an event came from. */
const valueOf = (e: Event): string => (e.currentTarget as HTMLInputElement).value;

/**
 * Whether the field with `id` has the player's focus. The App re-renders every
 * frame; a field being typed into is left unbound (its value undefined), so a
 * frame never resets what the player has typed but not yet committed.
 */
const editing = (id: string): boolean => typeof document === 'object' && document.activeElement?.id === id;

/** The intention typed as `text`: null for an empty field, a valid whole number of minutes, else undefined (not committed). */
function typedIntention(text: string): number | null | undefined {
  const t = text.trim();
  if (!t) return null;
  return /^\d+$/.test(t) && isIntention(Number(t)) ? Number(t) : undefined;
}

export interface AlmanacViewProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  localDay: LocalDay;
}

/**
 * The New habit row's draft: the name typed and the planet chosen (null for
 * the first offered). UI state, never saved; cleared once the habit is made.
 */
const newHabit = signal<{ name: string; planet: Planet | null }>({ name: '', planet: null });

/**
 * The New habit row (spec 14): a name and a planet, then Create. Only the
 * planets that may take a habit now are offered (ADR 0011); with none, it
 * says the next bivouac frees one. An empty or taken name is not sent: a
 * taken one is kept, with why beside it.
 */
function NewHabit({ state, dispatch, now }: Pick<AlmanacViewProps, 'state' | 'dispatch' | 'now'>) {
  const planets = attunablePlanets(state);
  if (planets.length === 0) return <p class="readout new-habit-none">No planet takes a new habit until the bivouac.</p>;
  const draft = newHabit.value;
  const planet = draft.planet && planets.includes(draft.planet) ? draft.planet : planets[0]!;
  const name = draft.name.trim();
  const taken = nameTaken(state, name);
  const create = () => {
    if (!name || taken) return;
    dispatch({ type: 'createHabit', name, planet, at: now() });
    newHabit.value = { name: '', planet: null };
  };
  return (
    <div class="new-habit-row">
      <span class="label">New habit</span>
      <input
        type="text"
        placeholder="Name"
        aria-label="New habit name"
        value={draft.name}
        onInput={(e) => (newHabit.value = { ...newHabit.value, name: valueOf(e) })}
        onKeyDown={(e) => {
          if (e.key === 'Enter') create();
        }}
      />
      <select aria-label="New habit planet" value={planet} onChange={(e) => (newHabit.value = { ...newHabit.value, planet: valueOf(e) as Planet })}>
        {planets.map((p) => (
          <option key={p} value={p} selected={p === planet}>{`${PLANET_SYMBOL[p]} ${p}`}</option>
        ))}
      </select>
      <button type="button" class="quiet" disabled={!name || taken} onClick={create}>
        Create
      </button>
      {taken && <span class="refusal">A habit already has that name</span>}
    </div>
  );
}

/** Sums seconds. */
const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);

/**
 * The last 30 days as one series of columns (the dataviz skill): a gold line
 * per day on a visible baseline, scaled to the fullest day, whose minutes label
 * the top; today drawn at full strength and named beneath. No element hue:
 * this is time, not qi. Each day is a button that opens it in the day view,
 * the day shown outlined. The history below is its table.
 */
function DaysChart({ days }: { days: readonly AlmanacDay[] }) {
  const most = Math.max(0, ...days.map((d) => d.seconds));
  const today = days.at(-1)?.seconds ?? 0;
  const last = days.length - 1;
  const shown = shownDay.value ?? days.at(-1)?.day;
  const label = `Focus per day, last 30 days. Most in a day: ${minutes(most)} min. Today: ${minutes(today)} min.`;
  return (
    <figure class="chart">
      <figcaption class="label">Last 30 days</figcaption>
      <div class="chart-plot">
        <span class="chart-max" aria-hidden="true">{`${minutes(most)} min`}</span>
        <div class="chart-bars" role="group" aria-label={label}>
          {/* A day with no time is a short faint tick on the baseline, so the chart reads as days, not as stray rules. */}
          {days.map((d, i) => (
            <button
              key={d.day}
              type="button"
              class={d.day === shown ? 'chart-day shown' : 'chart-day'}
              aria-label={`${d.day}, ${minutes(d.seconds)} min`}
              aria-pressed={d.day === shown}
              onClick={() => showDay(i === last ? null : d.day)}
            >
              <i
                class={[i === last ? 'today' : '', d.seconds > 0 ? '' : 'empty'].filter(Boolean).join(' ') || undefined}
                style={d.seconds > 0 ? { height: `${Math.round((d.seconds / most) * 1000) / 10}%` } : undefined}
              />
            </button>
          ))}
        </div>
      </div>
      <div class="chart-axis" aria-hidden="true">
        <span>30 days ago</span>
        <span>today</span>
      </div>
    </figure>
  );
}

/** The focus time as a whole: the totals in labelled pairs, then the 30-day chart and the day view beneath it. */
function Stats({ stats, state, localDay }: { stats: AlmanacStats; state: GameState; localDay: LocalDay }) {
  const rows: [string, string][] = [
    ['All time', span(stats.total)],
    ['7 days', span(stats.week)],
    ['Today', span(stats.today)],
    ['Sessions', String(stats.sessions)],
    ['Longest', span(stats.longest)],
    ...stats.planets.map(({ planet, seconds }): [string, string] => [`${PLANET_SYMBOL[planet]} ${planet}`, span(seconds)]),
  ];
  return (
    <section class="stats" aria-labelledby="almanac-stats">
      <h3 id="almanac-stats">Focus</h3>
      <div class="stat-grid">
        {rows.map(([label, value]) => (
          <div key={label} class="stat">
            <span class="label">{label}</span>
            <span class="value">{value}</span>
          </div>
        ))}
      </div>
      <DaysChart days={stats.days} />
      <DayView state={state} localDay={localDay} />
    </section>
  );
}

/**
 * The Almanac (spec 03, spec 11): the focus time as a whole, then per habit one
 * line (its name, planet, total and today's time), its 7- and 30-day totals,
 * an optional daily intention and its planet, re-attuned only in the
 * bivouac; a New habit row; the archived habits folded away; then the history. A planning view only: nothing here touches the hive.
 */
export function AlmanacView({ state, dispatch, now, localDay }: AlmanacViewProps) {
  const a = almanac(state, localDay);
  // A habit's planet changes only in the bivouac (ADR 0011): to a planet that may take it.
  const reattunable = practiceMayChange(state);
  const planets = attunablePlanets(state);
  return (
    <div class="almanac-body">
      <div class="almanac-main">
        <Stats stats={a.stats} state={state} localDay={localDay} />
        <ul class="habits">
          {a.habits.map((h) => {
            // A planet holding a habit is never attunable, so its own is not offered twice.
            const choices = reattunable ? [h.planet, ...planets] : [h.planet];
            return (
              // A habit on a grid: its two readout lines across, then labelled rows with the values aligned in one column.
              <li key={h.id} class="habit">
                <div class="habit-line">
                  <p class="habit-head">
                    {/* The name renames inline: Enter or leaving the field saves it; the engine refuses an empty or taken name. */}
                    <input
                      id={`name-${h.id}`}
                      class="habit-name"
                      type="text"
                      aria-label={`${h.name} name`}
                      value={editing(`name-${h.id}`) ? undefined : h.name}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur();
                      }}
                      onBlur={(e) => {
                        const name = valueOf(e).trim();
                        // Once left, the field is bound again: a refused name goes back to the habit's own.
                        if (name !== h.name) dispatch({ type: 'renameHabit', habit: h.id, name, at: now() });
                      }}
                    />
                    {` · ${PLANET_SYMBOL[h.planet]} · ${span(h.total)} in all · `}
                    {h.intention === null ? `${minutes(h.today)} min today` : `${minutes(h.today)} / ${h.intention} min today`}
                  </p>
                  {/* The row menu: actions on the habit itself, folded beside its line. */}
                  <details class="row-menu">
                    <summary aria-label={`${h.name} menu`}>⋯</summary>
                    <button type="button" class="quiet" onClick={() => dispatch({ type: 'archiveHabit', habit: h.id, at: now() })}>
                      Archive
                    </button>
                  </details>
                </div>
                <p class="readout span">{`7 days · ${span(sum(h.last7))} · 30 days · ${span(sum(h.last30))}`}</p>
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
                    value={editing(`intention-${h.id}`) ? undefined : (h.intention ?? '')}
                    // Commits as typed, each whole number from 1 to 1440; an empty field clears the intention.
                    onInput={(e) => {
                      const typed = typedIntention(valueOf(e));
                      if (typed !== undefined) dispatch({ type: 'setIntention', habit: h.id, minutes: typed, at: now() });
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
                    disabled={!reattunable}
                    value={h.planet}
                    onChange={(e) => dispatch({ type: 'reattune', habit: h.id, planet: valueOf(e) as Planet, at: now() })}
                  >
                    {choices.map((p) => (
                      <option value={p} selected={p === h.planet}>{`${PLANET_SYMBOL[p]} ${p}`}</option>
                    ))}
                  </select>
                  {!reattunable && <span class="refusal">Re-attuned in the bivouac</span>}
                </span>
              </li>
            );
          })}
        </ul>
        <NewHabit state={state} dispatch={dispatch} now={now} />
        {a.archived.length > 0 && (
          // Archived habits, folded away: each keeps its history and planet time, and comes back with Restore.
          <details class="archived">
            <summary>Archived</summary>
            <ul>
              {a.archived.map((h) => (
                <li key={h.id}>
                  <span>{`${h.name} · ${PLANET_SYMBOL[h.planet]} · ${span(h.total)} in all`}</span>
                  <button
                    type="button"
                    class="quiet"
                    aria-label={`Restore ${h.name}`}
                    // Its planet must be free to take it: one that held a habit since the bivouac waits for the next.
                    disabled={!mayRestore(state, h.id)}
                    onClick={() => dispatch({ type: 'restoreHabit', habit: h.id, at: now() })}>
                    Restore
                  </button>
                  {!mayRestore(state, h.id) && <span class="refusal">{h.planet === 'Sun' ? ' ☉ takes no habit' : ` ${PLANET_SYMBOL[h.planet]} takes a habit again in the bivouac`}</span>}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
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
                  <td>{r.kind === 'session' ? (r.habit ?? `No habit · ${PLANET_SYMBOL.Sun}`) : r.kind === 'swarm' ? 'Swarm' : 'Breather'}</td>
                  <td>{r.kind === 'session' ? `${minutes(r.credited)} min` : '—'}</td>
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
