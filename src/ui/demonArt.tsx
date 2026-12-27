/**
 * The shell's demons' sigils (#516; spec 02, The shells' demons): one a kind, in the
 * middle of its cell, large enough to be told across the map. Each is an
 * original drawing for the game, copied from no occult source or other game
 * (DESIGN.md), and shows what the demon does or is. Strokes in a 100-unit box
 * centred on the origin, as the shells' own are (`sigils.ts`).
 */
import type { DemonKind } from '../engine/engine';
import { Sigil } from './mapArt';

/** How wide a sigil is drawn, in map units, alone on its cell and inside a struck cell's rings, and its line. */
const SIZE = 11.6;
const RINGED = 10;
const LINE = 0.74;

/**
 * Buer's wheel, in map units: where its legs leave the hub, and end in its own
 * cell, and the bend of a leg along +x that goes on to `reach` (`BuerWheel.tsx`),
 * so a leg into a cell beside it runs on from the sigil's.
 */
export const WHEEL = {
  hub: 3,
  leg: 5.8,
  bend: (x: number, reach: number): number => (-1.7 * Math.sin((Math.PI * (x - 3)) / (reach - 3))) / Math.sin((Math.PI * 2.8) / (reach - 3)),
} as const;

/** The six legs in the sigil's box, one toward each cell beside it, cut off at the cell's own. */
const wheelLegs = (): string[] =>
  Array.from({ length: 6 }, (_, i) => {
    const turn = (i * Math.PI) / 3;
    const points = [0, 1, 2, 3, 4].map((n) => {
      const x = WHEEL.hub + ((WHEEL.leg - WHEEL.hub) * n) / 4;
      const y = WHEEL.bend(x, 19.4);
      const k = 100 / SIZE;
      return `${((x * Math.cos(turn) - y * Math.sin(turn)) * k).toFixed(1)},${((x * Math.sin(turn) + y * Math.cos(turn)) * k).toFixed(1)}`;
    });
    return `M${points.join(' L')}`;
  });

/** Each kind's sigil, and what the Grimoire says it is. */
export const DEMON_SIGILS: Readonly<Record<DemonKind, { readonly reads: string; readonly strokes: readonly string[] }>> = {
  malphas: { reads: 'a horned tower, a rune in its door', strokes: ['M-26,44 L-26,-8 L-46,-40 L-16,-22 L0,-48 L16,-22 L46,-40 L26,-8 L26,44', 'M-40,44 L40,44', 'M0,-22 L0,8 L-10,20 M0,8 L10,20', 'M-13,32 L13,32'] },
  bael: { reads: 'two horned heads and a gate between them', strokes: ['M-9,46 L-9,-4 L-44,-14 L-34,-44 L-20,-24 L-9,-46', 'M9,46 L9,-4 L44,-14 L34,-44 L20,-24 L9,-46', 'M-34,8 L-22,18 L-34,28 M34,8 L22,18 L34,28', 'M-24,46 L-9,46 M9,46 L24,46'] },
  buer: { reads: 'a wheel of six legs, one reaching into each cell it mends, on a pale disc', strokes: ['M-26,0 a26,26 0 1 0 52,0 a26,26 0 1 0 -52,0', 'M-5,0 a5,5 0 1 0 10,0 a5,5 0 1 0 -10,0', ...wheelLegs()] },
  vepar: { reads: 'a barbed trident with a hooked tail', strokes: ['M-30,-44 Q-40,-4 0,2 Q40,-4 30,-44', 'M-30,-44 L-42,-32 M30,-44 L42,-32', 'M0,-42 L0,24 Q0,46 -22,42 L-14,32 M-22,42 L-16,52', 'M-8,-32 L0,-44 L8,-32', 'M12,14 L24,22 L12,30'] },
  amdusias: { reads: 'a horn, its notes barbed on both sides', strokes: ['M0,48 L-7,-6 L0,-50 L7,-6 Z', 'M-18,30 Q-34,8 -20,-20 L-30,-14 M-20,-20 L-14,-10', 'M18,30 Q34,8 20,-20 L30,-14 M20,-20 L14,-10', 'M-36,34 Q-58,2 -36,-34', 'M36,34 Q58,2 36,-34'] },
  valefor: { reads: 'claws closed on a deposit’s hexagon', strokes: ['M0,-6 L17,4 L17,24 L0,34 L-17,24 L-17,4 Z', 'M-34,40 Q-50,-10 -22,-44 L-18,-14', 'M34,40 Q50,-10 22,-44 L18,-14', 'M-7,-46 L0,-18 L7,-46', 'M-34,40 L-24,34 M34,40 L24,34'] },
  focalor: { reads: 'torn wings on a falling spear', strokes: ['M0,-46 L0,48', 'M-9,36 L0,48 L9,36', 'M0,-18 Q-22,-46 -48,-38 L-34,-22 L-44,-10 L-27,-6 L-32,10 L0,4', 'M0,-18 Q22,-46 48,-38 L34,-22 L44,-10 L27,-6 L32,10 L0,4', 'M-12,24 L12,24'] },
  halphas: { reads: 'a bird of four blades', strokes: ['M0,-48 L12,-14 L46,6 L14,8 L0,46 L-14,8 L-46,6 L-12,-14 Z', 'M0,-16 L0,18', 'M-34,-36 L-22,-24 M34,-36 L22,-24', 'M-28,32 L-18,22 M28,32 L18,22'] },
  raum: { reads: 'a crow’s head, its beak through a bar', strokes: ['M-38,-42 Q14,-52 24,-14 Q26,6 4,30 L-2,4 Q-16,-2 -30,4 Z', 'M-6,-24 L6,-20', 'M-40,44 L-10,44 M10,44 L40,44', 'M4,30 L4,50', 'M24,-14 L44,-26 M22,2 L40,0'] },
  vinea: { reads: 'a serpent through three broken walls', strokes: ['M-46,-24 L-12,-24 M12,-24 L46,-24', 'M-46,10 L-20,10 M4,10 L46,10', 'M-46,40 L-4,40 M20,40 L46,40', 'M2,-50 L-8,-30 L8,-12 L-10,6 L8,24 L-4,50', 'M2,-50 L14,-42 M2,-50 L-9,-46'] },
};

/** A demon's sigil. A reaching demon asleep is drawn faint (`asleep`); one the hive wears is drawn a step smaller, inside the rings (`ringed`). */
export function Demon({ kind, asleep = false, ringed = false, ghost = false }: { kind: DemonKind; asleep?: boolean; ringed?: boolean; ghost?: boolean }) {
  return (
    <g class={`demon ${kind}${asleep ? ' asleep' : ''}`} data-demon={ghost ? undefined : kind} data-asleep={ghost || !asleep ? undefined : ''}>
      <Sigil strokes={DEMON_SIGILS[kind].strokes} size={ringed ? RINGED : SIZE} width={LINE} />
    </g>
  );
}
