import { useEffect } from 'preact/hooks';
import type { Signal } from '@preact/signals';

/**
 * Bumps `tick` on the next animation frame after each render with a new
 * `at`, cancelled if it unmounts first: a pass of work spread over frames
 * asks for the next pass this way, outside render. Draws nothing.
 */
export function NextFrame({ tick, at }: { tick: Signal<number>; at: number }) {
  useEffect(() => {
    const id = requestAnimationFrame(() => (tick.value = at + 1));
    return () => cancelAnimationFrame(id);
  }, [tick, at]);
  return null;
}
