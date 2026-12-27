/**
 * One cell's marks over its ground, from its reading (`mapReading.ts`), each
 * in its own place whatever else the cell carries: a deposit's filled corners, its
 * own mark in the middle, its level at its foot, its walls on its sides.
 * One of the map's two numbers is written here: the time left in a struck cell
 * that is falling, in its middle inside the crosshair, the cell's own mark
 * faint behind it. Nothing in the cell moves or changes size for the strike
 * (#552; `DESIGN.md`, the map).
 */
import { Demon } from './demonArt';
import { Acted, BeelineEnd, Bite, Crosshair, Opened, Picked, Reliquary, TimeLeft, Traces, Walls } from './frontArt';
import { Comb, Corners, HiveHeart, LevelMark, ShellHeart } from './mapArt';
import type { CellReading } from './mapReading';
import { HeartHatching, type Hatching } from './NextBee';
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
    <g class={c.falls === null ? 'marks' : 'marks counting'}>
      {hatching && <HeartHatching {...hatching} paused={paused} />}
      {heart === 'hive' && <HiveHeart />}
      {heart !== null && heart !== 'hive' && <ShellHeart strokes={heart.sigil} fallen={c.side === 'hive'} />}
      {c.open && <Opened />}
      {c.struck && <Traces {...c.struck} />}
      <Corners yield={y} />
      {c.walls && <Walls full={c.walls.full} part={c.walls.part} holds={c.walls.holds} />}
      {c.bite !== null && <Bite edge={c.bite} falls={!c.walls?.stands} />}
      {c.level !== null && (c.level > 0 || c.next !== null) && <LevelMark level={c.level} next={c.next} />}
      {c.demon && <Demon kind={c.demon} asleep={c.demonAsleep} />}
      {c.reliquary !== null && <Reliquary pays={c.reliquary} />}
      {c.comb !== null && <Comb level={c.comb} lost={c.side !== 'hive'} />}
      {c.pennant && <BeelineEnd quiet={c.pennantQuiet} />}
      {c.struck && c.struck.closed !== null && <Crosshair closed={c.struck.closed} />}
      {c.falls !== null && <TimeLeft seconds={c.falls} />}
      {c.acted.length > 0 && <Acted />}
      {picked && <Picked />}
    </g>
  );
}
