// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { render } from 'preact';
import { HuskFlight } from './FrontMarks';

/** A husk's flight drawn at each of `steps` even steps of its way: where its dart is and how it is turned, and where its path starts and ends. */
function flown(from: { x: number; y: number }, to: { x: number; y: number }, steps = 40) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const root = document.createElement('svg');
    render(<HuskFlight from={from} to={to} along={i / steps} />, root);
    const [x, y, turn] = root.querySelector<SVGElement>('.dart')!.getAttribute('style')!.match(/-?[\d.]+(?=px|deg)/g)!.map(Number) as [number, number, number];
    const d = root.querySelector('.path')!.getAttribute('d')!.match(/-?[\d.]+/g)!.map(Number);
    return { x, y, turn, starts: d.slice(0, 2), ends: d.slice(-2) };
  });
}

describe('a husk in flight', () => {
  it('turns a little at a time whichever way it flies, so gliding between two drawings never spins it', () => {
    for (const to of [{ x: -200, y: 1 }, { x: -200, y: -30 }, { x: -200, y: 30 }, { x: 5, y: 150 }, { x: 120, y: -90 }]) {
      const turns = flown({ x: 0, y: 0 }, to).map((f) => f.turn);
      for (let i = 1; i < turns.length; i++) expect(Math.abs(turns[i]! - turns[i - 1]!), `${to.x},${to.y}`).toBeLessThan(3);
    }
  });

  it('has drawn before it only the way it has left, from its cell back, so the dots stay where they are', () => {
    const to = { x: -120, y: 40 };
    for (const f of flown({ x: 0, y: 0 }, to)) {
      expect(f.starts).toEqual([to.x, to.y]);
      expect(f.ends).toEqual([f.x, f.y]);
    }
  });
});
