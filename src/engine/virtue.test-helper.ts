/** Test helper: a state with shells below a place fallen and planet time credited by hand, for the virtues and paths. */
import { defeatsBelow } from './climb.test-helper';
import type { GameState } from './engine';

/** `state` with every shell below `place` fallen once and `planetTime` credited: climbs and hours play reaches only over days. */
export const climbed = (state: GameState, place: number, planetTime: GameState['planetTime'] = {}): GameState => ({ ...state, planetTime, ladder: { ...state.ladder, defeats: defeatsBelow(place) } });
