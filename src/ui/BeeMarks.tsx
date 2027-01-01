/**
 * The bee marks on the map (`marks.ts`, `stacks.ts`): each where it stands
 * or travels, and each seen at its work (`work.ts`; ADR 0026). A mark whose
 * bees are at work carries `data-motion` (`lean`, `bob`, `swell`) and the
 * place in its wave it starts from (`--ph`); map-motion.css plays the
 * motion continuously and slowly. A line's marks lean the way they face
 * (`--wx`, `--wy`). The group carries `data-paused` while a session is
 * paused, which holds every wave where it is. Idle marks, travelling marks,
 * tending and reduced motion: still. Those travelling (`data-walks`) are drawn
 * last, over the rest and a little larger, and the browser glides them from one
 * drawing to the next: fifteen drawings a second, or thirty, smear
 * to an eye that follows them. A bee only a few pixels wide also works in
 * whole pixels (`--dot`), for part of one only softens its edge.
 */
import { useEffect, useRef } from 'preact/hooks';
import { lineRanks, motionOf, PERIOD, phaseOf, type Work } from './work';
import { BeeFigure } from './mapArt';
import { markPoint, type Mark, type Swarm } from './marks';

/** How far a lean reaches either way across its edge, in map units. */
const LEAN = 0.6;

/** Whether a mark is on its way to another cell. */
const walks = (m: Mark): boolean => m.path.length > 0;
/** Whether it is still moving to its place: on its way, or stepping in once there. */
const glides = (m: Mark): boolean => walks(m) || Math.hypot(m.slot.x - m.off.x, m.slot.y - m.off.y) > 0.02;
/** From this many of the screen's pixels to a map unit, a bee is drawn finely enough to move by parts of one. */
const FINE = 6;

export function BeeMarks({ swarm, work }: { swarm: Swarm; work: Work | null }) {
  const placed = swarm.marks.map((m) => ({ m, ...markPoint(m) }));
  // A line's marks by their place along it: each leans in a beat after the one beside it.
  const ranks = work === null ? new Map<number, number>() : lineRanks(placed.map(({ m, x, y }) => ({ id: m.id, post: m.post, edge: m.edge, turn: m.turn, x, y })));
  const root = useRef<SVGGElement>(null);
  // One of the screen's pixels in map units, as the map is zoomed now.
  useEffect(() => {
    const g = root.current;
    const scale = (g?.getScreenCTM?.()?.a ?? 0) * (window.devicePixelRatio || 1);
    if (!g || scale <= 0) return;
    const dot = `${(1 / scale).toFixed(4)}px`;
    if (g.style.getPropertyValue('--dot') !== dot) g.style.setProperty('--dot', dot);
    g.toggleAttribute('data-fine', scale >= FINE);
  });
  return (
    <g ref={root} class="bees" aria-hidden="true" data-paused={work?.paused || undefined}>
      {[...placed].sort((a, b) => Number(walks(a.m)) - Number(walks(b.m))).map(({ m, x, y }) => {
        const motion = motionOf(work, m);
        const a = (m.turn * Math.PI) / 180;
        const style =
          motion === null
            ? undefined
            : {
                '--ph': `${phaseOf(motion, x, y, ranks.get(m.id) ?? 0).toFixed(2)}s`,
                '--period': `${PERIOD[motion] / 2}s`,
                ...(motion === 'lean' ? { '--wx': `${(Math.cos(a) * LEAN).toFixed(2)}px`, '--wy': `${(Math.sin(a) * LEAN).toFixed(2)}px` } : {}),
              };
        return (
          <g
            key={m.id}
            class={`bee ${m.caste} t${m.tier}`}
            data-mark={m.id}
            data-post={m.post}
            data-at={m.cell}
            data-x={x.toFixed(2)}
            data-y={y.toFixed(2)}
            data-size={m.size < 1 ? m.size.toFixed(2) : undefined}
            data-strikes={m.edge ?? undefined}
            data-motion={motion ?? undefined}
            data-walks={walks(m) || undefined}
            data-glides={glides(m) || undefined}
            transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})${m.size < 1 ? ` scale(${m.size.toFixed(3)})` : ''}`}
            style={style}
          >
            <BeeFigure caste={m.caste} tier={m.tier} turn={m.turn} />
          </g>
        );
      })}
    </g>
  );
}
