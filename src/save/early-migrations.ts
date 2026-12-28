/** The save's migrations from versions 4 and 6, split from `migrations.ts` for its length. */
import { groundOf, heartOf, layOut, shellById } from '../engine/engine';
import { isPlain } from './shape';

/** Lilith, the only shell those versions had. */
const LILITH = shellById('lilith');

/**
 * A version 6 state with spec 04's fields: the default orders (35% soldiers,
 * push `wide`, no rally marker), and a soldier brood of the floor of 35% of the whole bees, so the castes
 * read exactly as they did (soldiers the floor of it, workers the rest);
 * the default plan `comb · fort · comb` at its first kind, no buildings,
 * nothing deployed or lost, and a return report's start kept reading nothing
 * deployed or lost.
 */
export function withOrders(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.hive)) return state;
  const brood = state.hive.brood;
  const soldierBrood = typeof brood === 'number' ? Math.floor(Math.floor(brood) * 0.35) : brood;
  const none = () => ({ comb: 0, fort: 0 });
  const start = (from: unknown): unknown => (isPlain(from) ? { ...from, deployed: none(), buildingsLost: none() } : from);
  return {
    ...state,
    orders: { soldiers: 35, push: 'wide', rally: null },
    buildings: {},
    buildPlan: { kinds: ['comb', 'fort', 'comb'], next: 0 },
    hive: { ...state.hive, soldierBrood, deployed: none(), buildingsLost: none() },
    session: isPlain(state.session) ? { ...state.session, from: start(state.session.from) } : state.session,
    report: isPlain(state.report) ? { ...state.report, from: start(state.report.from) } : state.report,
  };
}

/**
 * A version 4 state with the return report's fields: the hive's ground
 * beyond its starting ground counted as taken, none lost, Lilith's fall at
 * the step played if she has fallen, and no start kept for the session (so a
 * report shows its header and its breather banked only).
 */
export function withReportCounts(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.hive) || !isPlain(state.map) || !isPlain(state.map.cells) || !isPlain(state.session)) return state;
  const cells = state.map.cells;
  const sideOf = (key: string): unknown => (isPlain(cells[key]) ? cells[key].side : undefined);
  const lilith = groundOf(LILITH, cells);
  const start = typeof state.map.seed === 'number' ? Object.values(layOut(state.map.seed, lilith).cells).filter((c) => c.side === 'hive').length : 0;
  const ground = Object.keys(cells).filter((key) => sideOf(key) === 'hive').length;
  const fellAt = sideOf(heartOf(lilith)) === 'hive' ? state.hive.played : null;
  return {
    ...state,
    hive: { ...state.hive, cellsTaken: Math.max(0, ground - start), cellsLost: 0, fellAt },
    session: { ...state.session, from: null },
  };
}
