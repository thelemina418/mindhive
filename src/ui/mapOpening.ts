/** Where the map opens (`ShellMap.tsx`): fitted, or on a phone over the front, its cells large enough for a finger (#640). Again as another hollow is begun in; else the player's own pan and zoom stand. */
import type { Signal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import { shellOf, strikePlanOf, type GameState } from '../engine/engine';
import { centreOf, R } from './geometry';
import { phone } from './phone';
import { closeTo, FIT, OPENS, type Frame, type Viewport } from './viewport';

/** A cell's width a finger can press, in CSS pixels. */
const FINGER = 44;

function overFront(state: GameState, frame: Frame): Viewport {
  const front = strikePlanOf(state).front.map((c) => centreOf(c.key));
  if (front.length === 0) return FIT;
  const mean = (of: 'x' | 'y') => front.reduce((sum, c) => sum + c[of], 0) / front.length;
  return closeTo({ x: mean('x'), y: mean('y') }, frame, R * Math.sqrt(3), FINGER, globalThis.innerWidth);
}

export function useOpensAt(state: GameState, viewport: Signal<Viewport>, frame: Frame): void {
  const { id } = shellOf(state);
  const openedFor = useRef(id);
  useEffect(() => {
    if (openedFor.current === id && viewport.value !== OPENS) return;
    openedFor.current = id;
    viewport.value = phone.value ? overFront(state, frame) : FIT;
  }, [id, viewport]);
}
