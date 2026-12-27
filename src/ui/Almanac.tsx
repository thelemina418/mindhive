import { Stats } from './AlmanacStats';
import { History } from './AlmanacHistory';
import { Planets } from './AlmanacPlanets';
import { almanac, type Action, type GameState, type LocalDay } from '../engine/engine';

export interface AlmanacViewProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  localDay: LocalDay;
}

/**
 * The Almanac (spec 03; spec 10, part 1): the focus time as a whole, then by
 * planet, each with its days, its intention and its habits inside; then the
 * history of sessions and breathers, where a session's label is set. A
 * planning view only: nothing here touches the hive.
 */
export function AlmanacView({ state, dispatch, now, localDay }: AlmanacViewProps) {
  const a = almanac(state, localDay);
  return (
    <div class="almanac-body">
      <div class="almanac-main">
        <Stats stats={a.stats} state={state} localDay={localDay} />
        <Planets planets={a.planets} state={state} dispatch={dispatch} now={now} />
      </div>
      {a.history.length > 0 && <History rows={a.history} state={state} dispatch={dispatch} now={now} />}
    </div>
  );
}
