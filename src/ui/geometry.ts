/** The map's geometry in map units: a pointy-top cell's size and where its centre sits. */
import type { Place } from '../engine/engine';

/** A cell's radius, centre to corner, in map units. */
export const R = 10;
const SQRT3 = Math.sqrt(3);

/** A cell's centre on the map, from its axial coordinates. */
export const centre = ({ q, r }: Pick<Place, 'q' | 'r'>): { x: number; y: number } => ({ x: R * SQRT3 * (q + r / 2), y: R * 1.5 * r });
