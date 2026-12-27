/**
 * The planet the planned session feeds, on the sheet that begins it (spec
 * 09, The panel; #477): its habit's, or ☉ with no habit. The
 * same five lines for every planet, so choosing another habit moves nothing:
 *
 *   Its name      and at the right its building with the levels raised and
 *                 the free ones, as its row reads them (`Nursery 2 + 3`).
 *   Its myth      one line of it, and on the next line the practices it
 *                 suits (`planetLines.ts`).
 *   Strengthens   what the session does while it runs: the planet's free
 *                 levels count half again in a session of its own habit.
 *   Free level    the way to the next one, in credited hours, on a bar with
 *                 this session's part of it drawn past what is there.
 *
 * A planet whose building the hive can't raise yet says that its free levels
 * wait. Pure but for what the engine reads.
 */
import { buildingOf, buildingsHere, leverReadout, levelProgress, PLANET_SYMBOL, type GameState, type Planet } from '../engine/engine';
import { capitalise, levelWords } from './words';
import { PLANET_LINES } from './planetLines';

export interface PlannedPlanetProps {
  state: GameState;
  planet: Planet;
  /** Whether the session is on a habit of the planet's own; ☉ is fed with none. */
  habit: boolean;
  /** The planned length in minutes; null for an untimed session, or for a length that does not read. */
  minutes: number | null;
}

/** Hours to a tenth, a whole number bare: `3`, `1.5`. */
const hours = (h: number): string => String(Math.round(h * 10) / 10);

/** What the session strengthens while it runs. */
function strengthens(state: GameState, planet: Planet, habit: boolean): string {
  const row = leverReadout(state).find((r) => r.planet === planet);
  if (row === undefined) return 'nothing yet: its building comes on a later shell';
  if (!habit) return 'nothing, without a habit';
  if (row.free === 0) return `${row.makes}, once it gives a free level`;
  if (row.level === 0) return `${row.makes}, once the ${capitalise(row.kind)} is raised`;
  return `${row.makes}: the ${capitalise(row.kind)} works at ${levelWords({ ...row, own: true })}`;
}

export function PlannedPlanet({ state, planet, habit, minutes }: PlannedPlanetProps) {
  const { level, hours: done, next, share } = levelProgress(state, planet);
  // Its building, where the hive may raise it: the Chandlery waits for a shell that sends surges.
  const kind = buildingsHere(state).find((k) => k === buildingOf(planet)) ?? null;
  const line = PLANET_LINES[planet];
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
      <p class="myth">{line.myth}</p>
      <p class="suits">
        <span class="name">Suits</span>
        <span class="visually-hidden"> · </span>
        <span>{line.suits}</span>
      </p>
      <p class="strengthens">
        <span class="name">Strengthens</span>
        <span class="visually-hidden"> · </span>
        <span>{strengthens(state, planet, habit)}</span>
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
