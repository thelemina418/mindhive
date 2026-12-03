/**
 * Readings of an older save's state, shared by the migrations that bring it
 * up to date: what a v14 hive made and where its sanctums stood, a v18 state
 * at v19, and whether a hive targets a gated Supernals sanctum.
 */
import { FIRST_SEED, generateHive } from '../engine/engine';
import { add, ZERO, type Num } from '../engine/num';
import { encode, numOf } from './codec';
import { isPlain, type Plain } from './shape';

/** `nested` with `fields` added when it is a record; anything else (null, or malformed) passed on for the shape check. */
export const adding = (nested: unknown, fields: Plain): unknown => (isPlain(nested) ? { ...nested, ...fields } : nested);

/**
 * A v18 state with the fields v19 adds, each at what a v18 game held. The
 * Stone (#52): none gathered and no Stone made, and nothing filled by the
 * running session, the Spirit held in provisional time and in an owed report,
 * the running breather or the report shown. Auto-swarm (#55): off, with no
 * threshold set. The finale (#53): not seen. A later Rubedo ticket adds its
 * own fields here, top-level ones to `top` and nested ones beside the Stone's.
 */
export function atV19(state: Plain): Plain {
  const top: Plain = { stone: encode(ZERO), stonesMade: 0, autoSwarm: { on: false, threshold: null }, finaleSeen: false };
  const { session, honesty, breather, report } = state;
  return {
    ...state,
    ...top,
    session: isPlain(session) ? { ...session, stone: 0, provisional: adding(session.provisional, { stone: encode(ZERO) }) } : session,
    honesty: adding(honesty, { stone: encode(ZERO) }),
    breather: adding(breather, { stone: 0 }),
    report: adding(report, { stone: 0 }),
  };
}

/**
 * Whether a saved hive targets its Supernals sanctum while a planetary shell
 * it laid still stands: allowed before the gate (#47), refused since.
 */
export function targetsGatedSupernals(hive: Plain): boolean {
  const { target, sanctums, shells, cells } = hive;
  if (!isPlain(target) || !isPlain(sanctums) || !isPlain(shells) || !isPlain(cells)) return false;
  if (`${target.q},${target.r}` !== sanctums.Supernals) return false;
  return Object.values(shells).some((key) => {
    const cell = typeof key === 'string' ? cells[key] : undefined;
    return isPlain(cell) && cell.kind === 'sealed';
  });
}

/**
 * The honey a v14 save's one hive made: every history entry's, the trusted
 * part of a report still owed (not yet in the history), and what a running
 * session or breather has made so far. Honey held for an owed report is not
 * made until it is answered Working, which then counts it.
 */
export function hiveHoneyOf(state: Plain): unknown {
  const { history, report, honesty, session, breather } = state;
  const parts = [
    ...(Array.isArray(history) ? history.map((e) => (isPlain(e) ? e.honey : null)) : []),
    honesty && isPlain(report) && report.kind === 'session' ? report.honey : null,
    // 'focus' as well as the 'flow' a v14 save wrote, so a blob already carrying v20's name migrates alike.
    isPlain(session) && (session.mode === 'flow' || session.mode === 'focus') ? session.made : null,
    isPlain(breather) ? breather.made : null,
  ];
  return encode(parts.reduce<Num>((sum, p) => add(sum, numOf(p)), ZERO));
}

/**
 * The cell of each sanctum of a v14 hive: a sealed sanctum where one stands,
 * and, for a planet already unsealed, the cell its seed's generator placed it
 * on, if that cell was conquered. A hive laid out before #58 moved the
 * sanctums may not match: its conquered sanctum then counts as an ordinary
 * conquest.
 */
export function sanctumSites(state: Plain, hive: Plain): Record<string, string> {
  const sites: Record<string, string> = {};
  if (isPlain(hive.cells)) {
    for (const [k, c] of Object.entries(hive.cells)) if (isPlain(c) && c.kind === 'sealed' && typeof c.sanctum === 'string') sites[c.sanctum] = k;
  }
  const conquered = Array.isArray(hive.conquered) ? hive.conquered : [];
  const seed = typeof state.seed === 'number' ? state.seed : FIRST_SEED;
  for (const [planet, k] of Object.entries(generateHive(seed, 0).sanctums)) {
    if (!(planet in sites) && Array.isArray(state.unsealed) && state.unsealed.includes(planet) && conquered.includes(k)) sites[planet] = k!;
  }
  return sites;
}
