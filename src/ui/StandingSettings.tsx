import type { GameState, Tithe } from '../engine/engine';
import { AutoSwarmControl } from './AutoSwarm';
import { TitheControl } from './TitheControl';

export interface StandingSettingsProps {
  state: GameState;
  /** Which settings the game has disclosed: the tithe while a target exists, auto-buy from Citrinitas, auto-swarm from Rubedo. */
  shows: { tithe: boolean; autoBuy: boolean; autoSwarm: boolean };
  /** Whether the settings act now: in tending with nothing owed. Otherwise they are drawn disabled and send nothing. */
  acting: boolean;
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
 * `Auto-swarm at N jelly` from Rubedo. In focus, a breather or with a report
 * owed they are drawn disabled, as every control that sets is.
 */
export function StandingSettings({ state, shows, acting, onTithe, onAutoBuy, onAutoSwarm }: StandingSettingsProps) {
  const tithe = shows.tithe && state.hive.target !== null;
  if (!tithe && !shows.autoBuy && !shows.autoSwarm) return null;
  return (
    <div class="standing" aria-label="Standing settings">
      {tithe && (
        <p class="setting">
          <span class="name">Tithe</span> · <TitheControl tithe={state.tithe} disabled={!acting} onTithe={onTithe} />
        </p>
      )}
      {shows.autoBuy && (
        <p class="setting">
          <button type="button" data-auto-buy aria-pressed={state.autoBuy} aria-disabled={acting ? undefined : true} onClick={() => acting && onAutoBuy(!state.autoBuy)}>
            {`Auto-buy · ${state.autoBuy ? 'on' : 'off'}`}
          </button>
        </p>
      )}
      {shows.autoSwarm && (
        <p class="setting">
          <AutoSwarmControl state={state} disabled={!acting} onOpen={onAutoSwarm} />
        </p>
      )}
    </div>
  );
}
