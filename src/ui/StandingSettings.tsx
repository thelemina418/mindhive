import { permits, type GameState, type Tithe } from '../engine/engine';
import { AutoSwarmControl } from './AutoSwarm';
import { TitheControl } from './TitheControl';

export interface StandingSettingsProps {
  state: GameState;
  /** Which settings the game has disclosed: the tithe while a target exists, auto-buy from Citrinitas, auto-swarm from Rubedo. */
  shows: { tithe: boolean; autoBuy: boolean; autoSwarm: boolean };
  /** Sets the tithe. */
  onTithe: (tithe: Tithe) => void;
  /** Turns auto-buy on or off. */
  onAutoBuy: (on: boolean) => void;
  /** Opens the Inspector on auto-swarm. */
  onAutoSwarm: () => void;
}

/**
 * The standing settings (spec 13) at the head of the side column, under the
 * Inspector: one line each, shown as the game discloses it. `Tithe · Light
 * Even Heavy` while a target exists, `Auto-buy · on` from Citrinitas and
 * `Auto-swarm at N jelly` from Rubedo. Each asks the engine whether its own
 * setting would be taken now: in focus, a breather or with a report owed
 * they are drawn disabled and send nothing.
 */
export function StandingSettings({ state, shows, onTithe, onAutoBuy, onAutoSwarm }: StandingSettingsProps) {
  const tithe = shows.tithe && state.hive.target !== null;
  if (!tithe && !shows.autoBuy && !shows.autoSwarm) return null;
  const tithing = permits(state, { type: 'setTithe', tithe: state.tithe }) === true;
  const autoBuying = permits(state, { type: 'setAutoBuy', on: !state.autoBuy }) === true;
  const autoSwarming = permits(state, { type: 'setAutoSwarm', setting: state.autoSwarm }) === true;
  return (
    <div class="standing" aria-label="Standing settings">
      {tithe && (
        <p class="setting">
          <span class="name">Tithe</span> · <TitheControl tithe={state.tithe} disabled={!tithing} onTithe={onTithe} />
        </p>
      )}
      {shows.autoBuy && (
        <p class="setting">
          <button type="button" data-auto-buy aria-pressed={state.autoBuy} aria-disabled={autoBuying ? undefined : true} onClick={() => autoBuying && onAutoBuy(!state.autoBuy)}>
            {`Auto-buy · ${state.autoBuy ? 'on' : 'off'}`}
          </button>
        </p>
      )}
      {shows.autoSwarm && (
        <p class="setting">
          <AutoSwarmControl state={state} disabled={!autoSwarming} onOpen={onAutoSwarm} />
        </p>
      )}
    </div>
  );
}
