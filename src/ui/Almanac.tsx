import { span, wholeMinutes as minutes } from './format';
import { signal } from '@preact/signals';
import { FocusBar, Stats, Strip, Symbol } from './AlmanacStats';
import { History } from './AlmanacHistory';
import { almanac, attunablePlanets, inBivouac, isIntention, mayReattune, mayRestore, nameTaken, PLANET_SYMBOL, PLANETS, type Action, type GameState, type LocalDay, type Planet } from '../engine/engine';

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
 * The New habit row: a name and a planet, then Create. Only the planets that
 * may take a habit now are offered (ADR 0011). An empty or taken name is not
 * sent: a taken one is kept, with why beside it.
 */
function NewHabit({ state, dispatch, now }: Pick<AlmanacViewProps, 'state' | 'dispatch' | 'now'>) {
  const planets = attunablePlanets(state);
  if (planets.length === 0) return <p class="readout new-habit-none">No planet is free for a new habit</p>;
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

/**
 * A habit's planet, to change: drawn in the bivouac only, where a habit may
 * be re-attuned (spec 06; ADR 0011). It offers the habit's own planet and the
 * planets holding no other habit, in Tree order. Planet time stays where it is.
 */
function Reattune({ habit, state, dispatch, now }: Pick<AlmanacViewProps, 'state' | 'dispatch' | 'now'> & { habit: { id: string; name: string; planet: Planet } }) {
  const planets = PLANETS.filter((p) => p === habit.planet || mayReattune(state, habit.id, p));
  return (
    <>
      <label class="label" for={`planet-${habit.id}`}>
        Planet
      </label>
      <span class="control">
        <select
          id={`planet-${habit.id}`}
          aria-label={`${habit.name} planet`}
          value={habit.planet}
          onChange={(e) => dispatch({ type: 'reattuneHabit', habit: habit.id, planet: valueOf(e) as Planet, at: now() })}>
          {planets.map((p) => (
            <option key={p} value={p} selected={p === habit.planet}>{`${PLANET_SYMBOL[p]} ${p}`}</option>
          ))}
        </select>
      </span>
    </>
  );
}

/**
 * The Almanac (spec 03): the focus time as a whole, then per habit its head
 * (`Writing · 40 / 60 min today`), its planet and total, its last 7 and 30
 * days as a bar strip and its optional daily intention; a New habit row; the
 * archived habits folded away; then the history of sessions and breathers.
 * A planning view only: nothing here touches the hive.
 */
export function AlmanacView({ state, dispatch, now, localDay }: AlmanacViewProps) {
  const a = almanac(state, localDay);
  const bivouac = inBivouac(state);
  return (
    <div class="almanac-body">
      <div class="almanac-main">
        <Stats stats={a.stats} state={state} localDay={localDay} />
        <h3 class="habits-head">Habits</h3>
        <ul class="habits">
          {a.habits.map((h) => {
            return (
              // A habit as a row of marks: its planet's symbol at the left as its mark; its line, today's time against its intention as a bar, its planet and total beside its 30 days, then its fields.
              <li key={h.id} class="habit">
                <span class="habit-mark" aria-hidden="true">
                  <Symbol planet={h.planet} />
                </span>
                <div class="habit-line">
                  {/* The head reads as spec 03 writes it: `Writing · 40 / 60 min today`, or today's time alone with no intention. */}
                  <p class="habit-head">
                    {h.intention === null ? `${h.name} · ${minutes(h.today)} min today` : `${h.name} · ${minutes(h.today)} / ${h.intention} min today`}
                  </p>
                  {/* The row menu: actions on the habit itself, folded beside its line. */}
                  <details class="row-menu">
                    <summary aria-label={`${h.name} menu`}>⋯</summary>
                    <div class="row-menu-body">
                      {/* Renaming: Enter or leaving the field saves it; the engine refuses an empty or taken name. */}
                      <input
                        id={`name-${h.id}`}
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
                      <button type="button" class="quiet" onClick={() => dispatch({ type: 'archiveHabit', habit: h.id, at: now() })}>
                        Archive
                      </button>
                    </div>
                  </details>
                </div>
                {/* Today against the intention, the head's numbers drawn: only where there is an intention to fill. */}
                {h.intention !== null && <FocusBar share={h.today / (h.intention * 60)} planet={h.planet} over={h.today >= h.intention * 60} />}
                <div class="habit-meta">
                  <p class="readout span">{`${h.planet} · ${span(h.total)} in all`}</p>
                  <Strip name={h.name} planet={h.planet} last7={h.last7} days={h.days} toCome={h.toCome} />
                </div>
                <div class="habit-fields">
                  {bivouac && <Reattune habit={h} state={state} dispatch={dispatch} now={now} />}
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
                </div>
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
                  {!mayRestore(state, h.id) && <span class="refusal">{` ${PLANET_SYMBOL[h.planet]} is not free`}</span>}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      {a.history.length > 0 && <History rows={a.history} habits={[...a.habits, ...a.archived]} />}
    </div>
  );
}
