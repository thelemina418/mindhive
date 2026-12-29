/**
 * A planet's page in the Almanac (spec 10, part 1; #659), under the comb once
 * its cell is pressed: its level and the way to the next, its focus time, its
 * 30 days, its intention with today against it, and its time by habit, each
 * habit with a menu to rename, move or archive it, a new one's name, and those
 * archived. Only focus given to a planet is its time here: ☉'s is its own,
 * not all of it, though its level is from all.
 */
import { signal } from '@preact/signals';
import { toNext } from './AlmanacComb';
import { shownPlanet } from './almanacPlace';
import { isIntention, levelOf, nameTaken, PLANET_SYMBOL, PLANETS, showsPlanets, type Action, type AlmanacLabel, type AlmanacPlanet, type GameState, type Habit, type Planet } from '../engine/engine';
import { Figures, FocusBar, Strip, sum, Symbol } from './AlmanacStats';
import { span } from './format';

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

interface Sends {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/** The new habit's name as typed, and the planet whose page it is typed on. UI state, never saved. */
const newHabit = signal<{ planet: Planet; name: string } | null>(null);

/** A new habit under `planet`: its name, then Create. A taken name is kept, with why beside it. */
function NewHabit({ planet, state, dispatch, now }: Sends & { planet: Planet }) {
  const typed = newHabit.value?.planet === planet ? newHabit.value.name : '';
  const name = typed.trim();
  const taken = nameTaken(state, name);
  const create = () => {
    if (!name || taken) return;
    dispatch({ type: 'createHabit', name, planet, at: now() });
    newHabit.value = null;
  };
  return (
    <div class="new-habit-row">
      <input
        type="text"
        placeholder="New habit"
        aria-label={`New habit under ${planet}`}
        maxLength={40}
        value={typed}
        onInput={(e) => (newHabit.value = { planet, name: valueOf(e) })}
        onKeyDown={(e) => {
          if (e.key === 'Enter') create();
        }}
      />
      <button type="button" class="quiet" disabled={!name || taken} onClick={create}>
        Create
      </button>
      {taken && <span class="refusal">A habit already has that name</span>}
    </div>
  );
}

/** A habit's menu, folded beside its time: its name, its planet, and Archive. */
function HabitMenu({ habit: h, dispatch, now }: Omit<Sends, 'state'> & { habit: Habit }) {
  return (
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
        {/* It moves at once, and the time already focused stays where it is. */}
        <select aria-label={`${h.name} planet`} value={h.planet} onChange={(e) => dispatch({ type: 'moveHabit', habit: h.id, planet: valueOf(e) as Planet, at: now() })}>
          {PLANETS.map((p) => (
            <option key={p} value={p} selected={p === h.planet}>{`${PLANET_SYMBOL[p]} ${p}`}</option>
          ))}
        </select>
        <button type="button" class="quiet" onClick={() => dispatch({ type: 'archiveHabit', habit: h.id, at: now() })}>
          Archive
        </button>
      </div>
    </details>
  );
}

/** One line of a planet's time by habit. A habit it holds no longer, and the sessions with none, have their time alone. */
function LabelLine({ label: l, state, dispatch, now }: Sends & { label: AlmanacLabel }) {
  const habit = l.offered ? state.habits.find((h) => h.id === l.id) : undefined;
  return (
    <li>
      <span class={l.name === null ? 'habit-name none' : 'habit-name'}>{l.name ?? 'No habit'}</span>
      <span class="habit-time">{span(l.total)}</span>
      {habit && <HabitMenu habit={habit} dispatch={dispatch} now={now} />}
    </li>
  );
}

/** The planet's archived habits, folded away: each keeps the sessions it labels, and comes back with Restore. */
function Archived({ planet, state, dispatch, now }: Sends & { planet: Planet }) {
  const archived = state.habits.filter((h) => h.archived && h.planet === planet);
  if (archived.length === 0) return null;
  return (
    <details class="archived">
      <summary>Archived habits</summary>
      <ul>
        {archived.map((h) => (
          <li key={h.id}>
            <span>{h.name}</span>
            <button type="button" class="quiet" aria-label={`Restore ${h.name}`} onClick={() => dispatch({ type: 'restoreHabit', habit: h.id, at: now() })}>
              Restore
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** Closes the page, the keys back on the cell that opened it. */
function close(planet: Planet) {
  shownPlanet.value = null;
  document.querySelector<SVGElement>(`.comb-cell[data-planet="${planet}"]`)?.focus();
}

export function PlanetPage({ planet: p, ...sends }: Sends & { planet: AlmanacPlanet }) {
  const { state, dispatch, now } = sends;
  const id = `intention-${p.planet}`;
  return (
    <section class="planet-page" aria-labelledby="almanac-planet">
      <div class="page-head">
        <h3 id="almanac-planet">
          <Symbol planet={p.planet} /> {p.planet}
        </h3>
        {showsPlanets(state) && <span class="fact">{`level ${levelOf(state, p.planet)} · ${toNext(state, p.planet)}${p.planet === 'Sun' ? ' · from all focus' : ''}`}</span>}
        <button type="button" class="page-close" onClick={() => close(p.planet)}>
          Close
        </button>
      </div>
      <Figures
        figures={[
          ['All time', span(p.total)],
          ['7 days', span(sum(p.last7))],
          ['Today', span(p.today)],
        ]}
      />
      {p.total > 0 && <Strip planet={p.planet} last7={p.last7} days={p.days} toCome={p.toCome} />}
      <div class="planet-field">
        <label class="label" for={id}>
          Intention
        </label>
        <span class="control">
          <input
            id={id}
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            aria-label={`${p.planet} intention, minutes a day`}
            value={editing(id) ? undefined : (p.intention ?? '')}
            // Commits as typed, each whole number from 1 to 1440; an empty field clears the intention.
            onInput={(e) => {
              const typed = typedIntention(valueOf(e));
              if (typed !== undefined) dispatch({ type: 'setIntention', planet: p.planet, minutes: typed, at: now() });
            }}
          />
          <span>min a day</span>
        </span>
        {p.intention !== null && <FocusBar share={p.today / (p.intention * 60)} planet={p.planet} over={p.today >= p.intention * 60} />}
      </div>
      <h4 class="label">Habits</h4>
      {p.labels.length > 0 && (
        <ul class="habits" aria-label={`${p.planet} habits`}>
          {p.labels.map((l) => (
            <LabelLine key={l.id ?? ''} label={l} {...sends} />
          ))}
        </ul>
      )}
      <NewHabit planet={p.planet} {...sends} />
      <Archived planet={p.planet} {...sends} />
    </section>
  );
}
