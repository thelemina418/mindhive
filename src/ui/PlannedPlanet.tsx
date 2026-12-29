/**
 * The planet the planned session is given to, on the session planner (spec
 * 10, part 1; #477). What it means first, then what it strengthens; the same
 * lines for every planet, so choosing another moves nothing:
 *
 *   Its name      and at the right its building with the levels raised and
 *                 the free ones, as its row reads them (`Nursery 2 + 3`).
 *   Its myth      one line of it (`planetLines.ts`).
 *   Its own line  the player's words for what it means, or while there are
 *                 none the practices it suits. Edited in its place: Enter or
 *                 leaving the field keeps it, Esc lets it be, and an empty
 *                 one brings `Suits` back.
 *   Strengthens   what the session does while it runs: the planet's free
 *                 levels count half again in a session given to it.
 *   Free level    the way to the next one, in credited hours, on a bar with
 *                 this session's part of it drawn past what is there.
 *
 * A planet whose building the hive can't raise yet says that its free levels
 * wait. Pure but for what the engine reads.
 */
import type { Signal } from '@preact/signals';
import { buildingOf, buildingsHere, leverReadout, levelProgress, OWN_LINE_MOST, PLANET_SYMBOL, type GameState, type Planet } from '../engine/engine';
import { capitalise, levelWords } from './words';
import { PLANET_LINES } from './planetLines';

export interface PlannedPlanetProps {
  state: GameState;
  planet: Planet;
  /** The planned length in minutes; null for an untimed session, or for a length that does not read. */
  minutes: number | null;
  /** The own line as it is being written, or null while it is read. */
  writing: Signal<string | null>;
  /** Keeps `line` as the planet's own; an empty one clears it. */
  onOwn: (line: string) => void;
}

/** Hours to a tenth, a whole number bare: `3`, `1.5`. */
const hours = (h: number): string => String(Math.round(h * 10) / 10);

/** What the session strengthens while it runs. */
function strengthens(state: GameState, planet: Planet): string {
  const row = leverReadout(state).find((r) => r.planet === planet);
  if (row === undefined) return 'nothing yet: its building comes in a later hollow';
  if (row.free === 0) return `${row.makes}, once it gives a free level`;
  if (row.level === 0) return `${row.makes}, once the ${capitalise(row.kind)} is raised`;
  return `${row.makes}: the ${capitalise(row.kind)} works at ${levelWords({ ...row, own: true })}`;
}

export function PlannedPlanet({ state, planet, minutes, writing, onOwn }: PlannedPlanetProps) {
  const { level, hours: done, next, share } = levelProgress(state, planet);
  // Its building, where the hive may raise it: the Chandlery waits for a shell that sends surges.
  const kind = buildingsHere(state).find((k) => k === buildingOf(planet)) ?? null;
  // `share` is of the way from this level to the next: the bar's whole is that way.
  const whole = (next - done) / (1 - share);
  const after = done + (minutes ?? 0) / 60;
  const pc = (h: number): string => `${(100 * Math.max(0, Math.min(1, 1 - (next - h) / whole))).toFixed(1)}%`;
  const reaches = after >= next - 1e-9;
  return (
    <section class="planned-planet" aria-label="Planet">
      <p class="who">
        <b class="planet-name">
          <span class="planet" aria-hidden="true">
            {PLANET_SYMBOL[planet]}
          </span>
          {planet}
        </b>
        <span class="visually-hidden"> · </span>
        <span class="building">
          {kind === null ? (
            level === 0 ? 'no free level yet' : level === 1 ? '1 free level waits' : `${level} free levels wait`
          ) : (
            <>
              {capitalise(kind)} <b>{levelWords({ level: state.buildings[kind].level, free: level, own: false })}</b>
            </>
          )}
        </span>
      </p>
      <p class="myth">{PLANET_LINES[planet].myth}</p>
      <OwnLine state={state} planet={planet} writing={writing} onOwn={onOwn} />
      <p class="strengthens">
        <span class="name">Strengthens</span>
        <span class="visually-hidden"> · </span>
        <span>{strengthens(state, planet)}</span>
      </p>
      <p class="way">
        <span class="name">Free level {level + 1}</span>
        <span class="visually-hidden"> · </span>
        <span class="hours">
          <span class="meter" aria-hidden="true">
            <i class="ahead" style={{ width: pc(after) }} />
            <i class="done" style={{ width: pc(done) }} />
          </span>
          <span>
            <b>{`${hours(done)} / ${hours(next)} h`}</b>
            {reaches && ' · in this session'}
          </span>
        </span>
      </p>
    </section>
  );
}

/** What the planet means: the player's own line or what it suits, with its control at the right; or the line being written, in its place. */
function OwnLine({ state, planet, writing, onOwn }: Omit<PlannedPlanetProps, 'minutes'>) {
  const own = state.ownLines[planet];
  if (writing.value !== null) {
    const keep = () => {
      // Esc has already let it be.
      if (writing.value === null) return;
      onOwn(writing.value);
      writing.value = null;
    };
    return (
      <p class="suits writing">
        <label class="name" for="own-line">
          Means
        </label>
        <input
          id="own-line"
          name="own"
          type="text"
          maxLength={OWN_LINE_MOST}
          placeholder={PLANET_LINES[planet].suits}
          aria-label={`What ${planet} means to you`}
          value={writing.value}
          ref={(el) => {
            if (el && el.dataset.met === undefined) {
              el.dataset.met = '';
              el.focus();
            }
          }}
          onInput={(e) => (writing.value = (e.currentTarget as HTMLInputElement).value)}
          onBlur={keep}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            // Enter keeps the line; it doesn't begin the session, as it does in the other fields.
            e.preventDefault();
            e.stopPropagation();
            keep();
          }}
        />
      </p>
    );
  }
  return (
    <p class="suits">
      <span class="name">{own === undefined ? 'Suits' : 'Means'}</span>
      <span class="visually-hidden"> · </span>
      <span class="own">
        <span>{own ?? PLANET_LINES[planet].suits}</span>
        <button type="button" class="quiet" aria-label={own === undefined ? `Write what ${planet} means to you` : `Edit what ${planet} means to you`} onClick={() => (writing.value = own ?? '')}>
          {own === undefined ? 'Write your own' : 'Edit'}
        </button>
      </span>
    </p>
  );
}
