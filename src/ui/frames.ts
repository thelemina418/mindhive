/**
 * How often the hive is drawn again as time passes (#641). It plays a step a
 * second, and what its bees do at their posts is the stylesheets', so most
 * frames would draw what is there already: the page may stay open for hours,
 * and each costs battery. An action, a pointer or a key draws at once,
 * whatever this says. Pure, but for the map's word of what it last drew.
 */
import type { Swarm } from './marks';

/** What is moving on the map by the script's hand: a flourish, bees on their way to a post, or nothing but bars and figures. */
export type Motion = 'flourish' | 'walk' | 'still';

/** The least ms between two draws. The stylesheet glides a walking bee from one to the next, for longer than the time between them (map-motion.css). In tending the hive stands still, and only the clock goes on. */
const EVERY: Readonly<Record<Motion, number>> = { flourish: 0, walk: 1000 / 15, still: 1000 / 12 };
const TENDING = 1000 / 4;
/** A screen's frames come a little early or late: one within this of its time is on it. */
const JITTER = 4;

/** Nearer its place than this, in map units, a mark is in it: well under a pixel. */
const SETTLED = 0.25;

/** What `swarm`'s marks and the flourishes `running` make the map's motion. */
export function motionOf(swarm: Swarm | null, running: number): Motion {
  if (running > 0) return 'flourish';
  const walks = swarm?.marks.some((m) => m.path.length > 0 || Math.abs(m.slot.x - m.off.x) > SETTLED || Math.abs(m.slot.y - m.off.y) > SETTLED) ?? false;
  return walks ? 'walk' : 'still';
}

/** Whether a frame `since` ms after the last one drawn is to be drawn. */
export const drawsNow = (since: number, motion: Motion, tending: boolean): boolean => since >= (tending && motion === 'still' ? TENDING : EVERY[motion]) - JITTER;

/** The motion the map last drew; `still` with no map on the screen. */
export const drawn: { motion: Motion } = { motion: 'still' };
