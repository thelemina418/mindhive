/**
 * Her demons as the map, the Inspector and the plain player read them (spec
 * 02, The shells' demons): each standing demon, whether it is awake, and the
 * cell it acts on now, read from the same rules `play` steps
 * (`demon-rules.ts`). Pure.
 */
import { shellOf } from './shells';
import { demonsOf, type DemonKind } from './demons';
import { REACHING, isAwake, nearestTo, robbedBy, sendersOf, thrownBy } from './demon-rules';
import { HEART } from './map';
import type { GameState } from './state';

/** One standing demon now: its cell and kind, whether it sleeps at all and is awake, and the cell it picks now (a reaching demon awake: Valefor's deposit, Raum's building, the front's cell a Halphas or Vepar sends at); null for none. */
export interface DemonReading {
  readonly key: string;
  readonly kind: DemonKind;
  readonly sleeps: boolean;
  readonly awake: boolean;
  readonly picks: string | null;
}

/** Each of her demons standing now, by key: none on a cell the hive holds. */
export function demonReadings(state: GameState): DemonReading[] {
  const shell = shellOf(state);
  const cells = state.map.cells;
  const breather = state.session.mode === 'breather';
  const robbed = [...robbedBy(shell, cells, state.woken)];
  const thrown = [...thrownBy(shell, cells, state.buildings, state.woken)];
  const senders = sendersOf(shell, cells, breather, state.woken);
  const out: DemonReading[] = [];
  for (const [key, kind] of Object.entries(demonsOf(shell)).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const awake = isAwake(shell, cells, key, breather, state.woken);
    if (awake === null) continue;
    const picked = (among: readonly string[]): string | null => (awake ? (nearestTo(shell, key, among.filter((k) => k !== HEART)) ?? null) : null);
    const picks = kind === 'valefor' ? picked(robbed) : kind === 'raum' ? picked(thrown) : (senders.find((s) => s.from === key)?.target ?? null);
    out.push({ key, kind, sleeps: REACHING.includes(kind), awake, picks });
  }
  return out;
}

/** The demon standing on `key` now, read (`demonReadings`); null where none stands. */
export const demonReading = (state: GameState, key: string): DemonReading | null => demonReadings(state).find((d) => d.key === key) ?? null;
