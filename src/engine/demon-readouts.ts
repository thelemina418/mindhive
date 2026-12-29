/**
 * The shell's demons as the map, the Inspector and the plain player read them (spec
 * 02, The shells' demons): each standing demon, whether it is awake, and the
 * cell it acts on now, read from the same rules `play` steps
 * (`demon-rules.ts`). Pure.
 */
import { HEART } from './map';
import { shellOf } from './shells';
import { demonsOf, type DemonKind } from './demons';
import { SLEEPERS, isAwake, nearestTo, robbedBy, sendersOf, thrownBy } from './demon-rules';
import type { GameState } from './state';

/** One standing demon now: its cell and kind, whether it sleeps at all (its kind does, or a Lullaby has it asleep) and is awake, and the cell it picks now (a reaching demon awake: Valefor's deposit, the Heart for Raum, which holds the building it throws down, the front's cell a Halphas or Vepar sends at); null for none. */
export interface DemonReading {
  readonly key: string;
  readonly kind: DemonKind;
  readonly sleeps: boolean;
  readonly awake: boolean;
  readonly picks: string | null;
}

/** Each of the shell's demons standing now, by key: none on a cell the hive holds. */
export function demonReadings(state: GameState): DemonReading[] {
  const shell = shellOf(state);
  const cells = state.map.cells;
  const robbed = [...robbedBy(shell, cells, state.woken)];
  const thrown = thrownBy(shell, cells, state.buildings, state.woken);
  const senders = sendersOf(shell, cells, state.woken);
  const out: DemonReading[] = [];
  for (const [key, kind] of Object.entries(demonsOf(shell)).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const awake = isAwake(shell, cells, key, state.woken);
    if (awake === null) continue;
    const picked = (among: readonly string[]): string | null => (awake ? (nearestTo(shell, key, among) ?? null) : null);
    const picks = kind === 'valefor' ? picked(robbed) : kind === 'raum' ? (awake && thrown !== null ? HEART : null) : (senders.find((s) => s.from === key)?.target ?? null);
    out.push({ key, kind, sleeps: SLEEPERS.includes(kind) || cells[key]!.asleep === true, awake, picks });
  }
  return out;
}

/** The demon standing on `key` now, read (`demonReadings`); null where none stands. */
export const demonReading = (state: GameState, key: string): DemonReading | null => demonReadings(state).find((d) => d.key === key) ?? null;
