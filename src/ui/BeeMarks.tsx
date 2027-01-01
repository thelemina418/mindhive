/**
 * The bee marks on the map (`marks.ts`, `stacks.ts`): each where it stands
 * or travels, and each seen at its work (`work.ts`; ADR 0026). A mark whose
 * bees are at work carries `data-motion` (`lean`, `bob`, `swell`) and the
 * place in its wave it starts from (`--ph`); map-motion.css plays the
 * motion continuously and slowly. A line's marks lean the way they face
 * (`--wx`, `--wy`). The group carries `data-paused` while a session is
 * paused, which holds every wave where it is. Idle marks, travelling marks,
 * tending and reduced motion: still.
 *
 * The page is drawn a few times a second (`frames.ts`), which smears a bee to
 * an eye that follows it, so between two drawings those moving are moved here
 * on every frame, each to where the next drawing will have it (`onward`).
 * Nothing restarts on a step: marks keep one order in the page, for one taken
 * out and put back begins its wave again, and each keeps its place in its wave
 * while it keeps its post. A bee only a few pixels wide works in whole pixels
 * (`--dot`), for part of one only softens its edge.
 */
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { BeeFigure } from './mapArt';
import { markPoint, onward, since, type Mark, type Swarm } from './marks';
import { lineRanks, motionOf, PERIOD, phaseOf, type Work } from './work';

/** How far a lean reaches either way across its edge, in map units. */
const LEAN = 0.6;
/** From this many of the screen's pixels to a map unit, a bee is drawn finely enough to move by parts of one. */
const FINE = 6;

/** Whether a mark is on its way to another cell. */
const walks = (m: Mark): boolean => m.path.length > 0;
/** Whether it is moving: on its way, or stepping into its place. */
const moves = (m: Mark): boolean => walks(m) || m.off.x !== m.slot.x || m.off.y !== m.slot.y || m.off.size !== m.size;

/** A mark's `transform` where it stands. */
function placeOf(m: Mark): string {
  const { x, y } = markPoint(m);
  return `translate(${x.toFixed(3)} ${y.toFixed(3)})${m.off.size < 1 ? ` scale(${m.off.size.toFixed(3)})` : ''}`;
}

/** Moves the marks of `swarm` on their way, on every frame until the next drawing. `wall` is the clock the swarm was settled by. */
function useMoving(root: { current: SVGGElement | null }, swarm: Swarm, wall: () => number): void {
  const moved = useRef(new Map<number, Element>());
  useLayoutEffect(() => {
    // Those moved since the last drawing, put where this one has them: one it has where the last did, the page leaves alone.
    for (const m of swarm.marks) moved.current.get(m.id)?.setAttribute('transform', placeOf(m));
    const moving = swarm.marks.filter(moves).flatMap((m) => {
      const el = root.current?.querySelector(`[data-mark="${m.id}"]`);
      return el ? [{ m, el }] : [];
    });
    moved.current = new Map(moving.map(({ m, el }) => [m.id, el]));
    if (moving.length === 0 || typeof requestAnimationFrame !== 'function') return;
    let tick = 0;
    // By the frame's own time, which is even, not by when it is got round to.
    const clock = typeof performance === 'undefined' ? 0 : wall() - performance.now();
    const move = (frame: number) => {
      const dt = since(swarm.at, (clock + frame) / 1000);
      for (const { m, el } of moving) el.setAttribute('transform', placeOf(onward(m, dt)));
      tick = requestAnimationFrame(move);
    };
    tick = requestAnimationFrame(move);
    return () => cancelAnimationFrame(tick);
  }, [swarm]);
}

export function BeeMarks({ swarm, work, wall }: { swarm: Swarm; work: Work | null; wall: () => number }) {
  const root = useRef<SVGGElement>(null);
  const waves = useRef(new Map<number, { at: string; ph: string }>());
  useMoving(root, swarm, wall);
  // One of the screen's pixels in map units, as the map is zoomed now.
  useEffect(() => {
    const g = root.current;
    const scale = (g?.getScreenCTM?.()?.a ?? 0) * (window.devicePixelRatio || 1);
    if (!g || scale <= 0) return;
    const dot = `${(1 / scale).toFixed(4)}px`;
    if (g.style.getPropertyValue('--dot') !== dot) g.style.setProperty('--dot', dot);
    g.toggleAttribute('data-fine', scale >= FINE);
  });
  const placed = swarm.marks.map((m) => ({ m, ...markPoint(m) })).sort((a, b) => a.m.id - b.m.id);
  // A line's marks by their place along it: each leans in a beat after the one beside it.
  const ranks = work === null ? new Map<number, number>() : lineRanks(placed.map(({ m, x, y }) => ({ id: m.id, post: m.post, edge: m.edge, turn: m.turn, x, y })));
  const kept = new Map<number, { at: string; ph: string }>();
  const waveOf = (m: Mark, motion: 'lean' | 'bob' | 'swell', x: number, y: number): string => {
    const at = `${m.post}|${m.edge ?? ''}|${motion}`;
    const was = waves.current.get(m.id);
    return was?.at === at ? was.ph : `${phaseOf(motion, x, y, ranks.get(m.id) ?? 0).toFixed(2)}s`;
  };
  const drawn = placed.map(({ m, x, y }) => {
    const motion = motionOf(work, m);
    const was = waves.current.get(m.id);
    const ph = motion === null ? null : waveOf(m, motion, x, y);
    if (ph !== null) kept.set(m.id, { at: `${m.post}|${m.edge ?? ''}|${motion}`, ph });
    else if (was) kept.set(m.id, was);
    const a = (m.turn * Math.PI) / 180;
    const style =
      motion === null
        ? undefined
        : {
            '--ph': ph,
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
        transform={placeOf(m)}
        style={style}
      >
        <BeeFigure caste={m.caste} tier={m.tier} turn={m.turn} />
      </g>
    );
  });
  waves.current = kept;
  return (
    <g ref={root} class="bees" aria-hidden="true" data-paused={work?.paused || undefined}>
      {drawn}
    </g>
  );
}
