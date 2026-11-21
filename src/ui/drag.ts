/**
 * Touch pointers are captured by the element first pressed, so a release would
 * land back there. Letting go of the capture sends the release to whatever is
 * under the finger, as it already is for a mouse.
 */
export function releaseCapture(e: { pointerId: number; currentTarget: unknown }): void {
  const target = e.currentTarget as { hasPointerCapture?: (id: number) => boolean; releasePointerCapture?: (id: number) => void };
  if (target?.hasPointerCapture?.(e.pointerId)) target.releasePointerCapture?.(e.pointerId);
}
