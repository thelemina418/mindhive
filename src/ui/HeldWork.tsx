/**
 * The Work in hand (`heldWork.ts`; #579), drawn beside the mouse wherever it
 * goes until it is set down on a cell of the map or put back: a cell of honey
 * with its shape, faint over a cell that doesn't take it. A touch and the
 * keyboard have no pointer to follow, and see it on the map and in the panel
 * alone. Escape and a right click put it back, before either does anything
 * else.
 */
import { useLayoutEffect, useRef } from 'preact/hooks';
import { CELL } from './heroArt';
import type { Held } from './heldWork';
import { WorkShape } from './workArt';

export function HeldWork({ held, refused, onPutBack }: { held: Held; refused: boolean; onPutBack: () => void }) {
  const el = useRef<HTMLDivElement>(null);
  const back = useRef(onPutBack);
  back.current = onPutBack;
  useLayoutEffect(() => {
    const at = (x: number, y: number) => {
      if (el.current) el.current.style.transform = `translate(${x}px, ${y}px)`;
    };
    if (held.at) at(held.at.x, held.at.y);
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      at(e.clientX, e.clientY);
      el.current?.removeAttribute('hidden');
    };
    const dialog = () => document.querySelector('[aria-modal="true"]') !== null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || dialog()) return;
      e.preventDefault();
      e.stopPropagation();
      back.current();
    };
    const onMenu = (e: MouseEvent) => {
      if (dialog()) return;
      e.preventDefault();
      back.current();
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('contextmenu', onMenu);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('contextmenu', onMenu);
    };
  }, [held]);
  return (
    <div ref={el} class="held-work" data-refused={refused || undefined} hidden={held.at === null} aria-hidden="true">
      <svg viewBox="-45.5 -52.5 91 105">
        <path class="cell" d={CELL} />
        <g transform="scale(4.2)">
          <WorkShape kind={held.kind} />
        </g>
      </svg>
    </div>
  );
}
