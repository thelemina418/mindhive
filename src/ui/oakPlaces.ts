/**
 * Where the twelve hollows stand on the Oak (#534): the ten spheres and
 * Da'ath as they stand on the Tree of Life, in three pillars, the outer two
 * half a step lower than the middle's, and the Gate at its foot, among the
 * roots. Read by the figure (`ShellTree`) and by what cuts its trunk and the
 * snake on it (`scripts/story/oak.ts`), so the two always agree.
 */
import type { NamedShellId } from '../engine/engine';

/** How far a step down is, the outer pillars are from the middle, and a hollow reaches from its middle to a point. */
const STEP = 100;
const PILLAR = 90;
export const HOLLOW = 44;

/** What of the drawing is shown: its left, top, width and height. */
export const SPAN = [0, -76, 480, 736] as const;

const at = (pillar: -1 | 0 | 1, down: number): readonly [number, number] => [240 + pillar * PILLAR, 74 + down * STEP];

export const PLACES: Readonly<Record<NamedShellId, readonly [number, number]>> = {
  thaumiel: at(0, 0), // Kether
  ghagiel: at(1, 0.5), // Chokmah
  satariel: at(-1, 0.5), // Binah
  choronzon: at(0, 1), // Da'ath
  ghagsheblah: at(1, 1.5), // Chesed
  golachab: at(-1, 1.5), // Geburah
  thagirion: at(0, 2), // Tiphareth
  'aarab-zaraq': at(1, 2.5), // Netzach
  samael: at(-1, 2.5), // Hod
  gamaliel: at(0, 3), // Yesod
  lilith: at(0, 4), // Malkuth
  propylaia: at(0, 5), // the Gate
};
