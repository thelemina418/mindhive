/**
 * The hive screen's keys (#524): what each key does wherever focus is on
 * the screen, and those that act on every screen (#650), read from the key alone. The walk from a focused cell is
 * `mapKeys.ts`'s, and what a key acts on `HiveKeys.tsx`'s and `ScreenKeys.tsx`'s. Pure.
 */
import { demonReadings, depthOf, HEART, heartOf, shellOf, strikePlanOf, type GameState } from '../engine/engine';
import { isArrow, type Arrow } from './mapKeys';

/** How much closer a press of `+` brings the map; `-` as much further. */
export const ZOOM_STEP = 1.4;

/** What a key does on the hive screen. */
export type KeyAct =
  | { readonly act: 'walk'; readonly arrow: Arrow }
  | { readonly act: 'zoom'; readonly by: number }
  | { readonly act: 'jump'; readonly to: Jump; readonly back: boolean }
  | { readonly act: 'raise'; readonly nth: number }
  | { readonly act: 'places' | 'screens' | 'aim'; readonly back: boolean }
  | { readonly act: 'ability'; readonly nth: number }
  | { readonly act: 'go' | 'end' | 'plan' | 'breather' }
  | { readonly act: 'fit' | 'beeline' | 'work' | 'down' | 'help' | 'panel' | 'map' | 'crossroads' | 'swap' | 'settings' | 'research' | 'queen' | 'oak' | 'hero' | 'thorns' };

/** Where a jump goes: the hearts, the cells of the front, or the shell's demons. */
export type Jump = 'heart' | 'front' | 'demon';

const JUMPS: Readonly<Record<string, Jump>> = { h: 'heart', f: 'front', d: 'demon' };

/** The keys that do one thing. */
const PLAIN = {
  n: 'plan',
  z: 'breather',
  b: 'beeline',
  w: 'work',
  x: 'down',
  delete: 'down',
  p: 'panel',
  m: 'map',
  c: 'crossroads',
  u: 'queen',
  o: 'oak',
  i: 'hero',
  t: 'thorns',
  s: 'swap',
  r: 'research',
  ',': 'settings',
  '?': 'help',
} as const;

/** The Hero's slots, in the panel's order. */
const SLOTS = ['j', 'k', 'l'];

/** The key pressed, as far as reading it takes. */
export type Pressed = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'altKey' | 'metaKey' | 'shiftKey' | 'repeat'>;

/**
 * What `e` does, or null for no key of the screen's: any with Ctrl, Alt or
 * Meta is the browser's. With the single keys off (`on` false) only the
 * arrows and Escape are read. A key held down walks, zooms and jumps on, and never
 * raises, draws or opens again.
 */
export function readKey(e: Pressed, on: boolean): KeyAct | null {
  if (e.ctrlKey || e.altKey || e.metaKey) return null;
  if (isArrow(e.key)) return { act: 'walk', arrow: e.key };
  if (e.key === 'Escape') return { act: 'map' };
  if (!on) return null;
  const key = e.key.toLowerCase();
  if (key === '+' || key === '=') return { act: 'zoom', by: ZOOM_STEP };
  if (key === '-' || key === '_') return { act: 'zoom', by: 1 / ZOOM_STEP };
  if (key === '0') return { act: 'fit' };
  if (key in JUMPS) return { act: 'jump', to: JUMPS[key]!, back: e.shiftKey };
  if (e.repeat) return null;
  // Ending can't be undone, so it asks Shift.
  if (key === 'g') return { act: e.shiftKey ? 'end' : 'go' };
  if (key === 'q') return { act: 'places', back: e.shiftKey };
  if (key === 'e') return { act: 'screens', back: e.shiftKey };
  if (key === 'a') return { act: 'aim', back: e.shiftKey };
  if (key in PLAIN) return { act: PLAIN[key as keyof typeof PLAIN] };
  if (SLOTS.includes(key)) return { act: 'ability', nth: SLOTS.indexOf(key) };
  return /^[1-9]$/.test(key) ? { act: 'raise', nth: Number(key) - 1 } : null;
}

/** The cells a jump goes through, in order: the hive's Heart and the shell's; the front as the aim ranks it; the shell's demons standing, the shallowest first. */
export function stopsOf(state: GameState, to: Jump): readonly string[] {
  const shell = shellOf(state);
  if (to === 'heart') return [HEART, heartOf(shell)];
  if (to === 'front') return strikePlanOf(state).front.map((c) => c.key);
  const deep = (key: string): number => depthOf(shell, key);
  return demonReadings(state)
    .map((d) => d.key)
    .sort((a, b) => deep(a) - deep(b));
}

/** Where a jump, or a key that goes round places or screens, goes from `from`: the next of `stops` round from it, or the one before (`back`); the first (or the last) from anywhere else; null with none. */
export function nextStop<T extends string>(stops: readonly T[], from: T | null, back: boolean): T | null {
  const at = from === null ? -1 : stops.indexOf(from);
  if (at === -1) return (back ? stops.at(-1) : stops[0]) ?? null;
  return stops[(at + (back ? -1 : 1) + stops.length) % stops.length] ?? null;
}
