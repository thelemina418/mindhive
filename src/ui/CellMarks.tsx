/**
 * One cell's marks over its ground, from its reading (`mapReading.ts`), each
 * in its own place whatever else the cell carries: a deposit's filled corners, its
 * own mark in the middle, its level at its foot, its walls on its sides.
 * One of the map's two numbers is written here: the time left in a struck cell
 * that is falling, or before a demon comes back to a held one under a vow
 * (#623), in its middle inside the rings, the cell's own mark faint behind it. Nothing in the cell moves or changes size for the strike
 * (#552; `DESIGN.md`, the map).
 */
import { Demon } from './demonArt';
import { Acted, BeelineEnd, Bite, Opened, Picked, Reliquary, Rings, TimeLeft, Traces, Walls } from './frontArt';
import { Corners, DEPOSIT_LEVEL_WIDE, HiveHeart, LevelMark, ShellHeart } from './mapArt';
import type { CellReading } from './mapReading';
import { HeartHatching, type Hatching } from './NextBee';
import { Flower } from './pollenArt';
import type { Yield } from '../engine/engine';

export interface CellMarksProps {
  cell: CellReading;
  yield: Yield;
  /** The hive's Heart, the shell's heart with its sigil's strokes, or neither. */
  heart: 'hive' | { readonly sigil: readonly string[] } | null;
  picked: boolean;
  /** At the Heart, the next bee growing and the last to hatch (`NextBee.tsx`); null elsewhere, or while none hatches. */
  hatching?: Hatching | null;
  /** Whether the session is paused: a bee rising holds where it is. */
  paused?: boolean;
}

export function CellMarks({ cell: c, yield: y, heart, picked, hatching = null, paused = false }: CellMarksProps) {
  return (
    <g class={c.falls === null && c.returns === null ? 'marks' : 'marks counting'}>
      {heart === 'hive' && (
        // Small and to the left, for the bees with nothing to do wait here, of every caste.
        <g class="heart-at" transform="translate(-5.5 -1.1) scale(0.72)">
          {hatching && <HeartHatching {...hatching} paused={paused} />}
          <HiveHeart />
        </g>
      )}
      {heart !== null && heart !== 'hive' && <ShellHeart strokes={heart.sigil} fallen={c.side === 'hive'} />}
      {c.open && <Opened />}
      {c.struck && <Traces {...c.struck} />}
      {c.struck && c.struck.rings !== null && <Rings lit={c.struck.rings} />}
      <Corners yield={y} comb={c.comb} />
      {c.walls && <Walls full={c.walls.full} part={c.walls.part} holds={c.walls.holds} />}
      {c.bite !== null && <Bite edge={c.bite} falls={!c.walls?.stands} />}
      {c.level !== null && (c.level > 0 || c.next !== null) && <LevelMark level={c.level} next={c.next} {...(y > 1 ? { span: DEPOSIT_LEVEL_WIDE } : {})} />}
      {c.demon && <Demon kind={c.demon} asleep={c.demonAsleep} />}
      {c.returns !== null && <Demon kind={c.returns.demon} />}
      {c.reliquary !== null && <Reliquary pays={c.reliquary} />}
      {c.pollen !== null && <Flower reach={c.pollen.reach} held={c.side === 'hive'} />}
      {c.pennant && <BeelineEnd quiet={c.pennantQuiet} />}
      {c.falls !== null && <TimeLeft seconds={c.falls} />}
      {c.returns !== null && <TimeLeft seconds={c.returns.left} held />}
      {c.acted.length > 0 && <Acted />}
      {picked && <Picked />}
    </g>
  );
}
