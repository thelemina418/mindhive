/**
 * The bee marks on the map (`marks.ts`, `stacks.ts`): each where it stands
 * or travels, and each seen at its work (`work.ts`; ADR 0026). A mark whose
 * bees are at work carries `data-motion` (`lean`, `rock`, `swell`) and the
 * place in its wave it starts from (`--ph`); map-motion.css plays the
 * motion continuously and slowly. A line's marks lean the way they face
 * (`--wx`, `--wy`). The group carries `data-paused` while a session is
 * paused, which holds every wave where it is. Idle marks, travelling marks,
 * tending and reduced motion: still.
 */
import { motionOf, PERIOD, phaseOf, type Work } from './work';
import { BeeFigure } from './mapArt';
import { markPoint, overHeart, type Swarm } from './marks';

/** How far a lean reaches either way across its edge, in map units. */
const LEAN = 0.6;

export function BeeMarks({ swarm, work, under }: { swarm: Swarm; work: Work | null; /** The ground a harrier stands on: it is drawn hollow, filled with it. */ under: string | undefined }) {
  return (
    <g class="bees" aria-hidden="true" data-paused={work?.paused || undefined}>
      {swarm.marks.map((m) => {
        const { x, y } = markPoint(m);
        const motion = motionOf(work, m);
        const a = (m.turn * Math.PI) / 180;
        // A harrier stands hollow on her ground: filled with the ground under it, so the cell's traces don't run through it.
        const style =
          m.caste === 'harrier'
            ? under === undefined
              ? undefined
              : { fill: under }
            : motion === null
              ? undefined
              : {
                  '--ph': `${phaseOf(motion, x, y, m.turn).toFixed(2)}s`,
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
            data-over={overHeart(m) ? 'heart' : undefined}
            data-strikes={m.edge ?? undefined}
            data-motion={motion ?? undefined}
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
