/**
 * One cell's marks over its ground, from its reading (`mapReading.ts`), each
 * in its own place whatever else the cell carries: a deposit's filled corners, its
 * own mark in the middle, its number below that or in its place, its level at its foot, its walls
 * on its sides. One of the map's three numbers is written here: the time
 * left in a struck cell that is falling (`DESIGN.md`, the map).
 */
import { fallTimer } from './format';
import { Demon } from './demonArt';
import { BeelineEnd, Bite, Opened, Picked, Reliquary, Traces, Walls } from './frontArt';
import { Building, Comb, Corners, HiveHeart, LevelMark, NUMBER_Y, ShellHeart, type Alarm } from './mapArt';
import type { CellReading } from './mapReading';
import { HeartHatching, type Hatching } from './NextBee';
import type { Yield } from '../engine/engine';

export interface CellMarksProps {
  cell: CellReading;
  yield: Yield;
  /** The hive's Heart, her heart with her sigil's strokes, or neither. */
  heart: 'hive' | { readonly sigil: readonly string[]; readonly alarm: Alarm | null } | null;
  rising: boolean;
  picked: boolean;
  /** At the Heart, the next bee growing and the last to hatch (`NextBee.tsx`); null elsewhere, or while none hatches. */
  hatching?: Hatching | null;
  /** Whether the session is paused: a bee rising holds where it is. */
  paused?: boolean;
}

export function CellMarks({ cell: c, yield: y, heart, rising, picked, hatching = null, paused = false }: CellMarksProps) {
  // A building on a deposit stands in its comb's place.
  const comb = c.comb !== null && !c.building ? c.comb : null;
  // A mark of the cell's own has its middle: the rings of a struck cell draw round it, and its number stands below.
  const middle = heart !== null || c.demon !== null || c.reliquary !== null || c.building !== null || comb !== null || c.pennant;
  return (
    <>
      {hatching && <HeartHatching {...hatching} paused={paused} />}
      {heart === 'hive' && <HiveHeart />}
      {heart !== null && heart !== 'hive' && <ShellHeart strokes={heart.sigil} fallen={c.side === 'hive'} alarm={heart.alarm} />}
      {c.open && <Opened />}
      {c.struck && <Traces {...c.struck} over={middle} />}
      <Corners yield={y} />
      {c.walls && <Walls full={c.walls.full} part={c.walls.part} holds={c.walls.holds} />}
      {c.bite !== null && <Bite edge={c.bite} falls={!c.walls?.stands} />}
      {c.level !== null && (c.level > 0 || c.next !== null) && <LevelMark level={c.level} next={c.next} />}
      {c.demon && <Demon kind={c.demon} asleep={c.demonAsleep} ringed={c.struck !== null && c.struck.rings !== null} />}
      {c.reliquary !== null && !c.building && <Reliquary pays={c.reliquary} />}
      {c.building && <Building {...c.building} rising={rising} />}
      {comb !== null && <Comb level={comb} lost={c.side !== 'hive'} />}
      {c.pennant && <BeelineEnd quiet={c.pennantQuiet} />}
      {c.falls !== null && (
        <text class={middle ? 'number falls under' : 'number falls'} y={middle ? NUMBER_Y : 0} aria-hidden="true">
          {fallTimer(c.falls)}
        </text>
      )}
      {picked && <Picked />}
    </>
  );
}
