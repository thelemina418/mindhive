import { useLayoutEffect, useMemo } from 'preact/hooks';
import { Calendar } from './AlmanacCalendar';
import { Comb } from './AlmanacComb';
import { Day } from './AlmanacDay';
import { PlanetPage } from './AlmanacPlanet';
import { AllFocus } from './AlmanacStats';
import { leaveAlmanac, shownDay, shownPlanet } from './almanacPlace';
import { almanac, almanacNow, type Action, type GameState, type LocalDay } from '../engine/engine';

export interface AlmanacViewProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  localDay: LocalDay;
}

/**
 * The Almanac (spec 03; spec 10, part 1; #659): at the left the seven planets
 * as one comb, and under it all focus, or the planet pressed; at the right a
 * calendar, and under it one day, today unless another is pressed, where a
 * session's habit is set. A planning view only: nothing here touches the hive.
 */
export function AlmanacView({ state, dispatch, now, localDay }: AlmanacViewProps) {
  useLayoutEffect(() => leaveAlmanac, []);
  const today = localDay(almanacNow(state));
  // The clock moves every frame, and a history only grows: its sums are taken again only as something they are made of changes.
  const a = useMemo(() => almanac(state, localDay), [state.history, state.habits, state.intentions, today]);
  const day = shownDay.value ?? today;
  const planet = a.planets.find((p) => p.planet === shownPlanet.value);
  return (
    <div class="almanac-body">
      <section class="almanac-planets" aria-label="Planets">
        <Comb state={state} />
        {planet ? <PlanetPage key={planet.planet} planet={planet} state={state} dispatch={dispatch} now={now} /> : <AllFocus stats={a.stats} planets={a.planets} />}
      </section>
      <div class="almanac-days">
        <Calendar perDay={(planet ?? a.stats).perDay} planet={planet?.planet ?? null} first={a.stats.firstDay} today={today} day={day} />
        <Day day={day} today={today} rows={a.history} state={state} dispatch={dispatch} now={now} localDay={localDay} />
      </div>
    </div>
  );
}
