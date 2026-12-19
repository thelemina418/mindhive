/**
 * The bee marks on the map (`marks.ts`, `stacks.ts`): each where it stands
 * or travels, and each seen at its work (`beats.ts`; ADR 0025, Motion). A
 * mark whose bees have just done something carries `data-beat`, which turns
 * over each time they do; map-motion.css plays one short motion on the
 * turn: a soldier or champion in a line jabs across its edge (`--jx`,
 * `--jy`: the way), a builder taps, a worker or a nurse pulses. Between
 * turns, and under reduced motion, every mark is still.
 */
import { beatOf, type Beats } from './beats';
import { BeeFigure } from './mapArt';
import { markPoint, overHeart, type Swarm } from './marks';

/** How far a jab reaches across its edge, in map units. */
const JAB = 1.15;

export function BeeMarks({ swarm, beats, under }: { swarm: Swarm; beats: Beats | null; /** The ground a harrier stands on: it is drawn hollow, filled with it. */ under: string | undefined }) {
  return (
    <g class="bees" aria-hidden="true">
      {swarm.marks.map((m) => {
        const { x, y } = markPoint(m);
        const n = beats ? beatOf(beats, m) : 0;
        const a = (m.turn * Math.PI) / 180;
        // A harrier stands hollow on her ground: filled with the ground under it, so the cell's traces don't run through it.
        const style =
          m.caste === 'harrier'
            ? under === undefined
              ? undefined
              : { fill: under }
            : m.edge !== null && n > 0
              ? { '--jx': `${(Math.cos(a) * JAB).toFixed(2)}px`, '--jy': `${(Math.sin(a) * JAB).toFixed(2)}px` }
              : undefined;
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
            data-beat={n > 0 ? n % 2 : undefined}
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
