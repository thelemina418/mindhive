import { advance, honeyRate, initialState, strengthReadout, strikePerSoldier, type GameState } from './engine';

/** A new Lilith attempt (seed 5) with every walled cell short of wax, two scaffolded walls and one of them full, so its workers lay from the first second. */
export function shortOfWax(): GameState {
  const s = initialState(5, 'lilith');
  return { ...s, walls: Object.fromEntries(Object.keys(s.walls).map((k) => [k, { wax: 100, scaffolds: 2 }])) };
}

/** The wax on every cell of `state`, added up. */
const waxIn = (state: GameState): number => Object.values(state.walls).reduce((n, w) => n + w.wax, 0);

/** What `state` lays and makes: the wax a second the strength panel reads, the wax a played second lays, the honey rate and each soldier's strike. */
export function laying(state: GameState): { read: number; played: number; honey: number; strike: number } {
  return {
    read: strengthReadout(state).kinds.find((k) => k.kind === 'waxProcessing')!.before,
    played: waxIn(advance(state, 1, 'focus')) - waxIn(state),
    honey: honeyRate(state).toNumber(),
    strike: strikePerSoldier(state),
  };
}
