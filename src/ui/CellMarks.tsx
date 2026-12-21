/**
 * One cell's marks over its ground, from its reading (`mapReading.ts`), each
 * in its own place whatever else the cell carries: drops at its head, its
 * own mark in the middle, its number below, pips at its foot, its walls on
 * its sides. Two of the map's four numbers are written here: warmth on the
 * hive's cells of the front, and the time left in a struck cell that is
 * falling (`DESIGN.md`, the map).
 */
import { fallTimer } from './format';
import { BeelineEnd, Bite, Demon, Picked, Reliquary, Traces, Walls } from './frontArt';
import { Building, Comb, Drops, fullOn, HiveHeart, NUMBER_Y, Pips, ShellHeart, Talismans, type Alarm } from './mapArt';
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
  // A deposit's comb holds the deposit's honey in its own cells, and the cell draws no drops; a building or site on the cell stands in its place.
  const comb = c.comb !== null && !c.building && !c.site ? c.comb : null;
  return (
    <>
      {comb === null && <Drops yield={y} />}
      {hatching && <HeartHatching {...hatching} paused={paused} />}
      {heart === 'hive' && <HiveHeart />}
      {heart !== null && heart !== 'hive' && <ShellHeart strokes={heart.sigil} fallen={c.side === 'hive'} alarm={heart.alarm} />}
      {c.struck && <Traces {...c.struck} />}
      {c.walls && <Walls full={c.walls.full} filling={c.walls.filling} holds={c.walls.holds} />}
      {c.bite !== null && <Bite edge={c.bite} />}
      {c.level !== null && (c.level > 0 || c.next !== null) && <Pips level={c.level} next={c.next} />}
      {c.demon && <Demon kind={c.demon} asleep={c.demonAsleep} />}
      {c.reliquary !== null && !c.building && !c.site && <Reliquary pays={c.reliquary} />}
      {c.building && <Building kind={c.building.kind} level={c.building.level} rising={rising} />}
      {c.site && <Building kind={c.site} site />}
      {comb !== null && <Comb level={comb} full={fullOn(y)} lost={c.side !== 'hive'} />}
      {c.pennant && <BeelineEnd quiet={c.pennantQuiet} />}
      {c.talismans.length > 0 && <Talismans talismans={c.talismans} />}
      {c.warmthShown && c.warmth !== null && (
        <text class="number warmth" y={NUMBER_Y} aria-hidden="true">
          {c.warmth.toFixed(2)}
        </text>
      )}
      {c.falls !== null && (
        <text class="number falls" y={NUMBER_Y} aria-hidden="true">
          {fallTimer(c.falls)}
        </text>
      )}
      {picked && <Picked />}
    </>
  );
}
